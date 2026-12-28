# KONGLeague – Hinweise für Claude

Monatsliga des Tischtennis-Clubs PINGKONG (Zürich). Mitglieder melden sich mit WhatsApp-Nummer und PIN an, werden jeden Monat in Ligen zu 3–5 Spielern eingeteilt, tragen Resultate selbst ein, und am Monatsende gibt es Auf- und Abstieg.

Live: https://app.pingkong.club (Vercel Production). Erste Runde: Januar 2027.

## Zusammenarbeit

- **Sprache:** Deutsch (Schweizer Schreibweise, kein ß), mit dem Nutzer per „Sie“. Texte in der App duzen die Spieler.
- **Pull Requests nur auf ausdrückliches Zeichen.** Erst umsetzen, testen, pushen, berichten, dann fragen.
- **Bei sichtbaren Änderungen zuerst ein Mockup** (HTML im Scratchpad, Screenshot schicken), bei Gestaltung mit 2–3 Varianten und einer Empfehlung.
- **Commits** auf dem Branch der Sitzung, Commit-Nachrichten auf Deutsch.
- **Fachbegriffe** im Gespräch erklären oder vermeiden, der Nutzer ist kein Entwickler.
- **Backlog** sind die GitHub-Issues (Labels `enhancement`, `change-request`, `bug`).
- Fabio („Pärkli“) ist Club-Admin und gibt fachliches Feedback.

## Umgebungen – wichtig

| | Supabase-Projekt | Wofür |
|---|---|---|
| **Live** | `kongleague` (`fgaubohhujettaklrvla`, Zürich) | echte Mitglieder |
| **Test** | `kongleague-dev` (`yvfhbrfkqfgrwhyqjfpu`) | Vercel-Vorschau zu jedem Branch, `npm run dev`, alle Experimente |

- **Experimente, Testdaten und neue Migrationen nur gegen die Testdatenbank.** Die Live-Datenbank wird nur nach einem Merge auf ausdrückliche Anweisung angefasst (Migration einspielen, Funktionen bereitstellen). Live nie Testkonten anlegen, keine Daten ändern, keine echten Personendaten auslesen.
- Welche App mit welcher Datenbank läuft, steht in `src/backend/config.js` (Production → Live, alles andere → Test). Die Testversion zeigt den gelben Hinweis „Testversion“ und „Spieler wechseln“.
- Die Testdatenbank wird von allen Sitzungen gemeinsam genutzt. Wer Migrationen oder grössere Testdaten-Änderungen macht, sagt das dem Nutzer vorher.
- Zugriff auf Supabase über die Verwaltungs-API `api.supabase.com` (Zugang wird vom Proxy der Umgebung gesetzt). Skripte so aufrufen:
  `export SUPABASE_PROJECT_REF=yvfhbrfkqfgrwhyqjfpu NODE_USE_ENV_PROXY=1 NODE_NO_WARNINGS=1`
- Geheime Werte (Club-Code, `AUTH_PEPPER`, `ROLLOVER_SECRET`, Tokens) nie in den Chat, nie ins Repo. Im Live-Projekt nie `ALLOW_TEST_LOGIN` oder `ALLOW_EARLY_ROLLOVER` setzen und `test-login` nicht bereitstellen.

## Technik

- React 18, Vite 6, Tailwind 4, Vitest, ESLint 9. Backend: Supabase (Postgres mit RLS, Auth, Storage, Edge Functions in Deno, pg_cron).
- Login: Telefonnummer + 6-stelliger PIN (Supabase Auth mit PIN als Passwort, interne E-Mail per HMAC). Registrierung nur mit Club-Code über die Funktion `register`.
- `src/App.jsx` ist die alte Version („legacy“, nur noch mit `VITE_APP_MODE=legacy`), nicht mehr erweitern. Die neue App liegt in `src/app/`.

