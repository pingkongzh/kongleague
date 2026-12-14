#!/usr/bin/env node
// Datenbank-Werkzeug für das Supabase-Projekt, über die Management-API.
//
//   node scripts/db.mjs migrate   noch nicht eingespielte Migrationen ausführen
//   node scripts/db.mjs test      Datenbank-Tests aus supabase/tests ausführen
//   node scripts/db.mjs status    eingespielte Migrationen anzeigen
//   node scripts/db.mjs functions Serverfunktionen aus supabase/functions bereitstellen
//                                 (mit Namen dahinter nur diese, z. B. ohne test-login im Live-Projekt)
//
// Umgebungsvariablen:
//   SUPABASE_PROJECT_REF    Projekt-ID, z. B. yvfhbrfkqfgrwhyqjfpu (Pflicht)
//   SUPABASE_ACCESS_TOKEN   persönlicher Zugangstoken von supabase.com/dashboard/account/tokens
//
// Die Buchführung (supabase_migrations.schema_migrations) ist dieselbe wie beim
// Supabase-CLI, beide Werkzeuge können also abwechselnd verwendet werden.

import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const ref = process.env.SUPABASE_PROJECT_REF;
const token = process.env.SUPABASE_ACCESS_TOKEN;

if (!ref) {
  console.error('SUPABASE_PROJECT_REF fehlt (Projekt-ID aus der Supabase-Adresszeile).');
  process.exit(1);
}

async function query(sql) {
  const res = await fetch(`https://api.supabase.com/v1/projects/${ref}/database/query`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ query: sql }),
  });
  const text = await res.text();
  if (!res.ok) {
    let message = text;
    try {
      message = JSON.parse(text).message || text;
    } catch {
      // Antwort ist kein JSON
    }
    throw new Error(message);
  }
  return text ? JSON.parse(text) : [];
}

const literal = (value) => `'${String(value).replaceAll("'", "''")}'`;

function sqlFiles(dir) {
  return readdirSync(join(root, dir))
    .filter((f) => f.endsWith('.sql'))
    .sort()
    .map((f) => ({ name: f, sql: readFileSync(join(root, dir, f), 'utf8') }));
}

async function appliedVersions() {
  await query(`
    create schema if not exists supabase_migrations;
    create table if not exists supabase_migrations.schema_migrations (
      version text primary key,
      statements text[],
      name text
    );
  `);
  const rows = await query('select version from supabase_migrations.schema_migrations order by version');
  return new Set(rows.map((r) => r.version));
}

async function migrate() {
  const applied = await appliedVersions();
  const pending = sqlFiles('supabase/migrations').filter((f) => !applied.has(f.name.split('_')[0]));
  if (pending.length === 0) {
    console.log('Alle Migrationen sind eingespielt.');
    return;
  }
  for (const file of pending) {
    const [version, ...rest] = file.name.replace(/\.sql$/, '').split('_');
    process.stdout.write(`→ ${file.name} … `);
    await query(`
      begin;
      ${file.sql}
      ;
      insert into supabase_migrations.schema_migrations (version, name, statements)
      values (${literal(version)}, ${literal(rest.join('_'))}, array[${literal(file.sql)}]);
      commit;
    `);
    console.log('ok');
  }
}

async function status() {
  const applied = await appliedVersions();
  sqlFiles('supabase/migrations').forEach((f) => {
    console.log(`${applied.has(f.name.split('_')[0]) ? '✓' : '·'} ${f.name}`);
  });
}

// Jede Testdatei ist ein einziger DO-Block. Am Ende bricht er absichtlich mit
// „TESTS_OK <Liste>“ ab, damit die Datenbank alle Testdaten zurückrollt.
// Jede andere Fehlermeldung ist ein fehlgeschlagener Test.
async function test() {
  let failed = 0;
  for (const file of sqlFiles('supabase/tests')) {
    process.stdout.write(`${file.name} … `);
    try {
      await query(file.sql);
      failed += 1;
      console.log('FEHLER');
      console.log('   ✗ Test endete ohne TESTS_OK, Testdaten wurden evtl. gespeichert');
    } catch (error) {
      const match = /TESTS_OK (\[.*\])/s.exec(error.message);
      if (match) {
        const names = JSON.parse(match[1]);
        console.log(`ok (${names.length} Prüfungen)`);
        names.forEach((n) => console.log(`   ✓ ${n}`));
      } else {
        failed += 1;
        console.log('FEHLER');
        console.log(`   ✗ ${error.message}`);
      }
    }
  }
  if (failed > 0) process.exit(1);
}

// Jede Funktion wird mit dem gemeinsamen Ordner _shared hochgeladen;
// Supabase baut sie auf dem Server. Die Funktionen prüfen Anmeldungen selbst.
async function functions() {
  const dir = join(root, 'supabase/functions');
  const shared = readdirSync(join(dir, '_shared')).map((f) => `_shared/${f}`);
  const all = readdirSync(dir).filter((f) => !f.startsWith('_') && statSync(join(dir, f)).isDirectory());
  // Optional nur bestimmte Funktionen: node scripts/db.mjs functions register login …
  const wanted = process.argv.slice(3);
  const unknown = wanted.filter((n) => !all.includes(n));
  if (unknown.length) throw new Error(`Unbekannte Funktion: ${unknown.join(', ')}`);
  const names = wanted.length ? wanted : all;
  const appFiles = [
    ...readdirSync(join(root, 'src/rules'))
      .filter((f) => f.endsWith('.js') && !f.endsWith('.test.js'))
      .map((f) => ({ path: join(root, 'src/rules', f), name: `rules/${f}` })),
    { path: join(root, 'src/lib/constants.js'), name: 'lib/constants.js' },
  ];
  for (const name of names) {
    process.stdout.write(`→ ${name} … `);
    const form = new FormData();
    form.append(
      'metadata',
      new Blob([JSON.stringify({ entrypoint_path: `${name}/index.ts`, name, verify_jwt: false })], {
        type: 'application/json',
      })
    );
    const files = [
      ...readdirSync(join(dir, name)).map((f) => `${name}/${f}`),
      ...shared,
    ];
    files.forEach((file) => {
      form.append('file', new Blob([readFileSync(join(dir, file))], { type: 'application/typescript' }), file);
    });
    // Die Ligaregeln aus der App (src/rules) laufen auch auf dem Server, ohne Kopie im Repo
    appFiles.forEach(({ path, name: published }) => {
      form.append('file', new Blob([readFileSync(path)], { type: 'application/javascript' }), published);
    });
    const res = await fetch(`https://api.supabase.com/v1/projects/${ref}/functions/deploy?slug=${name}`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: form,
    });
    const text = await res.text();
    if (!res.ok) throw new Error(`${name}: ${text}`);
    console.log(`ok (Version ${JSON.parse(text).version})`);
  }
}

const command = process.argv[2];
const commands = { migrate, test, status, functions };
if (!commands[command]) {
  console.error('Verwendung: node scripts/db.mjs migrate | test | status | functions');
  process.exit(1);
}
commands[command]().catch((error) => {
  console.error(`\nFehler: ${error.message}`);
  process.exit(1);
});
