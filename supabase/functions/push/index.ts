// Benachrichtigungen aufs Handy verschicken (Web-Push).
//
// Was zu senden ist, legt die Datenbank in private.push_outbox ab und weckt dann diese Funktion
// (Authorization: Bearer ROLLOVER_SECRET, wie beim Monatswechsel). Der Inhalt ist für das Gerät
// verschlüsselt; Apple, Google usw. stellen ihn nur zu.
import webpush from 'npm:web-push@3.6.7';
import { adminClient, env, error, json, safeEqual, serve } from '../_shared/common.ts';

type Row = {
  message_id: number;
  subscription_id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
  title: string;
  body: string;
  tab: string;
  tag: string;
};
type Outcome = 'sent' | 'gone' | 'failed';

async function send(row: Row): Promise<Outcome> {
  try {
    const { endpoint, method, headers, body } = webpush.generateRequestDetails(
      { endpoint: row.endpoint, keys: { p256dh: row.p256dh, auth: row.auth } },
      JSON.stringify({ title: row.title, body: row.body, tab: row.tab, tag: row.tag }),
      {
        TTL: 24 * 60 * 60,
        urgency: 'high',
        vapidDetails: {
          subject: 'https://app.pingkong.club',
          publicKey: env('VAPID_PUBLIC_KEY'),
          privateKey: env('VAPID_PRIVATE_KEY'),
        },
      }
    );
    const res = await fetch(endpoint, {
      method,
      headers: headers as Record<string, string>,
      body: body as unknown as BodyInit,
      redirect: 'manual',
      signal: AbortSignal.timeout(10_000),
    });
    if (res.ok) {
      await res.body?.cancel();
      return 'sent';
    }
    // Nur der Dienst, nie die Adresse: Wer sie kennt, könnte das Gerät ansprechen
    console.error(`Push ${new URL(endpoint).host}: ${res.status} ${(await res.text()).slice(0, 200)}`);
    return res.status === 404 || res.status === 410 ? 'gone' : 'failed';
  } catch (e) {
    console.error('Push:', e instanceof Error ? e.message : 'unbekannter Fehler');
    return 'failed';
  }
}

serve(async (req) => {
  const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');
  if (!safeEqual(token, env('ROLLOVER_SECRET'))) return error('Nicht erlaubt', 403);

  const admin = adminClient();
  const total = { sent: 0, gone: 0, failed: 0 };
  // In Portionen, damit ein voller Monatsstart nicht alles auf einmal verschickt
  for (let round = 0; round < 10; round += 1) {
    const { data, error: claimError } = await admin.rpc('claim_push_messages');
    if (claimError) throw claimError;
    const rows = (data ?? []) as Row[];
    if (rows.length === 0) break;

    const outcomes = await Promise.all(rows.map(send));
    outcomes.forEach((o) => (total[o] += 1));

    // Erledigt ist eine Meldung, wenn sie irgendwo ankam oder es kein Gerät mehr gibt.
    // Sonst versucht es der Job in der Datenbank nochmals, höchstens dreimal.
    const byMessage = new Map<number, Outcome[]>();
    rows.forEach((r, i) => byMessage.set(r.message_id, [...(byMessage.get(r.message_id) ?? []), outcomes[i]]));
    const done = [...byMessage].filter(([, o]) => o.includes('sent') || !o.includes('failed')).map(([id]) => id);
    const gone = rows.filter((_, i) => outcomes[i] === 'gone').map((r) => r.subscription_id);
    const { error: finishError } = await admin.rpc('finish_push_messages', { p_done: done, p_gone: gone });
    if (finishError) throw finishError;
  }
  return json(total);
});
