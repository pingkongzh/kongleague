-- Tests für den Monatswechsel in der Datenbank (apply_month_rollover).
-- Läuft als ein Block und endet absichtlich mit „TESTS_OK“, damit die Datenbank
-- alle Testdaten wieder zurückrollt. Ausführen mit: node scripts/db.mjs test
do $test$
declare
  v_ok text[] := '{}';
  p uuid[] := array[gen_random_uuid(), gen_random_uuid(), gen_random_uuid(),
                    gen_random_uuid(), gen_random_uuid(), gen_random_uuid()];
  v_result jsonb;
  v_start uuid;
  v_next uuid;
  v_version text;
  v_l1 uuid;
  v_l2 uuid;
  v_n integer;
  v_text text;
begin
  -- Ein bereits laufender Testmonat in der Entwicklungsdatenbank stört den Test
  -- nicht: Er wird nur innerhalb dieses Blocks abgeschlossen und danach zurückgerollt.
  update public.seasons set status = 'completed' where status = 'active';

  insert into auth.users (id, aud, role, created_at, updated_at)
  select u, 'authenticated', 'authenticated', now(), now() from unnest(p) as u;
  insert into public.profiles (id, display_name, phone, stt_class)
  select p[i], 'Spieler ' || i, '+4179888000' || i, 'C8' from generate_series(1, 6) as i;

  -- ------------------------------------------------------------------
  -- Startmonat
  -- ------------------------------------------------------------------
  v_result := public.apply_month_rollover(jsonb_build_object(
    'from_season_id', null,
    'next_month', '2099-01-01',
    'leagues', jsonb_build_array(to_jsonb(p[1:3]), to_jsonb(p[4:6]))
  ));
  assert v_result ->> 'status' = 'done', 'Startmonat: ' || v_result;
  assert (v_result ->> 'leagues')::int = 2 and (v_result ->> 'players')::int = 6, 'Startmonat Zahlen: ' || v_result;
  v_start := (v_result ->> 'season_id')::uuid;
  select count(*) into v_n from public.matches where season_id = v_start;
  assert v_n = 6, 'Spielplan jeder gegen jeden (2 × 3 Partien): ' || v_n;
  select id into v_l1 from public.leagues where season_id = v_start and tier = 1;
  select id into v_l2 from public.leagues where season_id = v_start and tier = 2;
  select string_agg(profile_id::text, ',') into v_text from public.league_members where league_id = v_l1;
  assert v_text like '%' || p[1] || '%' and v_text not like '%' || p[4] || '%', 'Liga 1 richtig besetzt';
  select roster_freeze_at::text into v_text from public.seasons where id = v_start;
  assert v_text like '2099-01-31 21:00%', 'Fristen gesetzt: ' || v_text;
  v_ok := array_append(v_ok, 'Startmonat: Ligen, Mitglieder, Spielplan und Fristen in einem Schritt');

  v_result := public.apply_month_rollover(jsonb_build_object(
    'from_season_id', null, 'next_month', '2099-02-01', 'leagues', jsonb_build_array(to_jsonb(p[1:3]))
  ));
  assert v_result ->> 'status' = 'skipped', 'zweiter Startmonat: ' || v_result;
  v_ok := array_append(v_ok, 'Ein zweiter Startmonat wird nicht angelegt, solange ein Monat läuft');

  -- ------------------------------------------------------------------
  -- Monatswechsel
  -- ------------------------------------------------------------------
  update public.matches set score1 = 3, score2 = 0, status = 'entered'
  where season_id = v_start and player1_id in (p[1], p[4]);
  v_version := public.season_results_version(v_start);

  begin
    perform public.apply_month_rollover(jsonb_build_object(
      'from_season_id', v_start, 'expected_version', 'veraltet', 'next_month', '2099-02-01',
      'leagues', '[]'::jsonb
    ));
    raise exception 'FAIL';
  exception when others then
    assert sqlerrm like 'Resultate haben sich%', 'veraltet: ' || sqlerrm;
  end;
  assert (select status from public.seasons where id = v_start) = 'active', 'nach Fehler unverändert';
  v_ok := array_append(v_ok, 'Haben sich Resultate geändert, bricht der Wechsel ab und nichts wird gespeichert');

  v_result := public.apply_month_rollover(jsonb_build_object(
    'from_season_id', v_start,
    'expected_version', v_version,
    'next_month', '2099-02-01',
    'final_ranks', jsonb_build_array(
      jsonb_build_object('profile_id', p[1], 'league_id', v_l1, 'rank', 1),
      jsonb_build_object('profile_id', p[3], 'league_id', v_l1, 'rank', 3)
    ),
    'auto_paused', to_jsonb(array[p[6]]),
    'leagues', jsonb_build_array(to_jsonb(array[p[1], p[2], p[4]]), to_jsonb(array[p[3], p[5]]))
  ));
  assert v_result ->> 'status' = 'done', 'Wechsel: ' || v_result;
  v_next := (v_result ->> 'season_id')::uuid;

  assert (select status from public.seasons where id = v_start) = 'completed', 'alter Monat abgeschlossen';
  assert (select status from public.seasons where id = v_next) = 'active', 'neuer Monat läuft';
  assert (select month from public.seasons where id = v_next) = '2099-02-01', 'neuer Monat ist Februar';
  select count(*) into v_n from public.matches where season_id = v_start and status <> 'locked';
  assert v_n = 0, 'alle Partien gesperrt: ' || v_n;
  assert (select final_rank from public.league_members where league_id = v_l1 and profile_id = p[1]) = 1, 'Endplatzierung';
  assert (select status from public.profiles where id = p[6]) = 'blocked', '0 Spiele → gesperrt';
  select count(*) into v_n from public.league_members where season_id = v_next;
  assert v_n = 5, 'neue Ligen: ' || v_n;
  select count(*) into v_n from public.matches where season_id = v_next;
  assert v_n = 4, 'neuer Spielplan (3 + 1 Partien): ' || v_n;
  select count(*) into v_n from public.match_events e join public.matches m on m.id = e.match_id
  where m.season_id = v_start and e.action = 'locked';
  assert v_n = 6, 'Sperre im Verlauf: ' || v_n;
  v_ok := array_append(v_ok, 'Wechsel: Endplatzierung, Partien gesperrt, alter Monat abgeschlossen, 0 Spiele gesperrt, neuer Spielplan');

  v_result := public.apply_month_rollover(jsonb_build_object(
    'from_season_id', v_start, 'expected_version', v_version, 'next_month', '2099-02-01', 'leagues', '[]'::jsonb
  ));
  assert v_result ->> 'status' = 'skipped', 'zweiter Lauf: ' || v_result;
  select count(*) into v_n from public.seasons where month = '2099-02-01';
  assert v_n = 1, 'kein doppelter Monat';
  v_ok := array_append(v_ok, 'Ein zweiter Lauf für denselben Monat tut nichts');

  -- Abgeschlossene Partien kann niemand mehr ändern
  perform set_config('request.jwt.claims', json_build_object('sub', p[1], 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);
  begin
    perform public.submit_result((select id from public.matches where season_id = v_start limit 1), 0, 3);
    raise exception 'FAIL';
  exception when others then
    assert sqlerrm like '%abgeschlossen%', 'alter Monat: ' || sqlerrm;
  end;
  begin
    perform public.apply_month_rollover('{}'::jsonb);
    raise exception 'FAIL';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.season_results_version(v_next);
    raise exception 'FAIL';
  exception when insufficient_privilege then null;
  end;
  perform set_config('role', 'none', true);
  v_ok := array_append(v_ok, 'Spieler können den Monatswechsel nicht selbst auslösen');

  -- Sperre: nicht selbst setzen, aber selbst wieder anmelden
  perform set_config('request.jwt.claims', json_build_object('sub', p[1], 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);
  begin
    update public.profiles set status = 'blocked' where id = p[1];
    raise exception 'FAIL';
  exception when others then
    assert sqlerrm like 'Sperren kann nur%', 'selbst sperren: ' || sqlerrm;
  end;
  perform set_config('request.jwt.claims', json_build_object('sub', p[6], 'role', 'authenticated')::text, true);
  update public.profiles set status = 'active' where id = p[6];
  perform set_config('role', 'none', true);
  assert (select status from public.profiles where id = p[6]) = 'active', 'selbst wieder angemeldet';
  update public.profiles set status = 'blocked' where id = p[6];
  v_ok := array_append(v_ok, 'Gesperrte melden sich selbst wieder an; sperren kann nur ein Admin oder der Monatswechsel');

  -- ------------------------------------------------------------------
  -- Letzten Wechsel rückgängig machen
  -- ------------------------------------------------------------------
  perform set_config('request.jwt.claims', json_build_object('sub', p[1], 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);
  begin
    perform public.undo_last_rollover();
    raise exception 'FAIL';
  exception when others then
    assert sqlerrm like 'Nur Admins%', 'Spieler rückgängig: ' || sqlerrm;
  end;
  perform set_config('role', 'none', true);
  update public.profiles set role = 'admin' where id = p[2];
  perform set_config('request.jwt.claims', json_build_object('sub', p[2], 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);
  v_result := public.undo_last_rollover();
  perform set_config('role', 'none', true);
  assert v_result ->> 'status' = 'undone', 'rückgängig: ' || v_result;
  assert (select status from public.seasons where id = v_start) = 'active', 'alter Monat wieder offen';
  assert not exists (select 1 from public.seasons where id = v_next), 'neuer Monat gelöscht';
  select count(*) into v_n from public.matches where season_id = v_start and status = 'locked';
  assert v_n = 0, 'Partien wieder offen: ' || v_n;
  select count(*) into v_n from public.matches where season_id = v_start and status = 'entered';
  assert v_n = 4, 'eingetragene Partien wieder eingetragen: ' || v_n;
  assert (select final_rank from public.league_members where league_id = v_l1 and profile_id = p[1]) is null, 'Endplatzierung entfernt';
  assert (select status from public.profiles where id = p[6]) = 'active', 'automatische Sperre aufgehoben';
  select count(*) into v_n from public.match_events e join public.matches m on m.id = e.match_id
  where m.season_id = v_start and e.action = 'locked';
  assert v_n = 0, 'Sperre aus dem Verlauf entfernt: ' || v_n;
  v_ok := array_append(v_ok, 'Admin macht den letzten Wechsel rückgängig: neuer Monat gelöscht, alter Monat offen, automatische Sperren aufgehoben');

  v_version := public.season_results_version(v_start);
  v_result := public.apply_month_rollover(jsonb_build_object(
    'from_season_id', v_start, 'expected_version', v_version, 'next_month', '2099-02-01',
    'leagues', jsonb_build_array(to_jsonb(p[1:3]))
  ));
  assert v_result ->> 'status' = 'done', 'erneuter Wechsel: ' || v_result;
  v_ok := array_append(v_ok, 'Nach dem Rückgängigmachen lässt sich der Monat wieder abschliessen');

  begin
    perform set_config('request.jwt.claims', json_build_object('sub', p[2], 'role', 'authenticated')::text, true);
    perform set_config('role', 'authenticated', true);
    perform public.undo_last_rollover();
    perform public.undo_last_rollover();
    raise exception 'FAIL';
  exception when others then
    assert sqlerrm like '%keinen Wechsel%' or sqlerrm like '%kein Monat%', 'zweimal rückgängig: ' || sqlerrm;
  end;
  perform set_config('role', 'none', true);
  v_ok := array_append(v_ok, 'Rückgängig geht nur einen Schritt zurück');

  -- ------------------------------------------------------------------
  -- Profilbild
  -- ------------------------------------------------------------------
  perform set_config('request.jwt.claims', json_build_object('sub', p[1], 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);
  update public.profiles set avatar_path = p[1] || '/bild.jpg' where id = p[1];
  begin
    update public.profiles set avatar_path = p[3] || '/fremd.jpg' where id = p[1];
    raise exception 'FAIL';
  exception when others then
    assert sqlerrm like '%eigenen Ordner%', 'fremder Ordner: ' || sqlerrm;
  end;
  perform set_config('role', 'none', true);
  assert (select avatar_path from public.profiles where id = p[1]) = p[1] || '/bild.jpg', 'Bild gesetzt';
  select count(*) into v_n from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname like '%Profilbild%';
  assert v_n = 4, 'Regeln für Profilbilder: ' || v_n;
  assert (select public from storage.buckets where id = 'avatars'), 'Bucket vorhanden';
  v_ok := array_append(v_ok, 'Profilbild nur aus dem eigenen Ordner; Regeln für Lesen, Hochladen, Ersetzen und Löschen eingerichtet');

  -- ------------------------------------------------------------------
  -- Offene Anfechtung beim Monatswechsel
  -- ------------------------------------------------------------------
  select id into v_next from public.seasons where status = 'active';
  update public.matches set score1 = 3, score2 = 1, status = 'disputed', entered_by = p[1],
         entered_at = now(), correction_until = now()
  where id = (select id from public.matches where season_id = v_next order by id limit 1);
  update public.matches set score1 = 3, score2 = 0, status = 'entered', entered_by = p[2],
         entered_at = now(), correction_until = now()
  where id = (select id from public.matches where season_id = v_next order by id limit 1 offset 1);
  v_version := public.season_results_version(v_next);
  v_result := public.apply_month_rollover(jsonb_build_object(
    'from_season_id', v_next, 'expected_version', v_version, 'next_month', '2099-03-01', 'leagues', '[]'::jsonb
  ));
  assert v_result ->> 'status' = 'done', 'Wechsel mit Anfechtung: ' || v_result;
  select count(*) into v_n from public.matches where season_id = v_next and status = 'disputed';
  assert v_n = 1, 'Anfechtung bleibt offen: ' || v_n;
  v_ok := array_append(v_ok, 'Beim Monatswechsel bleiben angefochtene Partien offen, alle anderen werden gesperrt');

  -- Ein Admin, der in dieser Partie nicht selbst mitspielt
  update public.profiles set role = 'admin' where id = p[6];
  perform set_config('request.jwt.claims', json_build_object('sub', p[6], 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);
  perform public.submit_result((select id from public.matches where season_id = v_next and status = 'disputed'), 1, 3);
  begin
    perform public.submit_result((select id from public.matches where season_id = v_next and status = 'locked' limit 1), 3, 0);
    raise exception 'FAIL';
  exception when others then
    assert sqlerrm like '%abgeschlossen%', 'gesperrte Partie im alten Monat: ' || sqlerrm;
  end;
  begin
    perform public.reset_result((select id from public.matches where season_id = v_next and status = 'decided'));
    raise exception 'FAIL';
  exception when others then
    assert sqlerrm like '%nur noch entscheiden%', 'zurücksetzen im alten Monat: ' || sqlerrm;
  end;
  perform set_config('role', 'none', true);
  select count(*) into v_n from public.matches where season_id = v_next and status = 'decided' and score1 = 1;
  assert v_n = 1, 'Entscheid nach dem Monatswechsel gespeichert';
  v_ok := array_append(v_ok, 'Nach dem Monatswechsel entscheidet der Admin offene Anfechtungen noch; zurücksetzen und andere Partien ändern geht nicht');

  -- ------------------------------------------------------------------
  -- Sperre läuft nach einem Monat ab
  -- ------------------------------------------------------------------
  select id into v_start from public.seasons where status = 'active';
  update public.profiles set status = 'active' where id = any (p);
  v_version := public.season_results_version(v_start);
  v_result := public.apply_month_rollover(jsonb_build_object(
    'from_season_id', v_start, 'expected_version', v_version, 'next_month', '2099-04-01',
    'leagues', jsonb_build_array(to_jsonb(p[1:3]))
  ));
  v_next := (v_result ->> 'season_id')::uuid;
  -- p1 spielt und wird mitten im Monat vom Admin gesperrt, p2 verpasst die Pflichtspiele,
  -- p4 und p5 setzen wegen einer Sperre aus, p5 meldet sich wieder an, p6 ist freiwillig pausiert
  update public.profiles set status = 'blocked' where id in (p[1], p[4]);
  update public.profiles set status = 'paused' where id = p[6];
  v_version := public.season_results_version(v_next);
  v_result := public.apply_month_rollover(jsonb_build_object(
    'from_season_id', v_next, 'expected_version', v_version, 'next_month', '2099-05-01',
    'auto_paused', to_jsonb(array[p[2]]), 'leagues', '[]'::jsonb
  ));
  assert v_result ->> 'status' = 'done', 'Wechsel mit Sperren: ' || v_result;
  select string_agg(status, ',' order by array_position(p, id)) into v_text from public.profiles where id = any (p);
  assert v_text = 'blocked,blocked,active,paused,active,paused', 'nach dem Sperrmonat: ' || v_text;
  v_ok := array_append(v_ok, 'Nach dem Sperrmonat wird aus gesperrt pausiert; neue Sperren gelten für den neuen Monat');

  perform set_config('request.jwt.claims', json_build_object('sub', p[2], 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);
  perform public.undo_last_rollover();
  perform set_config('role', 'none', true);
  select string_agg(status, ',' order by array_position(p, id)) into v_text from public.profiles where id = any (p);
  assert v_text = 'blocked,active,active,blocked,active,paused', 'Sperren nach dem Rückgängigmachen: ' || v_text;
  v_ok := array_append(v_ok, 'Rückgängig stellt abgelaufene Sperren wieder her');

  -- Stündlicher Auslöser ist eingerichtet
  select count(*) into v_n from cron.job where jobname = 'month-rollover' and schedule = '1 * * * *';
  assert v_n = 1, 'Cron-Job';
  v_ok := array_append(v_ok, 'Der stündliche Auslöser für den Monatswechsel ist eingerichtet');

  raise exception 'TESTS_OK %', to_json(v_ok);
end
$test$;
