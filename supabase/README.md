# Datenbank (Supabase)

Das Schema liegt als Migrationsdateien in `supabase/migrations`, die Tests in `supabase/tests`.
Geändert wird die Datenbank nur über neue Migrationsdateien, nie von Hand im Dashboard.

## Tabellen

| Tabelle | Inhalt | Wer darf schreiben |
|---|---|---|
| `profiles` | Nickname (eindeutig, Gross-/Kleinschreibung egal), WhatsApp-Nummer (+41…), Level, Rolle (player/admin), Status (active/paused/blocked/excluded), Profilbild | der Spieler selbst (Nickname und Profilbild; Status nur bis zum Kader-Freeze; nicht Rolle, Nummer und Level), Admins |
| `seasons` | Liga-Monat mit Fristen (Banner, Kader-Freeze, Resultatsperre), Status active/completed | Admins, Monatswechsel-Job |
| `leagues` | Liga pro Monat mit Stufe (1 = oberste) | Admins, Monatswechsel-Job |
| `league_members` | wer in welcher Liga spielt, Endplatzierung | Admins, Monatswechsel-Job |
| `matches` | Paarung, Resultat, wer wann eingetragen hat, Antwortfrist, Bestätigung, Forfait, Status open/entered/disputed/decided/locked | Spieler nur über die Funktionen unten, Admins |
| `match_events` | Verlauf jeder Änderung an einem Resultat | nur die Datenbank selbst |

Gäste ohne Login sehen nichts ausser den beiden Zahlen auf der Startseite (`league_numbers`). Eingeloggte Mitglieder sehen alles, auch Telefonnummern (für WhatsApp).

## Status eines Mitglieds

| App | Datenbank | Bedeutung |
|---|---|---|
| dabei | `active`, in einer Liga des laufenden Monats | spielt mit |
| offen | `active`, keiner Liga zugeteilt | neu oder zurück aus einer Pause, wird beim nächsten Wechsel nach Level eingeteilt |
| pausiert | `paused` | hat sich selbst abgemeldet |
| gesperrt | `blocked` | automatisch, weil die Pflichtspiele (mögliche Spiele − 1) nicht erreicht wurden (oder durch einen Admin); gilt für einen Monat, danach pausiert; kann sich selbst wieder anmelden |
| ausgeschlossen | `excluded` | dauerhaft durch einen Admin (Serverfunktion `admin-exclude`): spielt den laufenden Monat fertig, kann sich sofort nicht mehr anmelden, keine Resultate mehr eintragen oder anfechten und wird nicht mehr eingeteilt; die Nummer bleibt belegt, Resultate bleiben erhalten |

Selbst sperren kann sich niemand. Admins setzen den Status im Admin-Tab und können nach allen fünf filtern. Ausschliessen und Aufheben gehen nur über `admin-exclude` (mit Bestätigung in der App); Admins und sich selbst kann man nicht ausschliessen. Nach dem Aufheben ist der Spieler pausiert und meldet sich selbst wieder an.

## Funktionen für die App

