// Anmelden mit Telefonnummer und PIN. Nach 5 Fehlversuchen ist die Nummer
// 15 Minuten gesperrt (siehe login_record_attempt in der Datenbank).
import {
  adminClient,
  authEmail,
  error,
  isValidPin,
  json,
  publicClient,
  readJson,
  serve,
  sessionPayload,
  toE164,
} from '../_shared/common.ts';

const WRONG = 'Telefonnummer oder PIN stimmt nicht';

function lockedMessage(seconds: number) {
  const minutes = Math.max(1, Math.ceil(seconds / 60));
  return `Zu viele Fehlversuche. Bitte in ${minutes} Minute${minutes === 1 ? '' : 'n'} nochmal versuchen.`;
}

serve(async (req) => {
  const body = await readJson(req);
  const phone = toE164(body.phone);
  if (!phone || !isValidPin(body.pin)) return error(WRONG, 401);

  const admin = adminClient();

  const { data: lockSeconds, error: lockError } = await admin.rpc('login_lock_seconds', { p_phone: phone });
  if (lockError) throw lockError;
  if (lockSeconds > 0) return error(lockedMessage(lockSeconds), 429, { retryAfter: lockSeconds });

  const { data: profile } = await admin
    .from('profiles')
    .select('id, must_change_pin, status')
    .eq('phone', phone)
    .maybeSingle();

  if (profile?.status === 'excluded') {
    return error('Du bist von der Liga ausgeschlossen. Bei Fragen hilft ein Club-Admin.', 403);
  }

  // Auch für unbekannte Nummern einen Fehlversuch zählen, damit niemand
  // herausfinden kann, welche Nummern registriert sind.
  const { data, error: signInError } = profile
    ? await publicClient().auth.signInWithPassword({ email: await authEmail(profile.id), password: body.pin })
    : { data: null, error: new Error('unbekannt') };

  if (signInError || !data?.session) {
    const { data: count } = await admin.rpc('login_record_attempt', { p_phone: phone, p_success: false });
    if (count >= 5) return error(lockedMessage(15 * 60), 429, { retryAfter: 15 * 60 });
    return error(WRONG, 401, { attemptsLeft: Math.max(0, 5 - (count ?? 0)) });
  }

  await admin.rpc('login_record_attempt', { p_phone: phone, p_success: true });
  return json({ session: sessionPayload(data.session), mustChangePin: profile!.must_change_pin });
});
