// Registrieren mit Club-Code: Name, Telefonnummer, STT-Klassierung und 6-stelliger PIN.
// Legt das Konto und das Profil an und meldet direkt an.
// Nach 10 falschen Club-Codes ist der Internet-Anschluss eine Stunde gesperrt (siehe club_code_attempt
// in der Datenbank). Der Club-Code wird immer zuerst geprüft: Die App schickt ihn zuerst allein.
import {
  STT_CLASSES,
  adminClient,
  authEmail,
  env,
  error,
  isValidPin,
  json,
  publicClient,
  readJson,
  requestSource,
  safeEqual,
  serve,
  sessionPayload,
  toE164,
} from '../_shared/common.ts';

serve(async (req) => {
  const body = await readJson(req);

  const admin = adminClient();
  const codeOk = safeEqual(String(body.clubCode ?? '').trim().toUpperCase(), env('CLUB_CODE').toUpperCase());

  const source = await requestSource(req);
  // Ohne erkennbaren Anschluss nicht sperren, sonst träfe die Sperre alle zusammen
  if (!source) console.error('Anschluss nicht erkennbar, Club-Code ohne Sperre geprüft');
  else {
    const { data: lockSeconds, error: lockError } = await admin.rpc('club_code_attempt', {
      p_source: source,
      p_success: codeOk,
    });
    if (lockError) throw lockError;
    if (lockSeconds > 0) {
      const minutes = Math.ceil(lockSeconds / 60);
      return error(
        `Zu viele falsche Codes. Bitte in ${minutes} Minute${minutes === 1 ? '' : 'n'} nochmal versuchen.`,
        429,
        { field: 'clubCode', retryAfter: lockSeconds }
      );
    }
  }
  if (!codeOk) {
    return error('Der Club-Code stimmt nicht', 403, { field: 'clubCode' });
  }

  const displayName = String(body.displayName ?? '').trim().replace(/\s+/g, ' ');
  if (displayName.length < 2 || displayName.length > 40) {
    return error('Bitte einen Namen mit 2 bis 40 Zeichen eingeben', 400, { field: 'displayName' });
  }

  const phone = toE164(body.phone);
  if (!phone) {
    return error(
      'Bitte eine gültige WhatsApp-Nummer eingeben: Schweizer Handynummer (z. B. 079 123 45 67) oder mit Ländervorwahl (z. B. +49 170 1234567)',
      400,
      { field: 'phone' }
    );
  }

  const sttClass = String(body.sttClass ?? '');
  if (!STT_CLASSES.includes(sttClass)) {
    return error('Bitte eine Klassierung auswählen', 400, { field: 'sttClass' });
  }

  if (!isValidPin(body.pin)) {
    return error('Der PIN muss genau 6 Ziffern haben', 400, { field: 'pin' });
  }

  // Nickname eindeutig, ohne Unterschied von Gross- und Kleinschreibung
  const { data: sameName } = await admin
    .from('profiles')
    .select('id')
    .ilike('display_name', displayName.replace(/[\\%_]/g, (c) => `\\${c}`))
    .limit(1);
  if (sameName && sameName.length > 0) {
    return error('Dieser Nickname ist bereits vergeben', 409, { field: 'displayName' });
  }

  const { data: existing } = await admin.from('profiles').select('id').eq('phone', phone).maybeSingle();
  if (existing) {
    return error('Diese Telefonnummer ist schon registriert. Bitte anmelden.', 409, { field: 'phone' });
  }

  const id = crypto.randomUUID();
  const email = await authEmail(id);
  const { error: createError } = await admin.auth.admin.createUser({
    id,
    email,
    password: body.pin,
    email_confirm: true,
    app_metadata: { phone },
  });
  if (createError) throw createError;

  const { error: profileError } = await admin.from('profiles').insert({
    id,
    display_name: displayName,
    phone,
    stt_class: sttClass,
  });
  if (profileError) {
    await admin.auth.admin.deleteUser(id);
    if (profileError.code === '23505') {
      return /nickname/.test(profileError.message)
        ? error('Dieser Nickname ist bereits vergeben', 409, { field: 'displayName' })
        : error('Diese Telefonnummer ist schon registriert. Bitte anmelden.', 409, { field: 'phone' });
    }
    throw profileError;
  }

  const { data, error: signInError } = await publicClient().auth.signInWithPassword({
    email,
    password: body.pin,
  });
  if (signInError || !data.session) throw signInError ?? new Error('Keine Sitzung');

  return json({ session: sessionPayload(data.session) }, 201);
});
