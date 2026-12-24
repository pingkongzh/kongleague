// Club-Code für angemeldete Mitglieder, für den Einladungstext in der App („Leute einladen“).
// So steht der Code weder im Repo noch im öffentlich ladbaren App-Code.
import { adminClient, env, error, json, serve } from '../_shared/common.ts';

serve(async (req) => {
  const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');
  if (!token) return error('Nicht angemeldet', 401);

  const admin = adminClient();
  const { data: caller, error: callerError } = await admin.auth.getUser(token);
  if (callerError || !caller.user) return error('Nicht angemeldet', 401);

  const { data: profile, error: profileError } = await admin
    .from('profiles')
    .select('status')
    .eq('id', caller.user.id)
    .maybeSingle();
  if (profileError) throw profileError;
  if (!profile || profile.status === 'excluded') return error('Nur für Mitglieder der Liga', 403);

  return json({ clubCode: env('CLUB_CODE') });
});
