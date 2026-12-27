-- Tests für die Zahlen auf der Startseite (league_numbers).
-- Läuft als ein Block und endet absichtlich mit „TESTS_OK“, damit die Datenbank
-- alle Testdaten wieder zurückrollt. Ausführen mit: node scripts/db.mjs test
do $test$
declare
  v_ok text[] := '{}';
  p uuid[] := array[gen_random_uuid(), gen_random_uuid(), gen_random_uuid(), gen_random_uuid(),
                    gen_random_uuid(), gen_random_uuid(), gen_random_uuid()];
  v_before integer;
  v_result jsonb;
  v_denied boolean := false;
begin
  -- Ein laufender Testmonat stört nicht: Er wird nur innerhalb dieses Blocks abgeschlossen und zurückgerollt.
  update public.seasons set status = 'completed' where status = 'active';
  select count(*) into v_before from public.profiles where status = 'active';

  insert into auth.users (id, aud, role, created_at, updated_at)
  select u, 'authenticated', 'authenticated', now(), now() from unnest(p) as u;
  insert into public.profiles (id, display_name, phone, stt_class)
  select p[i], 'Zahlen ' || i, '+4179888100' || i, 'C8' from generate_series(1, 7) as i;
  update public.profiles set status = 'paused' where id = p[7];

  -- Alles Weitere als Gast ohne Login
  perform set_config('request.jwt.claims', json_build_object('role', 'anon')::text, true);
  perform set_config('role', 'anon', true);
  v_result := public.league_numbers();
  assert v_result = jsonb_build_object('month', null, 'people', v_before + 6, 'leagues', null),
    'vor dem Start: ' || v_result;
  v_ok := array_append(v_ok, 'Vor dem ersten Monat zählen alle Angemeldeten, ohne Pausierte');

  begin
    perform 1 from public.profiles;
  exception when insufficient_privilege then
    v_denied := true;
  end;
  assert v_denied, 'Gäste dürfen keine Profile lesen';
  v_ok := array_append(v_ok, 'Gäste lesen die Zahlen, aber keine Profile');

  perform set_config('role', 'none', true);
  perform set_config('request.jwt.claims', '', true);
  perform public.apply_month_rollover(jsonb_build_object(
    'from_season_id', null,
    'next_month', '2099-01-01',
    'leagues', jsonb_build_array(to_jsonb(p[1:3]), to_jsonb(p[4:6]))
  ));
  perform set_config('role', 'anon', true);
  v_result := public.league_numbers();
  assert v_result = '{"month": "2099-01-01", "people": 6, "leagues": 2}'::jsonb, 'laufender Monat: ' || v_result;
  v_ok := array_append(v_ok, 'Im laufenden Monat zählen die Leute und Ligen dieses Monats');

  perform set_config('role', 'none', true);
  raise exception 'TESTS_OK %', to_jsonb(v_ok);
end
$test$;
