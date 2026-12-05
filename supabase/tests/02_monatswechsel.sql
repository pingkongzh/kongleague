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
  assert v_text like '2099-01-30 19:00%', 'Fristen gesetzt: ' || v_text;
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
  assert (select status from public.profiles where id = p[6]) = 'paused', 'auto-pausiert';
  select count(*) into v_n from public.league_members where season_id = v_next;
  assert v_n = 5, 'neue Ligen: ' || v_n;
  select count(*) into v_n from public.matches where season_id = v_next;
  assert v_n = 4, 'neuer Spielplan (3 + 1 Partien): ' || v_n;
  select count(*) into v_n from public.match_events e join public.matches m on m.id = e.match_id
  where m.season_id = v_start and e.action = 'locked';
  assert v_n = 6, 'Sperre im Verlauf: ' || v_n;
  v_ok := array_append(v_ok, 'Wechsel: Endplatzierung, Partien gesperrt, alter Monat abgeschlossen, 0 Spiele pausiert, neuer Spielplan');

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

  -- Stündlicher Auslöser ist eingerichtet
  select count(*) into v_n from cron.job where jobname = 'month-rollover' and schedule = '1 * * * *';
  assert v_n = 1, 'Cron-Job';
  v_ok := array_append(v_ok, 'Der stündliche Auslöser für den Monatswechsel ist eingerichtet');

  raise exception 'TESTS_OK %', to_json(v_ok);
end
$test$;
