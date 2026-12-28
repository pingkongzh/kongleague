-- Tests für Zugriffsrechte, Fristen und Resultate.
-- Läuft als ein Block und endet absichtlich mit „TESTS_OK“, damit die Datenbank
-- alle Testdaten wieder zurückrollt. Ausführen mit: node scripts/db.mjs test
do $test$
declare
  v_ok text[] := '{}';
  v_admin uuid := gen_random_uuid();
  v_p1 uuid := gen_random_uuid();
  v_p2 uuid := gen_random_uuid();
  v_p3 uuid := gen_random_uuid();
  v_outsider uuid := gen_random_uuid();
  v_season uuid;
  v_league uuid;
  m12 uuid;
  m13 uuid;
  m23 uuid;
  m_admin uuid;
  v_league2 uuid;
  v_n integer;
  i integer;
  v_row public.matches;
  v_text text;
  d record;
begin
  -- Hilfsfunktionen: als bestimmter Nutzer, als Gast oder als System handeln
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
    create function pg_temp.as_anon() returns void language plpgsql as $b$
    begin
      perform set_config('role', 'none', true);
      perform set_config('request.jwt.claims', json_build_object('role', 'anon')::text, true);
      perform set_config('role', 'anon', true);
    end $b$
  $f$;
  execute $f$
    create function pg_temp.as_system() returns void language plpgsql as $b$
    begin
      perform set_config('role', 'none', true);
      perform set_config('request.jwt.claims', '', true);
    end $b$
  $f$;

  -- ------------------------------------------------------------------
  -- Testdaten (als System)
  -- ------------------------------------------------------------------
  -- Ein laufender Testmonat in der Entwicklungsdatenbank stört nicht: Er wird
  -- nur innerhalb dieses Blocks abgeschlossen und danach zurückgerollt.
  update public.seasons set status = 'completed' where status = 'active';

  insert into auth.users (id, aud, role, phone, created_at, updated_at)
  select u, 'authenticated', 'authenticated', p, now(), now()
  from unnest(
    array[v_admin, v_p1, v_p2, v_p3, v_outsider],
    array['41790000001', '41790000002', '41790000003', '41790000004', '41790000005']
  ) as t (u, p);

  insert into public.profiles (id, display_name, phone, stt_class, role) values
    (v_admin, 'Admin', '+41790000001', 'C8', 'admin'),
    (v_p1, 'Spieler Eins', '+41790000002', 'C6', 'player'),
    (v_p2, 'Spieler Zwei', '+41790000003', 'D3', 'player'),
    (v_p3, 'Spieler Drei', '+41790000004', 'Hobby', 'player'),
    (v_outsider, 'Aussenstehend', '+41790000005', 'B12', 'player');

  insert into public.seasons (month, planning_from, roster_freeze_at, result_lock_at)
  values ('2099-01-01', now() - interval '10 days', now() + interval '1 day', now() + interval '2 days')
  returning id into v_season;

  insert into public.leagues (season_id, tier, name) values (v_season, 1, 'Liga 1')
  returning id into v_league;
  insert into public.league_members (season_id, league_id, profile_id)
  select v_season, v_league, unnest(array[v_p1, v_p2, v_p3]);

  insert into public.matches (season_id, league_id, player1_id, player2_id)
  values (v_season, v_league, v_p1, v_p2) returning id into m12;
  insert into public.matches (season_id, league_id, player1_id, player2_id)
  values (v_season, v_league, v_p1, v_p3) returning id into m13;
  insert into public.matches (season_id, league_id, player1_id, player2_id)
  values (v_season, v_league, v_p2, v_p3) returning id into m23;
  -- Ein Admin, der selbst mitspielt (Issue #19): eigene kleine Liga mit dem Admin
  insert into public.leagues (season_id, tier, name) values (v_season, 2, 'Liga 2')
  returning id into v_league2;
  insert into public.league_members (season_id, league_id, profile_id)
  select v_season, v_league2, unnest(array[v_admin, v_outsider]);
  insert into public.matches (season_id, league_id, player1_id, player2_id)
  values (v_season, v_league2, v_admin, v_outsider) returning id into m_admin;

  -- ------------------------------------------------------------------
  -- Fristen
  -- ------------------------------------------------------------------
  select * into d from public.season_deadlines('2027-01-01');
  assert d.planning_from = '2027-01-19 23:00+00', 'Banner Januar: ' || d.planning_from;
  assert d.roster_freeze_at = '2027-01-31 21:00+00', 'Anmeldung Januar: ' || d.roster_freeze_at;
  assert d.result_lock_at = '2027-01-31 21:00+00', 'Resultate Januar: ' || d.result_lock_at;
  assert d.rollover_at = '2027-01-31 23:00+00', 'Wechsel Januar: ' || d.rollover_at;
  select * into d from public.season_deadlines('2027-03-01');
  assert d.roster_freeze_at = '2027-03-31 20:00+00', 'Anmeldung März (Sommerzeit): ' || d.roster_freeze_at;
  select * into d from public.season_deadlines('2027-10-01');
  assert d.result_lock_at = '2027-10-31 21:00+00', 'Resultate Oktober (Winterzeit): ' || d.result_lock_at;
  v_ok := array_append(v_ok, 'Fristen in Schweizer Zeit, gleich wie in der App (inkl. Zeitumstellung)');

  insert into public.seasons (month, status) values ('2099-03-01', 'completed') returning id into v_text;
  select roster_freeze_at into d from public.seasons where id = v_text::uuid;
  assert d.roster_freeze_at = '2099-03-31 20:00+00', 'Fristen automatisch: ' || d.roster_freeze_at;
  v_ok := array_append(v_ok, 'Fristen werden beim Anlegen eines Monats automatisch gesetzt');

  begin
    insert into public.seasons (month) values ('2099-02-01');
    raise exception 'FAIL';
  exception when unique_violation then null;
  end;
  v_ok := array_append(v_ok, 'Es gibt höchstens einen laufenden Monat');

  -- ------------------------------------------------------------------
  -- Gäste
  -- ------------------------------------------------------------------
  perform pg_temp.as_anon();
  begin
    select count(*) into v_n from public.profiles;
    raise exception 'FAIL';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.submit_result(m12, 3, 0);
    raise exception 'FAIL';
  exception when insufficient_privilege then null;
  end;
  v_ok := array_append(v_ok, 'Gäste ohne Login sehen nichts und können nichts eintragen');

  -- ------------------------------------------------------------------
  -- Profile
  -- ------------------------------------------------------------------
  perform pg_temp.as_user(v_p1);
  select count(*) into v_n from public.profiles
  where phone is not null and id = any(array[v_admin, v_p1, v_p2, v_p3, v_outsider]);
  assert v_n = 5, 'Mitglied sieht alle Profile: ' || v_n;
  v_ok := array_append(v_ok, 'Mitglieder sehen alle Profile mit Telefonnummer');

  update public.profiles set display_name = 'Eins Neu' where id = v_p1;
  get diagnostics v_n = row_count;
  assert v_n = 1, 'eigenes Profil ändern';
  update public.profiles set display_name = 'Gehackt' where id = v_p2;
  get diagnostics v_n = row_count;
  assert v_n = 0, 'fremdes Profil darf nicht geändert werden';
  v_ok := array_append(v_ok, 'Mitglieder ändern nur ihr eigenes Profil');

  begin
    update public.profiles set display_name = '  SPIELER zwei ' where id = v_p1;
    raise exception 'FAIL';
  exception when unique_violation then null;
  end;
  v_ok := array_append(v_ok, 'Nicknames sind eindeutig, ohne Unterschied von Gross- und Kleinschreibung');

  begin
    update public.profiles set role = 'admin' where id = v_p1;
    raise exception 'FAIL';
  exception when others then
    assert sqlerrm like 'Nur Admins%', 'Rolle: ' || sqlerrm;
  end;
  v_ok := array_append(v_ok, 'Niemand kann sich selbst zum Admin machen');

  begin
    insert into public.profiles (id, display_name, phone, role)
    values (v_p1, 'Doppelt', '+41790000099', 'player');
    raise exception 'FAIL';
  exception when insufficient_privilege then null;
  end;
  v_ok := array_append(v_ok, 'Profile legt nur die Registrierung an, Mitglieder nicht direkt');

  begin
    update public.profiles set phone = '+41790000077' where id = v_p1;
    raise exception 'FAIL';
  exception when others then
    assert sqlerrm like '%Telefonnummer kann nur ein Admin%', 'Nummer: ' || sqlerrm;
  end;
  begin
    update public.profiles set must_change_pin = true where id = v_p1;
    raise exception 'FAIL';
  exception when others then
    assert sqlerrm like 'Nur Admins können einen neuen PIN%', 'PIN-Pflicht: ' || sqlerrm;
  end;
  v_ok := array_append(v_ok, 'Telefonnummer (= Login) und PIN-Pflicht ändern nur Admins');

  begin
    update public.profiles set stt_class = 'A16+' where id = v_p1;
    raise exception 'FAIL';
  exception when others then
    assert sqlerrm like 'Die Klassierung kann nur ein Admin%', 'Klassierung: ' || sqlerrm;
  end;
  perform pg_temp.as_user(v_admin);
  update public.profiles set stt_class = 'B11' where id = v_p1;
  get diagnostics v_n = row_count;
  assert v_n = 1, 'Admin ändert Klassierung';
  perform pg_temp.as_user(v_p1);
  v_ok := array_append(v_ok, 'Die Klassierung ändert nach der Registrierung nur ein Admin');

  begin
    perform public.login_record_attempt('+41790000002', false);
    raise exception 'FAIL';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.login_lock_seconds('+41790000002');
    raise exception 'FAIL';
  exception when insufficient_privilege then null;
  end;
  v_ok := array_append(v_ok, 'Mitglieder kommen nicht an die Login-Sperre heran');

  update public.profiles set status = 'paused' where id = v_p1;
  get diagnostics v_n = row_count;
  assert v_n = 1, 'vor dem Kader-Freeze pausieren';
  update public.profiles set status = 'active' where id = v_p1;
  v_ok := array_append(v_ok, 'Vor dem Kader-Freeze kann man sich abmelden und wieder anmelden');

  -- ------------------------------------------------------------------
  -- Ligen und Partien verwalten nur Admins
  -- ------------------------------------------------------------------
  begin
    insert into public.seasons (month) values ('2099-05-01');
    raise exception 'FAIL';
  exception when insufficient_privilege then null;
  end;
  update public.league_members set final_rank = 1 where profile_id = v_p1;
  get diagnostics v_n = row_count;
  assert v_n = 0, 'Ligamitglieder ändern';
  update public.matches set score1 = 3, score2 = 0, status = 'entered' where id = m12;
  get diagnostics v_n = row_count;
  assert v_n = 0, 'Partie direkt ändern';
  begin
    insert into public.match_events (match_id, action) values (m12, 'entered');
    raise exception 'FAIL';
  exception when insufficient_privilege then null;
  end;
  v_ok := array_append(v_ok, 'Mitglieder können Monate, Ligen, Partien und Verlauf nicht direkt ändern');

  -- ------------------------------------------------------------------
  -- Resultate eintragen
  -- ------------------------------------------------------------------
  begin
    perform public.submit_result(m12, 3, 3);
    raise exception 'FAIL';
  exception when others then
    assert sqlerrm like 'Ungültiges Resultat%', '3:3: ' || sqlerrm;
  end;
  v_ok := array_append(v_ok, 'Nur 3:0, 3:1 oder 3:2 sind gültig');

  v_row := public.submit_result(m12, 3, 1);
  assert v_row.status = 'entered' and v_row.entered_by = v_p1, 'eintragen';
  assert v_row.correction_until <= now() + interval '24 hours', 'Korrekturfrist 24 h';
  v_ok := array_append(v_ok, 'Spieler tragen das Resultat ihrer Partie ein');

  perform pg_temp.as_user(v_outsider);
  begin
    perform public.submit_result(m23, 3, 0);
    raise exception 'FAIL';
  exception when others then
    assert sqlerrm like 'Nur die beiden Spieler%', 'fremde Partie: ' || sqlerrm;
  end;
  perform pg_temp.as_user(v_p3);
  begin
    perform public.submit_result(m12, 0, 3);
    raise exception 'FAIL';
  exception when others then
    assert sqlerrm like 'Nur die beiden Spieler%', 'fremde Partie: ' || sqlerrm;
  end;
  v_ok := array_append(v_ok, 'Niemand kann Resultate fremder Partien eintragen');

  -- Gegner korrigiert innerhalb der Frist
  perform pg_temp.as_user(v_p2);
  v_row := public.submit_result(m12, 2, 3);
  assert v_row.score1 = 2 and v_row.entered_by = v_p2, 'korrigieren';
  v_ok := array_append(v_ok, 'Der Gegner kann das Resultat innerhalb von 24 Stunden korrigieren');

  -- Anfechten: erst nach der Korrekturfrist, nur der andere Spieler
  begin
    perform public.dispute_result(m12);
    raise exception 'FAIL';
  exception when others then
    assert sqlerrm like 'Das eigene Resultat%', 'eigenes anfechten: ' || sqlerrm;
  end;
  perform pg_temp.as_user(v_p1);
  begin
    perform public.dispute_result(m12);
    raise exception 'FAIL';
  exception when others then
    assert sqlerrm like 'Anfechten ist erst nach der Korrekturfrist%', 'zu früh anfechten: ' || sqlerrm;
  end;
  v_ok := array_append(v_ok, 'In den ersten 24 Stunden kann nur korrigiert werden, nicht angefochten');

  perform pg_temp.as_system();
  update public.matches set correction_until = now() - interval '1 minute' where id = m12;
  perform pg_temp.as_user(v_p2);
  begin
    perform public.submit_result(m12, 3, 0);
    raise exception 'FAIL';
  exception when others then
    assert sqlerrm like '%Korrekturfrist%abgelaufen%', 'nach Frist korrigieren: ' || sqlerrm;
  end;
  perform pg_temp.as_user(v_p1);
  v_row := public.dispute_result(m12);
  assert v_row.status = 'disputed' and v_row.disputed_by = v_p1, 'anfechten';
  assert v_row.score1 = 2 and v_row.score2 = 3, 'bis zum Entscheid gilt das letzte Resultat';
  begin
    perform public.submit_result(m12, 3, 0);
    raise exception 'FAIL';
  exception when others then
    assert sqlerrm like '%ein Admin entscheidet%', 'angefochten ändern: ' || sqlerrm;
  end;
  v_ok := array_append(v_ok, 'Nach 24 Stunden: nicht mehr korrigieren, aber anfechten (nur der andere Spieler)');

  perform pg_temp.as_user(v_admin);
  v_row := public.submit_result(m12, 3, 2);
  assert v_row.status = 'decided' and v_row.score1 = 3, 'Admin entscheidet';
  -- Spielt der Admin selbst mit, trägt er wie ein Spieler ein (Issue #19)
  v_row := public.submit_result(m_admin, 3, 1);
  assert v_row.status = 'entered' and v_row.entered_by = v_admin, 'Admin als Spieler: ' || v_row.status;
  perform pg_temp.as_user(v_outsider);
  v_row := public.submit_result(m_admin, 1, 3);
  assert v_row.status = 'entered' and v_row.score2 = 3, 'Gegner korrigiert das Resultat des Admins';
  -- Eigene angefochtene Partie: Der Admin entscheidet nicht selbst
  perform pg_temp.as_system();
  update public.matches set correction_until = now() - interval '1 minute' where id = m_admin;
  perform pg_temp.as_user(v_admin);
  v_row := public.dispute_result(m_admin);
  assert v_row.status = 'disputed', 'Admin ficht als Spieler an';
  begin
    perform public.submit_result(m_admin, 3, 0);
    raise exception 'FAIL';
  exception when others then
    assert sqlerrm like '%ein Admin entscheidet%', 'eigene Anfechtung entscheiden: ' || sqlerrm;
  end;
  v_ok := array_append(v_ok, 'Ein Admin, der selbst mitspielt, trägt wie jeder Spieler ein; über die eigene Anfechtung entscheidet ein anderer Admin');
  perform pg_temp.as_user(v_p1);
  begin
    perform public.submit_result(m12, 0, 3);
    raise exception 'FAIL';
  exception when others then
    assert sqlerrm like 'Ein Admin hat diese Partie entschieden%', 'nach Entscheid korrigieren: ' || sqlerrm;
  end;
  perform pg_temp.as_user(v_p2);
  begin
    perform public.dispute_result(m12);
    raise exception 'FAIL';
  exception when others then
    assert sqlerrm like 'Ein Admin hat diese Partie entschieden%', 'nach Entscheid anfechten: ' || sqlerrm;
  end;
  v_ok := array_append(v_ok, 'Nach dem Admin-Entscheid ist die Partie abgeschlossen: kein Korrigieren, kein Anfechten');

  -- Verlauf
  perform pg_temp.as_user(v_p3);
  select string_agg(action, ',' order by id) into v_text from public.match_events where match_id = m12;
  assert v_text = 'entered,corrected,disputed,resolved', 'Verlauf: ' || coalesce(v_text, '-');
  select count(*) into v_n from public.match_events where match_id = m12 and actor_id = v_p2;
  assert v_n = 1, 'Verlauf mit Person';
  v_ok := array_append(v_ok, 'Jede Änderung steht im Verlauf, mit Person und Resultat');

  -- Eintrag in den letzten 24 Stunden vor der Resultatsperre: sofort anfechtbar
  perform pg_temp.as_user(v_p1);
  perform public.submit_result(m13, 3, 0);
  perform pg_temp.as_system();
  update public.matches m set correction_until = s.result_lock_at
  from public.seasons s where s.id = m.season_id and m.id = m13;
  perform pg_temp.as_user(v_p3);
  v_row := public.dispute_result(m13);
  assert v_row.status = 'disputed', 'kurz vor Monatsende sofort anfechten';
  v_ok := array_append(v_ok, 'Eintrag kurz vor der Resultatsperre: Korrigieren und Anfechten sofort möglich');

  -- Admin setzt zurück
  perform pg_temp.as_user(v_p1);
  begin
    perform public.reset_result(m13);
    raise exception 'FAIL';
  exception when others then
    assert sqlerrm like 'Nur Admins%', 'zurücksetzen: ' || sqlerrm;
  end;
  perform pg_temp.as_user(v_admin);
  v_row := public.reset_result(m13);
  assert v_row.status = 'open' and v_row.score1 is null, 'zurückgesetzt';
  v_ok := array_append(v_ok, 'Nur Admins können ein Resultat zurücksetzen');

  -- ------------------------------------------------------------------
  -- Kader-Freeze und Resultatsperre
  -- ------------------------------------------------------------------
  perform pg_temp.as_system();
  update public.seasons
  set roster_freeze_at = now() - interval '1 hour'
  where id = v_season;
  perform pg_temp.as_user(v_p2);
  begin
    update public.profiles set status = 'paused' where id = v_p2;
    raise exception 'FAIL';
  exception when others then
    assert sqlerrm like '%eingefroren%', 'Freeze: ' || sqlerrm;
  end;
  update public.profiles set display_name = 'Zwei Neu' where id = v_p2;
  get diagnostics v_n = row_count;
  assert v_n = 1, 'Name ändern geht auch nach dem Freeze';
  perform pg_temp.as_user(v_admin);
  update public.profiles set status = 'paused' where id = v_p2;
  get diagnostics v_n = row_count;
  assert v_n = 1, 'Admin darf nach dem Freeze pausieren';
  v_ok := array_append(v_ok, 'Nach dem Kader-Freeze kann nur noch ein Admin pausieren');

  perform pg_temp.as_system();
  update public.seasons
  set planning_from = now() - interval '3 hours',
      roster_freeze_at = now() - interval '2 hours',
      result_lock_at = now() - interval '1 hour'
  where id = v_season;
  perform pg_temp.as_user(v_p2);
  begin
    perform public.submit_result(m23, 3, 0);
    raise exception 'FAIL';
  exception when others then
    assert sqlerrm like '%Resultatsperre%', 'Sperre: ' || sqlerrm;
  end;
  perform pg_temp.as_user(v_admin);
  v_row := public.submit_result(m23, 3, 0);
  assert v_row.status = 'decided', 'Admin nach Sperre';
  v_ok := array_append(v_ok, 'Nach der Resultatsperre trägt nur noch ein Admin ein');

  perform pg_temp.as_system();
  update public.seasons set status = 'completed' where id = v_season;
  perform pg_temp.as_user(v_admin);
  begin
    perform public.submit_result(m23, 0, 3);
    raise exception 'FAIL';
  exception when others then
    assert sqlerrm like '%abgeschlossen%', 'abgeschlossen: ' || sqlerrm;
  end;
  v_ok := array_append(v_ok, 'Abgeschlossene Monate bleiben unverändert lesbar');

  -- ------------------------------------------------------------------
  -- Sperre nach Fehlversuchen (wird von der Serverfunktion „login“ benutzt)
  -- ------------------------------------------------------------------
  perform pg_temp.as_system();
  for i in 1..4 loop
    perform public.login_record_attempt('+41790000002', false);
  end loop;
  assert public.login_lock_seconds('+41790000002') = 0, 'nach 4 Fehlversuchen nicht gesperrt';
  assert public.login_record_attempt('+41790000002', false) = 5, '5. Fehlversuch';
  assert public.login_lock_seconds('+41790000002') between 890 and 900, 'nach 5 Fehlversuchen 15 min gesperrt';
  update private.login_attempts set locked_until = now() - interval '1 second' where phone = '+41790000002';
  assert public.login_record_attempt('+41790000002', false) = 1, 'nach Ablauf der Sperre neu zählen';
  assert public.login_lock_seconds('+41790000002') = 0, 'nach Ablauf nicht mehr gesperrt';
  perform public.login_record_attempt('+41790000002', true);
  assert not exists (select 1 from private.login_attempts where phone = '+41790000002'), 'Erfolg setzt zurück';
  v_ok := array_append(v_ok, 'Nach 5 Fehlversuchen ist eine Nummer 15 Minuten gesperrt, ein Erfolg setzt zurück');

  -- ------------------------------------------------------------------
  -- Ausschliessen (#18)
  -- ------------------------------------------------------------------
  perform pg_temp.as_user(v_admin);
  begin
    update public.profiles set status = 'excluded' where id = v_p3;
    raise exception 'FAIL';
  exception when others then
    assert sqlerrm like 'Ausschliessen und Aufheben gehen nur%', 'direkt ausschliessen: ' || sqlerrm;
  end;
  v_ok := array_append(v_ok, 'Ausschliessen geht nur über die Admin-Funktion, auch nicht direkt durch Admins');

  perform pg_temp.as_system();
  update public.seasons set status = 'active', result_lock_at = now() + interval '2 days',
         roster_freeze_at = now() + interval '1 day', planning_from = now() - interval '1 day'
  where id = v_season;
  update public.profiles set status = 'excluded' where id = v_p3;
  update public.matches set score1 = null, score2 = null, status = 'open', entered_by = null,
         entered_at = null, correction_until = null, disputed_by = null, disputed_at = null
  where id = m13;
  perform pg_temp.as_user(v_p3);
  begin
    perform public.submit_result(m13, 0, 3);
    raise exception 'FAIL';
  exception when others then
    assert sqlerrm like 'Du bist von der Liga ausgeschlossen%', 'ausgeschlossen eintragen: ' || sqlerrm;
  end;
  begin
    update public.profiles set status = 'active' where id = v_p3;
    raise exception 'FAIL';
  exception when others then
    assert sqlerrm like 'Ausschliessen und Aufheben gehen nur%', 'selbst aufheben: ' || sqlerrm;
  end;
  perform pg_temp.as_user(v_p1);
  v_row := public.submit_result(m13, 3, 1);
  assert v_row.status = 'entered', 'Gegner trägt gegen Ausgeschlossenen weiter ein';
  v_ok := array_append(v_ok, 'Ausgeschlossene können nichts mehr eintragen oder sich selbst freischalten; ihre Gegner spielen den Monat normal fertig');

  perform pg_temp.as_system();
  raise exception 'TESTS_OK %', to_json(v_ok);
end
$test$;
