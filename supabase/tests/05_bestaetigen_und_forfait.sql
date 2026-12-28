-- Tests für das Bestätigen von Resultaten und das Forfait.
-- Läuft als ein Block und endet absichtlich mit „TESTS_OK“, damit die Datenbank
-- alle Testdaten wieder zurückrollt. Ausführen mit: node scripts/db.mjs test
do $test$
declare
  v_ok text[] := '{}';
  p uuid[] := array[gen_random_uuid(), gen_random_uuid(), gen_random_uuid(), gen_random_uuid()];
  v_admin uuid := gen_random_uuid();
  v_season uuid;
  v_league uuid;
  m12 uuid;
  m13 uuid;
  m14 uuid;
  m23 uuid;
  m24 uuid;
  m34 uuid;
  v_row public.matches;
  v_text text;
begin
  execute $f$
    create function pg_temp.as_user(uid uuid) returns void language plpgsql as $b$
    begin
      perform set_config('role', 'none', true);
      perform set_config('request.jwt.claims',
        json_build_object('sub', uid, 'role', 'authenticated')::text, true);
      perform set_config('role', 'authenticated', true);
    end $b$
  $f$;
  execute $f$
    create function pg_temp.as_system() returns void language plpgsql as $b$
    begin
      perform set_config('role', 'none', true);
      perform set_config('request.jwt.claims', '', true);
    end $b$
  $f$;
  -- Führt einen Aufruf aus, der scheitern muss, und gibt die Meldung zurück
  execute $f$
    create function pg_temp.fails(cmd text) returns text language plpgsql as $b$
    begin
      begin
        execute cmd;
      exception when others then
        return sqlerrm;
      end;
      return 'KEIN FEHLER';
    end $b$
  $f$;

  update public.seasons set status = 'completed' where status = 'active';
  insert into auth.users (id, aud, role, created_at, updated_at)
  select u, 'authenticated', 'authenticated', now(), now() from unnest(p || v_admin) as u;
  insert into public.profiles (id, display_name, phone, stt_class, role)
  select p[i], 'Testperson ' || i, '+4179888100' || i, 'C8', case when i = 4 then 'admin' else 'player' end
  from generate_series(1, 4) as i;
  insert into public.profiles (id, display_name, phone, stt_class, role)
  values (v_admin, 'Testadmin', '+41798881009', 'C8', 'admin');

  insert into public.seasons (month, planning_from, roster_freeze_at, result_lock_at)
  values ('2099-01-01', now() - interval '10 days', now() + interval '2 days', now() + interval '2 days')
  returning id into v_season;
  insert into public.leagues (season_id, tier, name) values (v_season, 1, 'Liga 1') returning id into v_league;
  insert into public.league_members (season_id, league_id, profile_id) select v_season, v_league, unnest(p);
  insert into public.matches (season_id, league_id, player1_id, player2_id) values (v_season, v_league, p[1], p[2]) returning id into m12;
  insert into public.matches (season_id, league_id, player1_id, player2_id) values (v_season, v_league, p[1], p[3]) returning id into m13;
  insert into public.matches (season_id, league_id, player1_id, player2_id) values (v_season, v_league, p[1], p[4]) returning id into m14;
  insert into public.matches (season_id, league_id, player1_id, player2_id) values (v_season, v_league, p[2], p[3]) returning id into m23;
  insert into public.matches (season_id, league_id, player1_id, player2_id) values (v_season, v_league, p[2], p[4]) returning id into m24;
  insert into public.matches (season_id, league_id, player1_id, player2_id) values (v_season, v_league, p[3], p[4]) returning id into m34;

  -- ------------------------------------------------------------------
  -- Bestätigen
  -- ------------------------------------------------------------------
  perform pg_temp.as_user(p[1]);
  v_row := public.submit_result(m12, 3, 1);
  assert v_row.status = 'entered' and v_row.confirmed_at is null, 'eingetragen, noch nicht bestätigt';
  assert v_row.correction_until = now() + interval '24 hours', 'Antwortfrist 24 h';
  v_text := pg_temp.fails(format('select public.confirm_result(%L, 3, 1)', m12));
  assert v_text like 'Das eigene Resultat%', 'selbst bestätigen: ' || v_text;
  perform pg_temp.as_user(p[3]);
  v_text := pg_temp.fails(format('select public.confirm_result(%L, 3, 1)', m12));
  assert v_text like 'Nur die beiden Spieler%', 'fremd bestätigen: ' || v_text;
  v_ok := array_append(v_ok, 'Bestätigen kann nur das Gegenüber');

  perform pg_temp.as_user(p[1]);
  v_row := public.submit_result(m12, 3, 2);
  assert v_row.score2 = 2 and v_row.previous_score1 is null, 'eigenen Eintrag ändern';
  perform pg_temp.as_user(p[2]);
  v_text := pg_temp.fails(format('select public.confirm_result(%L, 3, 1)', m12));
  assert v_text like 'Das Resultat wurde inzwischen geändert%', 'veraltet bestätigen: ' || v_text;
  v_row := public.confirm_result(m12, 3, 2);
  assert v_row.confirmed_at is not null and v_row.status = 'entered', 'bestätigt';
  v_ok := array_append(v_ok, 'Niemand bestätigt ein Resultat, das inzwischen geändert wurde');

  v_text := pg_temp.fails(format('select public.submit_result(%L, 0, 3)', m12));
  assert v_text like 'Dieses Resultat gilt%', 'nach dem Bestätigen ändern: ' || v_text;
  v_text := pg_temp.fails(format('select public.dispute_result(%L)', m12));
  assert v_text like 'Dieses Resultat gilt%', 'nach dem Bestätigen anfechten: ' || v_text;
  perform pg_temp.as_user(p[1]);
  v_text := pg_temp.fails(format('select public.submit_result(%L, 3, 0)', m12));
  assert v_text like 'Dieses Resultat gilt%', 'eigenes nach dem Bestätigen ändern: ' || v_text;
  v_ok := array_append(v_ok, 'Nach dem Bestätigen ändert niemand mehr etwas, ausser ein Admin');

  -- Nicht einverstanden: anderes Resultat, dann antwortet die erste Person
  v_row := public.submit_result(m13, 3, 1);
  perform pg_temp.as_user(p[3]);
  v_row := public.submit_result(m13, 1, 3);
  assert v_row.previous_score1 = 3 and v_row.previous_score2 = 1 and v_row.entered_by = p[3], 'zweite Runde';
  perform pg_temp.as_user(p[1]);
  v_text := pg_temp.fails(format('select public.submit_result(%L, 3, 0)', m13));
  assert v_text like 'Ihr seid euch nicht einig%', 'drittes Resultat: ' || v_text;
  v_row := public.submit_result(m13, 1, 3);
  assert v_row.confirmed_at is not null, 'dasselbe eintragen bestätigt';
  v_ok := array_append(v_ok, 'Bei einem anderen Resultat antwortet die erste Person; dasselbe eintragen gilt als Bestätigung');

  -- Zum ersten Resultat zurückkehren ist auch eine Einigung
  perform pg_temp.as_user(p[2]);
  perform public.submit_result(m23, 3, 1);
  perform pg_temp.as_user(p[3]);
  perform public.submit_result(m23, 3, 2);
  v_row := public.submit_result(m23, 3, 1);
  assert v_row.confirmed_at is not null, 'zurück zum ersten Resultat';
  v_ok := array_append(v_ok, 'Wer zum Resultat des Gegenübers zurückkehrt, bestätigt es damit');

  -- Ohne Antwort gilt es nach Ablauf der Frist
  perform pg_temp.as_user(p[2]);
  perform public.submit_result(m24, 3, 0);
  perform pg_temp.as_system();
  update public.matches set correction_until = now() where id = m24;
  perform pg_temp.as_user(p[4]);
  v_text := pg_temp.fails(format('select public.submit_result(%L, 0, 3)', m24));
  assert v_text like 'Dieses Resultat gilt%', 'nach der Frist ändern: ' || v_text;
  v_text := pg_temp.fails(format('select public.dispute_result(%L)', m24));
  assert v_text like 'Dieses Resultat gilt%', 'nach der Frist anfechten: ' || v_text;
  v_ok := array_append(v_ok, 'Ohne Antwort gilt das Resultat nach 24 Stunden');

  -- ------------------------------------------------------------------
  -- Admins spielen auch mit (#19)
  -- ------------------------------------------------------------------
  v_row := public.submit_result(m34, 0, 3);
  assert v_row.status = 'entered', 'Admin trägt eigene Partie ein: ' || v_row.status;
  perform pg_temp.as_user(p[3]);
  perform public.submit_result(m34, 3, 0);
  perform pg_temp.as_user(p[4]);
  perform public.dispute_result(m34);
  v_text := pg_temp.fails(format('select public.submit_result(%L, 0, 3)', m34));
  assert v_text like '%ein Admin entscheidet', 'eigene Partie entscheiden: ' || v_text;
  v_text := pg_temp.fails(format('select public.reset_result(%L)', m34));
  assert v_text like '%ein anderer Admin', 'eigene Partie zurücksetzen: ' || v_text;
  v_text := pg_temp.fails(format('select public.give_forfeit(%L, %L)', m34, p[3]));
  assert v_text like '%ein anderer Admin', 'Forfait in eigener Partie: ' || v_text;
  perform pg_temp.as_user(v_admin);
  v_row := public.submit_result(m34, 3, 0);
  assert v_row.status = 'decided' and v_row.previous_score1 is null, 'anderer Admin entscheidet';
  v_ok := array_append(v_ok, 'Admins sind bei eigenen Partien normale Spieler, ein anderer Admin entscheidet');

  -- ------------------------------------------------------------------
  -- Forfait
  -- ------------------------------------------------------------------
  perform pg_temp.as_user(p[2]);
  v_text := pg_temp.fails(format('select public.give_forfeit(%L)', m14));
  assert v_text like 'Forfait geben kann man nur für sich selbst%', 'fremde Partie: ' || v_text;
  perform pg_temp.as_user(p[1]);
  v_text := pg_temp.fails(format('select public.give_forfeit(%L, %L)', m14, p[4]));
  assert v_text like 'Forfait geben kann man nur für sich selbst%', 'für andere: ' || v_text;
  v_text := pg_temp.fails(format('select public.give_forfeit(%L)', m12));
  assert v_text like 'Für diese Partie gibt es schon%', 'nach dem Resultat: ' || v_text;
  v_ok := array_append(v_ok, 'Forfait gibt man nur selbst und nur bei einer eigenen offenen Partie');

  v_row := public.give_forfeit(m14);
  assert v_row.score1 = 0 and v_row.score2 = 3 and v_row.forfeit_by = p[1], 'Forfait: 0:3';
  perform pg_temp.as_user(p[4]);
  v_text := pg_temp.fails(format('select public.submit_result(%L, 3, 0)', m14));
  assert v_text like '%Forfait', 'Forfait überschreiben: ' || v_text;
  v_text := pg_temp.fails(format('select public.dispute_result(%L)', m14));
  assert v_text like 'Nur ein eingetragenes Resultat%', 'Forfait anfechten: ' || v_text;
  v_text := pg_temp.fails(format('select public.revoke_forfeit(%L)', m14));
  assert v_text like 'Zurücknehmen kannst du nur%', 'fremdes Forfait zurücknehmen: ' || v_text;
  perform pg_temp.as_user(p[1]);
  v_row := public.revoke_forfeit(m14);
  assert v_row.status = 'open' and v_row.score1 is null and v_row.forfeit_by is null, 'zurückgenommen';
  perform public.give_forfeit(m14);
  perform pg_temp.as_system();
  update public.matches set correction_until = now() where id = m14;
  perform pg_temp.as_user(p[1]);
  v_text := pg_temp.fails(format('select public.revoke_forfeit(%L)', m14));
  assert v_text like 'Zurücknehmen geht nicht mehr%', 'zu spät zurücknehmen: ' || v_text;
  v_ok := array_append(v_ok, 'Ein Forfait ist ein 3:0 für das Gegenüber und lässt sich 24 Stunden lang zurücknehmen');

  perform pg_temp.as_user(v_admin);
  v_row := public.submit_result(m14, 3, 1);
  assert v_row.forfeit_by is null and v_row.status = 'decided', 'Admin macht aus dem Forfait ein Resultat';
  v_row := public.give_forfeit(m14, p[4]);
  assert v_row.score1 = 3 and v_row.score2 = 0 and v_row.forfeit_by = p[4] and v_row.status = 'decided', 'Admin trägt Forfait ein';
  v_text := pg_temp.fails(format('select public.give_forfeit(%L, %L)', m14, p[2]));
  assert v_text like 'Diese Person spielt%', 'falsche Person: ' || v_text;
  v_row := public.reset_result(m14);
  assert v_row.forfeit_by is null and v_row.status = 'open', 'Forfait zurückgesetzt';
  v_ok := array_append(v_ok, 'Ein Admin kann ein Forfait eintragen, ändern und zurücksetzen');

  select string_agg(action, ',' order by id) into v_text from public.match_events where match_id = m14;
  assert v_text = 'forfeit,reset,forfeit,decided,forfeit,reset', 'Verlauf Forfait: ' || v_text;
  select string_agg(action, ',' order by id) into v_text from public.match_events where match_id = m12;
  assert v_text = 'entered,corrected,confirmed', 'Verlauf Bestätigen: ' || v_text;
  v_ok := array_append(v_ok, 'Bestätigen und Forfait stehen im Verlauf');

  -- ------------------------------------------------------------------
  -- Letzter Tag nach 22:00: antworten geht noch, eintragen nicht mehr
  -- ------------------------------------------------------------------
  perform pg_temp.as_user(p[1]);
  perform public.submit_result(m14, 3, 2);
  perform pg_temp.as_system();
  update public.seasons
  set roster_freeze_at = now() - interval '1 hour', result_lock_at = now() - interval '1 hour'
  where id = v_season;
  perform pg_temp.as_user(p[1]);
  v_text := pg_temp.fails(format('select public.submit_result(%L, 3, 0)', m14));
  assert v_text like '%Resultatsperre%', 'nach der Sperre ändern: ' || v_text;
  perform pg_temp.as_user(p[4]);
  v_text := pg_temp.fails(format('select public.submit_result(%L, 0, 3)', m14));
  assert v_text like '%Resultatsperre%', 'nach der Sperre anderes Resultat: ' || v_text;
  v_row := public.dispute_result(m14);
  assert v_row.status = 'disputed', 'nach der Sperre direkt an einen Admin';
  perform pg_temp.as_user(v_admin);
  perform public.reset_result(m14);
  perform pg_temp.as_user(p[1]);
  v_text := pg_temp.fails(format('select public.give_forfeit(%L)', m14));
  assert v_text like '%Resultatsperre%', 'Forfait nach der Sperre: ' || v_text;
  v_ok := array_append(v_ok, 'Nach der Resultatsperre kann man noch antworten, aber nichts mehr eintragen');

  perform pg_temp.as_system();
  update public.seasons set month = '2020-01-01' where id = v_season;
  assert (select private.answer_deadline(s) from public.seasons s where s.id = v_season) = '2020-01-31 23:00+00',
    'Antwortfrist endet mit dem Monat';
  v_ok := array_append(v_ok, 'Die Antwortfrist endet spätestens mit dem Monatswechsel');

  raise exception 'TESTS_OK %', to_json(v_ok);
end
$test$;
