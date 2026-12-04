// PIN vergessen: Ein Admin setzt für einen Spieler einen temporären PIN.
// Beim nächsten Anmelden muss der Spieler einen eigenen PIN wählen.
import { adminClient, error, json, readJson, serve } from '../_shared/common.ts';

function temporaryPin(): string {
  const n = crypto.getRandomValues(new Uint32Array(1))[0] % 1_000_000;
  return String(n).padStart(6, '0');
}

serve(async (req) => {
  const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');
  if (!token) return error('Nicht angemeldet', 401);

  const admin = adminClient();
  const { data: caller, error: callerError } = await admin.auth.getUser(token);
  if (callerError || !caller.user) return error('Nicht angemeldet', 401);

  const { data: callerProfile } = await admin
    .from('profiles')
    .select('role')
    .eq('id', caller.user.id)
    .maybeSingle();
  if (callerProfile?.role !== 'admin') return error('Nur Admins können einen PIN zurücksetzen', 403);

  const body = await readJson(req);
  const profileId = String(body.profileId ?? '');
  const { data: target } = await admin
    .from('profiles')
    .select('id, phone, display_name')
    .eq('id', profileId)
    .maybeSingle();
  if (!target) return error('Mitglied nicht gefunden', 404);

  const pin = temporaryPin();
  const { error: updateError } = await admin.auth.admin.updateUserById(target.id, { password: pin });
  if (updateError) throw updateError;

  const { error: flagError } = await admin.from('profiles').update({ must_change_pin: true }).eq('id', target.id);
  if (flagError) throw flagError;

  await admin.rpc('login_clear_attempts', { p_phone: target.phone });

  return json({ temporaryPin: pin, displayName: target.display_name, phone: target.phone });
});
