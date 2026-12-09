#!/usr/bin/env node
// End-to-End-Test für den Monatswechsel gegen das Entwicklungsprojekt
// (braucht ALLOW_EARLY_ROLLOVER=true bei den Funktions-Secrets).
//
//   SUPABASE_PROJECT_REF=… SUPABASE_ACCESS_TOKEN=… CLUB_CODE=… node scripts/rollover-e2e.mjs
//
// Bricht ab, wenn schon ein Monat läuft, damit keine Testdaten von Hand verloren
// gehen. Bestehende Mitglieder werden für die Dauer des Tests pausiert und danach
// wiederhergestellt; Testkonten (+41 79 888 77 xx) und Testmonate werden gelöscht.

import { createClient } from '@supabase/supabase-js';

const ref = process.env.SUPABASE_PROJECT_REF;
const token = process.env.SUPABASE_ACCESS_TOKEN;
const clubCode = process.env.CLUB_CODE || 'KONG-TEST';
if (!ref) throw new Error('SUPABASE_PROJECT_REF fehlt');

const api = (path, init = {}) =>
  fetch(`https://api.supabase.com/v1/projects/${ref}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...init.headers,
    },
  }).then(async (r) => {
    const text = await r.text();
    if (!r.ok) throw new Error(`${path}: ${text}`);
    return text ? JSON.parse(text) : null;
  });
const sql = (query) => api('/database/query', { method: 'POST', body: JSON.stringify({ query }) });

const keys = await api('/api-keys');
const publishableKey = keys.find((k) => k.type === 'publishable')?.api_key;
const url = `https://${ref}.supabase.co`;

async function call(name, body, accessToken) {
  const res = await fetch(`${url}/functions/v1/${name}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: publishableKey,
      ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
    },
    body: JSON.stringify(body),
  });
  return { status: res.status, body: await res.json().catch(() => ({})) };
}

let passed = 0;
function check(condition, name, detail) {
  if (!condition) throw new Error(`✗ ${name}${detail !== undefined ? `: ${JSON.stringify(detail)}` : ''}`);
  passed += 1;
  console.log(`   ✓ ${name}`);
}

const running = await sql(`select count(*)::int as n from public.seasons where status = 'active'`);
if (running[0].n > 0) {
  console.log('Abbruch: Es läuft schon ein Monat in der Datenbank. Test nicht gestartet, um nichts zu löschen.');
  process.exit(2);
}

const others = await sql(`select id, status from public.profiles where phone not like '+417988877%'`);
const PHONE = (i) => `+417988877${String(i).padStart(2, '0')}`;
// Klassierung bestimmt den Startmonat: p1–p4 stark (Liga 1), p5–p8 schwach (Liga 2)
const PLAYERS = [
  ['Admin Rollover', 'A16+'],
  ['Stark Zwei', 'B15'],
  ['Stark Drei', 'B14'],
  ['Stark Vier', 'B13'],
  ['Schwach Fünf', 'D5'],
  ['Schwach Sechs', 'D4'],
  ['Schwach Sieben', 'D3'],
  ['Schwach Acht', 'D2'],
];
const sessions = [];

try {
  if (others.length) await sql(`update public.profiles set status = 'paused' where phone not like '+417988877%'`);

  for (let i = 0; i < PLAYERS.length; i += 1) {
    const [displayName, sttClass] = PLAYERS[i];
    const r = await call('register', { displayName, phone: PHONE(i + 1), sttClass, pin: '424242', clubCode });
    if (r.status !== 201) throw new Error(`register ${displayName}: ${JSON.stringify(r.body)}`);
    const client = createClient(url, publishableKey, { auth: { persistSession: false } });
    await client.auth.setSession(r.body.session);
    const { data } = await client.auth.getUser();
    sessions.push({ id: data.user.id, client, token: r.body.session.access_token, name: displayName });
  }
  const [admin, ...rest] = sessions;
  await sql(`update public.profiles set role = 'admin' where id = '${admin.id}'`);

  let r = await call('rollover', {}, rest[0].token);
  check(r.status === 403, 'Spieler können den Monatswechsel nicht auslösen', r);
  r = await call('rollover', { source: 'cron' }, 'falsches-geheimnis');
  check(r.status === 403, 'Ohne richtiges Geheimnis kein Auslösen von aussen', r);

  r = await call('rollover', {}, admin.token);
  check(r.status === 200 && r.body.status === 'done' && r.body.kind === 'start', 'Admin legt den Startmonat an', r.body);
  check(r.body.players === 8 && r.body.leagues === 2, 'Startmonat: 8 Spieler in 2 Ligen (4/4)', r.body);

  const startSeason = r.body.season_id;
  const leagues = await sql(
    `select l.tier, m.profile_id from public.leagues l join public.league_members m on m.league_id = l.id
     where l.season_id = '${startSeason}' order by l.tier`
  );
  const tierOf = Object.fromEntries(leagues.map((x) => [x.profile_id, x.tier]));
  check(
    sessions.slice(0, 4).every((s) => tierOf[s.id] === 1) && sessions.slice(4).every((s) => tierOf[s.id] === 2),
    'Startmonat verteilt nach Klassierung von oben nach unten'
  );

  r = await call('rollover', {}, admin.token);
  check(r.status === 200 && r.body.status === 'not_due', 'Ohne „vorzeitig“ wartet der Wechsel bis Monatsende', r.body);

  // Resultate: in jeder Liga gewinnt der Erstgenannte gegen alle hinter ihm.
  // Ausnahme Liga 2: „Schwach Acht“ spielt gar nicht (→ wird pausiert).
  const order = (tier) => sessions.filter((s) => tierOf[s.id] === tier);
  const matches = await sql(
    `select id, player1_id, player2_id from public.matches where season_id = '${startSeason}'`
  );
  const byId = Object.fromEntries(sessions.map((s) => [s.id, s]));
  let entered = 0;
  for (const tier of [1, 2]) {
    const ranking = order(tier).map((s) => s.id);
    for (const m of matches) {
      const a = ranking.indexOf(m.player1_id);
      const b = ranking.indexOf(m.player2_id);
      if (a < 0 || b < 0) continue;
      if (tier === 2 && (byId[m.player1_id].name === 'Schwach Acht' || byId[m.player2_id].name === 'Schwach Acht')) {
        continue;
      }
      const [s1, s2] = a < b ? [3, 1] : [1, 3];
      const { error } = await byId[m.player1_id].client.rpc('submit_result', {
        p_match_id: m.id,
        p_score1: s1,
        p_score2: s2,
      });
      if (error) throw error;
      entered += 1;
    }
  }
  check(entered === 9, 'Spieler tragen 9 Resultate ein (Liga 1: 6, Liga 2: 3)', entered);

  // „Stark Drei“ meldet sich für den nächsten Monat ab
  const starkDrei = sessions.find((s) => s.name === 'Stark Drei');
  await starkDrei.client.from('profiles').update({ status: 'paused' }).eq('id', starkDrei.id);

  r = await call('rollover', { force: true }, admin.token);
  check(r.status === 200 && r.body.status === 'done' && r.body.early === true, 'Admin schliesst den Monat vorzeitig ab (Testumgebung)', r.body);
  check(r.body.promoted === 1 && r.body.relegated === 1 && r.body.autoPaused === 1, '1 Auf-, 1 Absteiger, 1 gesperrt (0 Spiele)', r.body);

  const next = await sql(
    `select l.tier, p.display_name from public.leagues l
     join public.league_members m on m.league_id = l.id join public.profiles p on p.id = m.profile_id
     where l.season_id = '${r.body.season_id}' order by l.tier, p.display_name`
  );
  const names = (tier) => next.filter((x) => x.tier === tier).map((x) => x.display_name).sort();
  // Liga 1 vorher: Admin, Stark Zwei, Stark Drei (abgemeldet), Stark Vier → Letzter weiterhin dabei: Stark Vier steigt ab
  // Liga 2 vorher: Schwach Fünf (Erster) steigt auf, Schwach Acht (0 Spiele) pausiert
  check(
    JSON.stringify(names(1)) === JSON.stringify(['Admin Rollover', 'Schwach Fünf', 'Stark Zwei']),
    'Liga 1: Aufsteiger Schwach Fünf, Absteiger Stark Vier, Stark Drei pausiert',
    names(1)
  );
  check(
    JSON.stringify(names(2)) === JSON.stringify(['Schwach Sechs', 'Schwach Sieben', 'Stark Vier']),
    'Liga 2: Absteiger Stark Vier, Schwach Acht nicht mehr dabei',
    names(2)
  );
  const statuses = await sql(
    `select display_name, status from public.profiles where phone like '+417988877%' and status <> 'active' order by 1`
  );
  check(
    JSON.stringify(statuses) ===
      JSON.stringify([
        { display_name: 'Schwach Acht', status: 'blocked' },
        { display_name: 'Stark Drei', status: 'paused' },
      ]),
    'Gesperrt: Schwach Acht (0 Spiele), pausiert: Stark Drei (abgemeldet)',
    statuses
  );
  const old = await sql(
    `select s.status, count(*) filter (where m.status <> 'locked')::int as open
     from public.seasons s join public.matches m on m.season_id = s.id where s.id = '${startSeason}' group by s.status`
  );
  check(old[0].status === 'completed' && old[0].open === 0, 'Alter Monat abgeschlossen, alle Partien gesperrt', old);

  // Wieder anmelden: kommt im übernächsten Monat als „Neuer“ nach Klassierung zurück.
  // Im zweiten Monat spielen alle, sonst würden sie nach Regel alle pausiert.
  const month2 = await sql(`select id, player1_id from public.matches where season_id = '${r.body.season_id}'`);
  for (const m of month2) {
    const { error } = await byId[m.player1_id].client.rpc('submit_result', { p_match_id: m.id, p_score1: 3, p_score2: 0 });
    if (error) throw error;
  }
  await starkDrei.client.from('profiles').update({ status: 'active' }).eq('id', starkDrei.id);
  r = await call('rollover', { force: true }, admin.token);
  check(r.status === 200 && r.body.status === 'done', 'Weiterer Monat lässt sich direkt anschliessen', r.body);
  const third = await sql(
    `select l.tier from public.leagues l join public.league_members m on m.league_id = l.id
     where l.season_id = '${r.body.season_id}' and m.profile_id = '${starkDrei.id}'`
  );
  check(third[0]?.tier === 1, 'Wer nach einer Pause zurückkommt, startet in seiner letzten Liga (Stark Drei: Liga 1)', third);

  // Stündlicher Job: ruft die Funktion mit dem Geheimnis aus dem Vault auf
  await sql(`select command from cron.job where jobname = 'month-rollover'`).then((rows) =>
    sql(rows[0].command)
  );
  let response = null;
  for (let i = 0; i < 15 && !response; i += 1) {
    await new Promise((resolve) => setTimeout(resolve, 1000));
    const rows = await sql(
      `select status_code, content from net._http_response order by created desc limit 1`
    );
    if (rows[0] && rows[0].content) response = rows[0];
  }
  check(
    response?.status_code === 200 && JSON.parse(response.content).status === 'not_due',
    'Der stündliche Job erreicht die Funktion; vor Monatsende tut sie nichts',
    response
  );

  console.log(`\n${passed} Prüfungen ok`);
} finally {
  await sql(`delete from public.seasons where id in (select season_id from public.league_members
             where profile_id in (select id from public.profiles where phone like '+417988877%'));
             delete from auth.users where id in (select id from public.profiles where phone like '+417988877%');`);
  for (const o of others) {
    await sql(`update public.profiles set status = '${o.status}' where id = '${o.id}'`);
  }
  console.log('Aufgeräumt: Testkonten und Testmonate gelöscht, bestehende Mitglieder wiederhergestellt');
}