| Ordner | Inhalt |
|---|---|
| `src/app/` | Bildschirme der neuen App (Login, Meine Spiele, Tabelle, Monats-Tab, Admin, Infobox `RulesModal.jsx`, Datenschutz `Privacy.jsx`) |
| `src/backend/` | Supabase-Anbindung, Datenladen (`useLeagueData.js`), Aktionen, Status-Logik |
| `src/rules/` | Ligaregeln (Fristen, Einteilung, Rangliste, Monatswechsel) – laufen auch auf dem Server in der Funktion `rollover` |
| `src/features/league/` | gemeinsame Komponenten (Spiele, Tabelle) – auch von der alten Version genutzt, Änderungen für die neue App per Prop einschalten |
| `supabase/migrations/` | Datenbank-Migrationen (nur neue Dateien anlegen, nie alte ändern) |
| `supabase/functions/` | Edge Functions: `register`, `login`, `admin-reset-pin`, `admin-exclude`, `rollover`, `push` (Benachrichtigungen), `test-login` (nur Test) |
| `supabase/tests/` | Datenbank-Tests (ein DO-Block, der am Ende absichtlich abbricht und so alles zurückrollt) |
| `supabase/README.md` | ausführliche Doku zu Tabellen, Status, Login, Monatswechsel, Secrets |

## Befehle

```bash
npm run lint && npm test && npm run build   # vor jedem Commit; läuft auch als GitHub-Prüfung
node scripts/db.mjs migrate                 # neue Migrationen einspielen (SUPABASE_PROJECT_REF setzen!)
node scripts/db.mjs test                    # Datenbank-Tests
node scripts/db.mjs functions [namen…]      # Edge Functions bereitstellen (live ohne test-login)
node scripts/auth-e2e.mjs                   # Login-E2E gegen die Testdatenbank
```

- Formatierung: Prettier mit `--single-quote --print-width 120`, nur für geänderte Dateien.
- **Im Browser prüfen:** `npm run build`, dann `npx vite preview --port 4173 --host 127.0.0.1` und ein Playwright-Skript im Scratchpad. Dafür ein **Wegwerf-Konto** in der Testdatenbank registrieren (Club-Code der Testdatenbank: `KONG-TEST`, Nummern im Bereich `+41798888…`), danach wieder löschen. Bestehende Testkonten nie löschen.
- Texte, die per CSS in Grossbuchstaben erscheinen, in Tests ohne Rücksicht auf Gross-/Kleinschreibung suchen.

## Fachliche Regeln (Kurzfassung)

- **Spielerstatus** (`profiles.status`): `active` (angemeldet; in der App „Neu“ wenn noch nie in einer Liga, sonst „Dabei“), `paused` („Pausiert“), `blocked` („Gesperrt“, Pflichtspiele nicht erreicht oder Admin), `excluded` („Ausgeschlossen“, nur über `admin-exclude`). Wer `active` ist, bleibt automatisch für jeden weiteren Monat angemeldet.
- **Begriffe:** „gesperrt“ nur für die Sperre wegen Pflichtspielen, „pausiert“ für freiwillig, „ausgeschlossen“ für dauerhaft.
- **Fristen:** Anmeldeschluss und Resultatsperre gleichzeitig am letzten Tag 22:00, Monatswechsel am 1. um 00:00 (stündlicher Job). Ein Resultat zählt sofort, das Gegenüber bestätigt es oder trägt ein anderes ein, dann antwortet die erste Person; sind sie nicht einig, entscheidet ein Admin. Ohne Antwort gilt es nach 24 h, am letzten Tag geht Antworten bis Mitternacht. Danach ändert es nur noch ein Admin, bei eigenen Partien ein anderer Admin.
- **Forfait:** gibt man nur für sich selbst (Admins für andere). Das Gegenüber gewinnt 3:0; für die Person selbst zählt es nicht als Pflichtspiel, auf der Player Card zählt es für beide nicht. Zurücknehmen geht 24 h. Überall mit „Forfait“ kennzeichnen.
- **Pflichtspiele:** mögliche Spiele − 1. Wer sie nicht erreicht, ist im nächsten Monat gesperrt.
- **Einteilung:** Neue nach Level, Rückkehrer in ihre letzte Liga. Liga 1 muss erkämpft werden. Unter 3 Angemeldeten keine Liga.
- **Level** (Klassierung) wählt man bei der Registrierung, danach ändert es nur ein Admin.
- Nicknames sind eindeutig (ohne Unterschied von Gross-/Kleinschreibung).
