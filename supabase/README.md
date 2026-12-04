# Datenbank (Supabase)

Das Schema liegt als Migrationsdateien in `supabase/migrations`, die Tests in `supabase/tests`.
Geändert wird die Datenbank nur über neue Migrationsdateien, nie von Hand im Dashboard.

## Tabellen

| Tabelle | Inhalt | Wer darf schreiben |
|---|---|---|
| `profiles` | Name, Telefonnummer (+41…), STT-Klassierung, Rolle (player/admin), Status (active/paused) | der Spieler selbst (ohne Rolle; Status nur bis zum Kader-Freeze), Admins |
| `seasons` | Liga-Monat mit Fristen (Banner, Kader-Freeze, Resultatsperre), Status active/completed | Admins, Monatswechsel-Job |
| `leagues` | Liga pro Monat mit Stufe (1 = oberste) | Admins, Monatswechsel-Job |
| `league_members` | wer in welcher Liga spielt, Endplatzierung | Admins, Monatswechsel-Job |
| `matches` | Paarung, Resultat, wer wann eingetragen hat, Korrekturfrist, Status open/entered/disputed/locked | Spieler nur über die Funktionen unten, Admins |
| `match_events` | Verlauf jeder Änderung an einem Resultat | nur die Datenbank selbst |

Gäste ohne Login sehen nichts. Eingeloggte Mitglieder sehen alles, auch Telefonnummern (für WhatsApp).

## Funktionen für die App

- `submit_result(match_id, score1, score2)`: Resultat eintragen oder innerhalb der Korrekturfrist (24 h, höchstens bis zur Resultatsperre) korrigieren. Admins dürfen im laufenden Monat immer, auch um eine Anfechtung zu entscheiden.
- `dispute_result(match_id)`: Resultat anfechten, nur durch den Gegner dessen, der zuletzt eingetragen hat, innerhalb der Korrekturfrist.
- `reset_result(match_id)`: Resultat zurücksetzen, nur Admins.
- `season_deadlines(month)`: Fristen eines Monats in Schweizer Zeit, gleich wie `src/rules/deadlines.js`.

## Login mit Telefonnummer und PIN

Man meldet sich mit Telefonnummer und 6-stelligem PIN an. Technisch ist das Supabase Auth mit dem PIN als Passwort. Drei Serverfunktionen (`supabase/functions`) übernehmen alles Weitere:

| Funktion | Was sie tut |
|---|---|
| `register` | prüft den Club-Code, legt Konto und Profil an und meldet direkt an |
| `login` | Anmelden mit Telefonnummer und PIN; nach 5 Fehlversuchen ist die Nummer 15 Minuten gesperrt |
| `admin-reset-pin` | ein Admin setzt einen temporären PIN; beim nächsten Login muss der Spieler einen eigenen wählen |

- Die Selbst-Registrierung von Supabase ist ausgeschaltet (Auth-Einstellung „Allow new users to sign up“ aus). Neue Konten entstehen nur über `register`, also nur mit Club-Code.
- Die Anmelde-E-Mail eines Kontos ist ein interner Wert (HMAC der Konto-ID mit `AUTH_PEPPER`). Niemand kann sie erraten und die Login-Sperre umgehen, indem er Supabase direkt anspricht.
- Die Telefonnummer ist das Login. Ändern kann sie nur ein Admin, im Profil der App.
- Es werden keine SMS verschickt.

Geheime Werte der Funktionen (Supabase Dashboard → Edge Functions → Secrets, nie ins Repo):

| Name | Inhalt |
|---|---|
| `CLUB_CODE` | Club-Code für die Registrierung (Gross-/Kleinschreibung egal) |
| `AUTH_PEPPER` | zufälliger geheimer Wert, z. B. `openssl rand -hex 32`; nach dem Start nie mehr ändern, sonst kann sich niemand mehr anmelden |

Der erste Admin wird von Hand gesetzt: `update public.profiles set role = 'admin' where phone = '+41…';`

## Befehle

Benötigt die Projekt-ID und einen persönlichen Zugangstoken (supabase.com/dashboard/account/tokens):

```bash
export SUPABASE_PROJECT_REF=yvfhbrfkqfgrwhyqjfpu   # Entwicklungsprojekt kongleague-dev
export SUPABASE_ACCESS_TOKEN=...                   # nie ins Repo einchecken
npm run db:status    # welche Migrationen eingespielt sind
npm run db:migrate   # neue Migrationen einspielen
npm run db:test      # Tests für Rechte, Fristen und Resultate
npm run db:functions # Serverfunktionen bereitstellen
npm run db:e2e       # Registrieren, Anmelden, Sperre und PIN-Reset von aussen testen (legt Testkonten an und löscht sie wieder)
```

Hinter einem Proxy braucht Node zusätzlich `NODE_USE_ENV_PROXY=1`.

## Welche App-Version mit welcher Datenbank läuft

Siehe `src/backend/config.js`: Die Live-App (Vercel Production) zeigt bis zum Starttermin die bisherige Version. Die Vorschau zu jedem Pull Request (Vercel Preview) und `npm run dev` zeigen die neue Version mit dem Entwicklungsprojekt.

Die Tests laufen in einem einzigen Block, der am Ende absichtlich abbricht. So rollt die Datenbank alle Testdaten wieder zurück.
