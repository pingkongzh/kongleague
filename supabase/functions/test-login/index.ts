// NUR ZUM TESTEN: Als anderes Mitglied anmelden, ohne PIN.
//
// Funktioniert nur, wo das Secret ALLOW_TEST_LOGIN=true gesetzt ist – also nur
// im Entwicklungsprojekt, nie im Live-Projekt. Wer es aufruft, muss angemeldet
// sein. Die App zeigt den Knopf nur in der Testversion.
import { adminClient, authEmail, error, json, publicClient, readJson, serve, sessionPayload } from '../_shared/common.ts';

serve(async (req) => {
  if (Deno.env.get('ALLOW_TEST_LOGIN') !== 'true') {
    return error('Spieler wechseln gibt es nur in der Testversion', 403);
  }

  const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');
  const admin = adminClient();
  const { data: caller } = await admin.auth.getUser(token);
  if (!caller?.user) return error('Nicht angemeldet', 401);

  const body = await readJson(req);
  const { data: target } = await admin
    .from('profiles')
    .select('id')
    .eq('id', String(body.profileId ?? ''))
    .maybeSingle();
  if (!target) return error('Mitglied nicht gefunden', 404);

  // Anmelde-Link erzeugen (es wird keine E-Mail verschickt) und direkt einlösen
  const { data: link, error: linkError } = await admin.auth.admin.generateLink({
    type: 'magiclink',
    email: await authEmail(target.id),
  });
  if (linkError) throw linkError;

  const { data, error: verifyError } = await publicClient().auth.verifyOtp({
    type: 'magiclink',
    token_hash: link.properties.hashed_token,
  });
  if (verifyError || !data.session) throw verifyError ?? new Error('Keine Sitzung');

  return json({ session: sessionPayload(data.session) });
});
