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

## Befehle

Benötigt die Projekt-ID und einen persönlichen Zugangstoken (supabase.com/dashboard/account/tokens):

```bash
export SUPABASE_PROJECT_REF=yvfhbrfkqfgrwhyqjfpu   # Entwicklungsprojekt kongleague-dev
export SUPABASE_ACCESS_TOKEN=...                   # nie ins Repo einchecken
npm run db:status    # welche Migrationen eingespielt sind
npm run db:migrate   # neue Migrationen einspielen
npm run db:test      # Tests für Rechte, Fristen und Resultate
```

Die Tests laufen in einem einzigen Block, der am Ende absichtlich abbricht. So rollt die Datenbank alle Testdaten wieder zurück.