- `league_numbers()`: Monat, Anzahl Leute und Anzahl Ligen für die Startseite, als einzige Funktion auch ohne Login. Fehlt sie oder gibt es noch keine Liga, zeigt die Startseite dort «Flug PK2027».
- `submit_result(match_id, score1, score2)`: Resultat eintragen, den eigenen Eintrag ändern oder als Gegenüber ein anderes Resultat eintragen (das bisherige steht dann in `previous_score1/2`, und die erste Person antwortet). Geht bis zur Resultatsperre und nur, solange das Resultat nicht bestätigt und die Antwortfrist (`correction_until`: 24 h, höchstens bis zum Monatswechsel) nicht vorbei ist. Was ein Admin bei fremden Partien einträgt, ist abgeschlossen (Status `decided`). Bei eigenen Partien ist ein Admin ein normaler Spieler. Nach dem Monatswechsel kann ein Admin nur noch Partien entscheiden, bei denen sich die beiden nicht einig sind.
- `confirm_result(match_id, score1, score2)`: Das Gegenüber bestätigt (`confirmed_at`). Das gesehene Resultat kommt mit, damit niemand eines bestätigt, das inzwischen geändert wurde. Der Status bleibt `entered`; fix ist ein Resultat, wenn `confirmed_at` gesetzt oder `correction_until` vorbei ist.
- `dispute_result(match_id)`: Das Gegenüber gibt die Partie an einen Admin weiter (Status `disputed`), innerhalb der Antwortfrist. Die App tut das erst, wenn schon beide ein Resultat eingetragen haben, oder nach der Resultatsperre. Solche Partien bleiben beim Monatswechsel offen; ein späterer Entscheid ändert nur die Tabelle des alten Monats, nicht die Einteilung.
- `give_forfeit(match_id, player_id)`: Forfait geben, ohne `player_id` für sich selbst (nur eigene offene Partie, bis zur Resultatsperre). Mit `player_id` trägt es ein Admin bei einer fremden Partie ein. Das Gegenüber gewinnt 3:0, `forfeit_by` hält fest, wer nicht gespielt hat; `src/rules/ranking.js` zählt die Partie für diese Person nicht als gespielt.
- `revoke_forfeit(match_id)`: eigenes Forfait innerhalb von 24 h zurücknehmen, höchstens bis zur Resultatsperre. Die Partie ist wieder offen.
- `reset_result(match_id)`: Resultat zurücksetzen, nur Admins, nur im laufenden Monat und nicht bei eigenen Partien.
- `member_activity()`: wann jedes Mitglied zuletzt online war (aus den Anmeldungen in `auth.sessions`, auf etwa eine Stunde genau), nur Admins.
- `season_deadlines(month)`: Fristen eines Monats in Schweizer Zeit, gleich wie `src/rules/deadlines.js`. Anmeldeschluss (`roster_freeze_at`) und Resultatsperre (`result_lock_at`) fallen beide auf den letzten Tag um 22:00.

## Profilbild

Jedes Mitglied braucht ein Profilbild; ohne Bild zeigt die App vor dem Start einen Bildschirm zum Hochladen (in der Testversion überspringbar). Die App schneidet das Bild quadratisch zu und verkleinert es auf 256 × 256 Pixel (JPEG, wenige KB). Gespeichert wird im öffentlichen Storage-Bucket `avatars` unter `<profil-id>/<zufälliger Name>.jpg`; wer die Adresse nicht kennt, findet das Bild nicht. Hochladen und Ersetzen nur im eigenen Ordner, löschen auch durch Admins (danach muss das Mitglied ein neues hochladen).

## Login mit Telefonnummer und PIN

Man meldet sich mit Telefonnummer und 6-stelligem PIN an. Technisch ist das Supabase Auth mit dem PIN als Passwort. Drei Serverfunktionen (`supabase/functions`) übernehmen alles Weitere:

| Funktion | Was sie tut |
|---|---|
| `register` | prüft den Club-Code (nach 5 falschen Codes ist der Internet-Anschluss eine Stunde gesperrt, danach nach jedem weiteren falschen), legt Konto und Profil an und meldet direkt an |
| `login` | Anmelden mit Telefonnummer und PIN; nach 5 Fehlversuchen ist die Nummer 15 Minuten gesperrt |
| `admin-reset-pin` | ein Admin setzt einen temporären PIN; beim nächsten Login muss der Spieler einen eigenen wählen |
| `admin-exclude` | ein Admin schliesst einen Spieler dauerhaft aus (Login gesperrt, Status `excluded`) oder hebt den Ausschluss auf (Status `paused`) |

- Die Selbst-Registrierung von Supabase ist ausgeschaltet (Auth-Einstellung „Allow new users to sign up“ aus). Neue Konten entstehen nur über `register`, also nur mit Club-Code.
- Die Anmelde-E-Mail eines Kontos ist ein interner Wert (HMAC der Konto-ID mit `AUTH_PEPPER`). Niemand kann sie erraten und die Login-Sperre umgehen, indem er Supabase direkt anspricht.
- Die Telefonnummer ist das Login. Ändern kann sie nur ein Admin, im Profil der App.
- Es werden keine SMS verschickt.

