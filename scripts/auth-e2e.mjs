#!/usr/bin/env node
// End-to-End-Test für Registrieren, Anmelden, Sperre und PIN-Reset gegen ein
// Supabase-Projekt (nie gegen das Live-Projekt laufen lassen!).
//
//   SUPABASE_PROJECT_REF=… SUPABASE_ACCESS_TOKEN=… CLUB_CODE=… node scripts/auth-e2e.mjs
//
// Legt Testkonten mit Nummern +41 79 999 xx xx an und löscht sie am Ende wieder.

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
    const body = await r.text();
    if (!r.ok) throw new Error(`${path}: ${body}`);
    return body ? JSON.parse(body) : null;
  });
const sql = (query) => api('/database/query', { method: 'POST', body: JSON.stringify({ query }) });

const keys = await api('/api-keys');
const publishableKey = keys.find((k) => k.type === 'publishable')?.api_key;
const url = `https://${ref}.supabase.co`;
const client = () => createClient(url, publishableKey, { auth: { persistSession: false } });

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
  if (!condition) throw new Error(`✗ ${name}${detail ? `: ${JSON.stringify(detail)}` : ''}`);
  passed += 1;
  console.log(`   ✓ ${name}`);
}

// Schweizer Mobilnummern +41 79 999 xx x1 / x2 (11 Ziffern)
const suffix = String(Date.now()).slice(-3, -1);
const phoneA = `+4179999${suffix}01`;
const phoneB = `+4179999${suffix}02`;
const created = [];

