// #18: Ein Admin schliesst einen Spieler dauerhaft aus oder hebt den Ausschluss auf.
// - Ausschliessen: Status „excluded“, Konto in Supabase Auth gesperrt (auch
//   laufende Anmeldungen enden spätestens nach einer Stunde). Er spielt den
//   laufenden Monat fertig und wird ab dem nächsten nicht mehr eingeteilt.
// - Aufheben: Konto wieder frei, Status „paused“: Er meldet sich selbst für
//   den nächsten Monat an.
import { adminClient, error, json, readJson, serve } from '../_shared/common.ts';

serve(async (req) => {
  const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');
  if (!token) return error('Nicht angemeldet', 401);

  const admin = adminClient();
  const { data: caller } = await admin.auth.getUser(token);
  if (!caller?.user) return error('Nicht angemeldet', 401);
  const { data: callerProfile } = await admin.from('profiles').select('role').eq('id', caller.user.id).maybeSingle();
  if (callerProfile?.role !== 'admin') return error('Nur Admins können Spieler ausschliessen', 403);

  const body = await readJson(req);
  const exclude = body.exclude === true;
  const profileId = String(body.profileId ?? '');
  if (profileId === caller.user.id) return error('Du kannst dich nicht selbst ausschliessen', 400);

  const { data: target } = await admin
    .from('profiles')
    .select('id, display_name, phone, status, role')
    .eq('id', profileId)
    .maybeSingle();
  if (!target) return error('Mitglied nicht gefunden', 404);
  if (exclude && target.role === 'admin') {
    return error('Admins kann man nicht ausschliessen. Zuerst die Admin-Rechte entfernen.', 400);
  }
  if (exclude === (target.status === 'excluded')) {
    return json({ status: target.status, unchanged: true });
  }

  const { error: banError } = await admin.auth.admin.updateUserById(target.id, {
    ban_duration: exclude ? '876000h' : 'none',
  });
  if (banError) throw banError;

  const status = exclude ? 'excluded' : 'paused';
  const { error: updateError } = await admin.from('profiles').update({ status }).eq('id', target.id);
  if (updateError) {
    // Konto-Sperre zurücknehmen, damit Status und Login zusammenpassen
    await admin.auth.admin.updateUserById(target.id, { ban_duration: exclude ? 'none' : '876000h' });
    throw updateError;
  }
  if (!exclude) await admin.rpc('login_clear_attempts', { p_phone: target.phone });

  return json({ status, displayName: target.display_name });
});