Geheime Werte der Funktionen (Supabase Dashboard → Edge Functions → Secrets, nie ins Repo):

| Name | Inhalt |
|---|---|
| `CLUB_CODE` | Club-Code für die Registrierung, genau 4 Ziffern (die App hat vier Felder) |
| `AUTH_PEPPER` | zufälliger geheimer Wert, z. B. `openssl rand -hex 32`; nach dem Start nie mehr ändern, sonst kann sich niemand mehr anmelden |
| `ROLLOVER_SECRET` | zufälliger geheimer Wert, mit dem der stündliche Job die Funktion `rollover` aufruft (gleicher Wert im Vault als `rollover_secret`) |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` | Schlüsselpaar für Benachrichtigungen, pro Projekt ein eigenes. Der öffentliche steht auch in `src/backend/config.js`. Nach dem Start nie mehr ändern, sonst müssen alle neu einschalten |
| `ALLOW_TEST_LOGIN` | nur im Entwicklungsprojekt `true`: Test-Funktion „Spieler wechseln“ (Serverfunktion `test-login`, Anmelden als anderes Mitglied ohne PIN). **Im Live-Projekt nie setzen.** |
| `ALLOW_EARLY_ROLLOVER` | nur im Entwicklungsprojekt `true`: Admins dürfen einen Monat vorzeitig abschliessen |

## Monatswechsel

Die Serverfunktion `rollover` berechnet mit den Ligaregeln aus `src/rules` den Plan für den Folgemonat. Das sind dieselben Regeln, die App und Tests verwenden; `npm run db:functions` lädt sie mit hoch. Gespeichert wird der Plan mit `apply_month_rollover` in einem einzigen Datenbank-Schritt.

Der Ablauf:
1. Endtabellen berechnen.
2. Wer abgemeldet oder ausgeschlossen ist, wird nicht eingeteilt; wer die Pflichtspiele (mögliche Spiele − 1) nicht erreicht hat, ist gesperrt. Eine Sperre gilt einen Monat: Wer sie ausgesetzt und sich nicht wieder angemeldet hat, ist danach pausiert.
3. Auf- und Abstieg.
4. Rückkehrer (nach Pause oder Sperre) starten als Letzte in ihrer letzten Liga; ist sie voll, rutschen sie eine Liga tiefer, gibt es sie nicht mehr, zählt das Level. Neue werden nach Level eingestuft.
5. Ligen ausgleichen.
6. Spielplan erstellen.
7. Alter Monat abgeschlossen, alle Partien gesperrt.

Sicherungen:
- Ein zweiter Lauf für denselben Monat tut nichts.
- Ändern sich Resultate während der Berechnung, bricht der Wechsel ab und speichert nichts.

Auslöser:
- **Automatisch:** Ein Job der Datenbank (`pg_cron`, Name `month-rollover`) ruft die Funktion jede Stunde auf. Sie wechselt nur, wenn der 1. des Folgemonats 00:00 Schweizer Zeit erreicht ist, und tut sonst nichts. Ein fehlgeschlagener Lauf wird so eine Stunde später wiederholt.
- **Admin in der App:** Startmonat anlegen, der Knopf erscheint ab dem 1. Januar 2027. Danach läuft der Wechsel nur automatisch; Monat vorzeitig abschliessen und Wechsel rückgängig machen zeigt nur die Testversion.
- **Testumgebung:** Mit dem Secret `ALLOW_EARLY_ROLLOVER=true` kann ein Admin den Monat auch vorzeitig abschliessen und so mehrere Monate hintereinander durchspielen. **Im Live-Projekt nie setzen.**

**Rückgängig machen:** Ein Admin kann den letzten Monatswechsel rückgängig machen (`undo_last_rollover`, Knopf im Admin-Tab). Der laufende Monat wird mit allen dort eingetragenen Resultaten gelöscht, der vorherige wieder geöffnet, automatische Sperren dieses Wechsels werden aufgehoben, dabei abgelaufene Sperren gelten wieder. Das geht nur einen Schritt zurück. Ist der vorherige Monat schon vorbei, schliesst ihn der stündliche Job innerhalb einer Stunde wieder ab.

Für den Job braucht es zwei Einträge im Vault (SQL-Editor, Werte nicht ins Repo):

```sql
select vault.create_secret('https://<projekt-id>.supabase.co', 'project_url');
select vault.create_secret('<gleicher Wert wie ROLLOVER_SECRET>', 'rollover_secret');
```

Der erste Admin wird von Hand gesetzt: `update public.profiles set role = 'admin' where phone = '+41…';`

## Benachrichtigungen (Web-Push)

Wer sie in der App einschaltet (Profil oder Hinweis in „Meine Spiele“), hinterlegt die Empfangsadresse seines Geräts in `push_subscriptions` (über `save_push_subscription`). Am iPhone geht das nur mit der App auf dem Home-Bildschirm. Beim Abmelden wird das Gerät entfernt.

| Ereignis | Wer | Wann |
|---|---|---|
| Resultat eingetragen oder vom Gegenüber anders eingetragen | wer antworten soll | sofort |
| Forfait gegeben oder zurückgenommen | Gegenüber | sofort |
| nicht einig | Admins, die nicht selbst mitspielen | sofort |
| neuer Monat | alle Eingeteilten | am 1. um 9 Uhr |

Ablauf: Trigger auf `matches` und `league_members` legen Meldungen in `private.push_outbox` ab und wecken die Serverfunktion `push`. Sie holt Fälliges mit `claim_push_messages` ab, verschickt es und meldet das Ergebnis mit `finish_push_messages`; Geräte, die es nicht mehr gibt, fallen dabei weg. Der Job `push` (`pg_cron`, alle 5 Minuten) schickt später Fälliges und wiederholt Gescheitertes, höchstens dreimal und nicht länger als 12 Stunden. Erledigtes wird nach einer Woche gelöscht. Ein Fehler dabei verhindert nie, dass ein Resultat gespeichert wird.

Funktion und Job verwenden dieselben Einträge im Vault und dasselbe `ROLLOVER_SECRET` wie der Monatswechsel.

**Live einschalten** (noch nicht gemacht): Migration einspielen, eigenes VAPID-Schlüsselpaar als Secrets setzen, Funktion `push` bereitstellen, öffentlichen Schlüssel bei `LIVE_PROJECT` in `src/backend/config.js` eintragen. Solange er dort leer ist, zeigt die Live-App nichts davon.

**Testen mit einem Handy:** in der Testversion als A einschalten, mit „Spieler wechseln“ zu B wechseln (das Gerät gehört weiter A) und ein Resultat gegen A eintragen.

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
npm run db:e2e-rollover  # Startmonat, Resultate, vorzeitiger Monatswechsel, Auf-/Abstieg, Pausieren, stündlicher Job (nur Entwicklungsprojekt)
```

Hinter einem Proxy braucht Node zusätzlich `NODE_USE_ENV_PROXY=1`.

## Welche App-Version mit welcher Datenbank läuft

Siehe `src/backend/config.js`:

| Wo | Datenbank |
|---|---|
| Live-App (Vercel Production, app.pingkong.club) | Live-Projekt `kongleague` (`fgaubohhujettaklrvla`, Zürich) |
| Vorschau zu jedem Pull Request (Vercel Preview) und `npm run dev` | Entwicklungsprojekt `kongleague-dev` (`yvfhbrfkqfgrwhyqjfpu`), mit Hinweis „Testversion“ |

Die Projekte stehen im Code, damit die Live-App nie aus Versehen mit der Testdatenbank läuft. `/v2` leitet auf `/` um (frühere Adresse der neuen Version).

Im Live-Projekt wird `test-login` nicht bereitgestellt:

```bash
SUPABASE_PROJECT_REF=fgaubohhujettaklrvla node scripts/db.mjs functions register login admin-reset-pin admin-exclude rollover push
```

Die Tests laufen in einem einzigen Block, der am Ende absichtlich abbricht. So rollt die Datenbank alle Testdaten wieder zurück.