try {
  let r = await call('register', { displayName: 'Test A', phone: phoneA, sttClass: 'C8', pin: '123456', clubCode: 'FALSCH' });
  check(r.status === 403 && r.body.field === 'clubCode', 'Falscher Club-Code wird abgelehnt', r);

  r = await call('register', { displayName: 'Test A', phone: phoneA, sttClass: 'C8', pin: '12345', clubCode });
  check(r.status === 400 && r.body.field === 'pin', 'PIN muss 6 Ziffern haben', r);

  r = await call('register', { displayName: 'Test A', phone: '079 123', sttClass: 'C8', pin: '123456', clubCode });
  check(r.status === 400 && r.body.field === 'phone', 'Ungültige Telefonnummer wird abgelehnt', r);

  r = await call('register', { displayName: 'Test A', phone: phoneA, sttClass: 'C8', pin: '123456', clubCode: clubCode.toLowerCase() });
  check(r.status === 201 && r.body.session?.access_token, 'Registrieren meldet direkt an (Club-Code ohne Gross/Klein)', r.status);

  const a = client();
  await a.auth.setSession(r.body.session);
  const { data: me } = await a.auth.getUser();
  created.push(me.user.id);
  const { data: profileA } = await a.from('profiles').select('*').eq('id', me.user.id).single();
  check(profileA.phone === phoneA && profileA.role === 'player', 'Profil ist angelegt, Rolle Spieler', profileA);
  check(!me.user.email.includes(phoneA.slice(1)), 'Interne Anmelde-E-Mail verrät die Nummer nicht');

  r = await call('register', { displayName: 'Doppelt', phone: phoneA, sttClass: 'C8', pin: '654321', clubCode });
  check(r.status === 409, 'Dieselbe Nummer kann sich nicht zweimal registrieren', r);

  r = await call('register', { displayName: 'TEST a', phone: `+4179999${suffix}03`, sttClass: 'C8', pin: '654321', clubCode });
  check(r.status === 409 && r.body.field === 'displayName', 'Derselbe Nickname (andere Gross-/Kleinschreibung) wird abgelehnt', r);

  const { error: signUpError } = await client().auth.signUp({ email: 'x@example.com', password: '123456' });
  check(Boolean(signUpError), 'Registrieren am Club-Code vorbei ist gesperrt');

  r = await call('login', { phone: phoneA, pin: '123456' });
  check(r.status === 200 && r.body.mustChangePin === false, 'Anmelden mit Nummer und PIN', r.status);

  const local = '0' + phoneA.slice(3);
  r = await call('login', { phone: local.replace(/(\d{3})(\d{3})(\d{2})(\d{2})/, '$1 $2 $3 $4'), pin: '123456' });
  check(r.status === 200, 'Anmelden auch mit Schweizer Schreibweise 079 …', r.status);

  for (let i = 1; i <= 4; i += 1) {
    r = await call('login', { phone: phoneA, pin: '000000' });
    check(r.status === 401 && r.body.attemptsLeft === 5 - i, `Fehlversuch ${i}: noch ${5 - i} Versuche`, r);
  }
  r = await call('login', { phone: phoneA, pin: '000000' });
  check(r.status === 429, '5. Fehlversuch sperrt die Nummer', r);
  r = await call('login', { phone: phoneA, pin: '123456' });
  check(r.status === 429 && /15 Minuten/.test(r.body.error), 'Während der Sperre hilft auch der richtige PIN nicht', r);

  r = await call('login', { phone: '+41799990000', pin: '123456' });
  check(r.status === 401 && r.body.error === 'Telefonnummer oder PIN stimmt nicht', 'Unbekannte Nummer: gleiche Meldung wie falscher PIN', r);

  r = await call('register', { displayName: 'Test B', phone: phoneB, sttClass: 'D2', pin: '222222', clubCode });
  const b = client();
  await b.auth.setSession(r.body.session);
  const { data: meB } = await b.auth.getUser();
  created.push(meB.user.id);

  r = await call('admin-reset-pin', { profileId: meB.user.id }, (await a.auth.getSession()).data.session.access_token);
  check(r.status === 403, 'Nur Admins können einen PIN zurücksetzen', r);

  await sql(`update public.profiles set role = 'admin' where id = '${meB.user.id}'`);
  r = await call('admin-reset-pin', { profileId: me.user.id }, (await b.auth.getSession()).data.session.access_token);
  check(r.status === 200 && /^\d{6}$/.test(r.body.temporaryPin), 'Admin setzt einen temporären PIN', r.status);
  const tempPin = r.body.temporaryPin;

  r = await call('login', { phone: phoneA, pin: '123456' });
  check(r.status === 401, 'Alter PIN gilt nicht mehr', r.status);
  r = await call('login', { phone: phoneA, pin: tempPin });
  check(r.status === 200 && r.body.mustChangePin === true, 'Temporärer PIN hebt die Sperre auf und verlangt einen neuen PIN', r);

  const a2 = client();
  await a2.auth.setSession(r.body.session);
  const { error: pinError } = await a2.auth.updateUser({ password: '987654' });
  const { error: flagError } = await a2.from('profiles').update({ must_change_pin: false }).eq('id', me.user.id);
  check(!pinError && !flagError, 'Spieler wählt einen neuen PIN', { pinError, flagError });
  r = await call('login', { phone: phoneA, pin: '987654' });
  check(r.status === 200 && r.body.mustChangePin === false, 'Anmelden mit dem neuen PIN', r);


  // Ausschliessen (#18): B ist Admin, A Spieler
  r = await call('admin-exclude', { profileId: meB.user.id, exclude: true }, (await a2.auth.getSession()).data.session.access_token);
  check(r.status === 403, 'Nur Admins können ausschliessen', r);
  r = await call('admin-exclude', { profileId: meB.user.id, exclude: true }, (await b.auth.getSession()).data.session.access_token);
  check(r.status === 400, 'Ein Admin kann sich nicht selbst ausschliessen', r);
  r = await call('admin-exclude', { profileId: me.user.id, exclude: true }, (await b.auth.getSession()).data.session.access_token);
  check(r.status === 200 && r.body.status === 'excluded', 'Admin schliesst einen Spieler aus', r);
  r = await call('login', { phone: phoneA, pin: '987654' });
  check(r.status === 403 && /Zugang zur Liga ist gesperrt/.test(r.body.error), 'Ausgeschlossener kann sich nicht mehr anmelden', r);
  const { error: refreshError } = await a2.auth.refreshSession();
  check(Boolean(refreshError), 'Auch eine bestehende Anmeldung lässt sich nicht mehr verlängern', refreshError?.message);
  r = await call('register', { displayName: 'Neu Versuch', phone: phoneA, sttClass: 'C8', pin: '111111', clubCode });
  check(r.status === 409, 'Mit derselben Nummer neu registrieren geht nicht', r);
  r = await call('admin-exclude', { profileId: me.user.id, exclude: false }, (await b.auth.getSession()).data.session.access_token);
  check(r.status === 200 && r.body.status === 'paused', 'Ausschluss aufheben: Spieler ist danach pausiert', r);
  r = await call('login', { phone: phoneA, pin: '987654' });
  check(r.status === 200, 'Nach dem Aufheben kann er sich wieder anmelden', r.status);

  console.log(`\n${passed} Prüfungen ok`);
} finally {
  if (created.length) {
    await sql(`delete from auth.users where id in (${created.map((id) => `'${id}'`).join(',')});
               delete from private.login_attempts where phone in ('${phoneA}', '${phoneB}', '+41799990000');`);
    console.log(`Aufgeräumt: ${created.length} Testkonten gelöscht`);
  }
}
