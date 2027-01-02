-- Tests für die Benachrichtigungen: wer welche Meldung bekommt und wer welche Geräte sieht.
-- Läuft als ein Block und endet absichtlich mit „TESTS_OK“, damit die Datenbank
-- alle Testdaten wieder zurückrollt. Ausführen mit: node scripts/db.mjs test
do $test$
declare
  v_ok text[] := '{}';
  p uuid[] := array[gen_random_uuid(), gen_random_uuid(), gen_random_uuid(), gen_random_uuid()];
  v_admin uuid := gen_random_uuid();
  v_new uuid := gen_random_uuid();
  v_season uuid;
  v_league uuid;
  m12 uuid;
  m13 uuid;
  m14 uuid;
  v_n integer;
  v_text text;
  v_time timestamptz;
  r record;
  k_p256dh text := repeat('B', 87);
  k_auth text := repeat('a', 22);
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
  -- Was zu einer Partie gerade im Ausgang liegt: „Empfänger|Titel|Text“
  execute $f$
    create function pg_temp.queued(m uuid) returns text language plpgsql as $b$
    declare v text;
    begin
      perform pg_temp.as_system();
      select string_agg(pr.display_name || '|' || o.title || '|' || o.body, ' // ' order by pr.display_name) into v
      from private.push_outbox o join public.profiles pr on pr.id = o.profile_id
      where o.match_id = m and o.done_at is null and pr.phone like '+4179888200%';
      return coalesce(v, '');
    end $b$
  $f$;

  update public.seasons set status = 'completed' where status = 'active';
  update private.push_outbox set done_at = now() where done_at is null;
  insert into auth.users (id, aud, role, created_at, updated_at)
  select u, 'authenticated', 'authenticated', now(), now() from unnest(p || v_admin) as u;
  insert into public.profiles (id, display_name, phone, stt_class, role)
  select p[i], 'Testperson ' || i, '+4179888200' || i, 'C8', case when i = 4 then 'admin' else 'player' end
  from generate_series(1, 4) as i;
  insert into public.profiles (id, display_name, phone, stt_class, role)
  values (v_admin, 'Testadmin', '+41798882009', 'C8', 'admin');

  -- ------------------------------------------------------------------
  -- Registrierung
  -- ------------------------------------------------------------------
  update private.push_outbox set done_at = now() where done_at is null;
  insert into auth.users (id, aud, role, created_at, updated_at) values (v_new, 'authenticated', 'authenticated', now(), now());
  insert into public.profiles (id, display_name, phone, stt_class) values (v_new, 'Testneu', '+41798882008', 'C8');
  select string_agg(pr.display_name || '|' || o.title || '|' || o.body || '|' || o.tab, ' // ' order by pr.display_name) into v_text
  from private.push_outbox o join public.profiles pr on pr.id = o.profile_id
  where o.done_at is null and (pr.phone like '+4179888200%' or pr.role <> 'admin');
  assert v_text = 'Testadmin|Testneu ist neu dabei|Klassierung: C8|admin // Testperson 4|Testneu ist neu dabei|Klassierung: C8|admin',
    'Registrierung: ' || coalesce(v_text, 'nichts');
  update public.profiles set status = 'paused' where id = v_new;
  select count(*) into v_n from private.push_outbox where done_at is null and title = 'Testneu ist neu dabei' and profile_id = v_admin;
  assert v_n = 1, 'Profil geändert: keine weitere Meldung';
  v_ok := array_append(v_ok, 'Registrierung: nur Admins, nur einmal');

  insert into public.seasons (month, planning_from, roster_freeze_at, result_lock_at)
  values ('2099-02-01', now() - interval '10 days', now() + interval '2 days', now() + interval '2 days')
  returning id into v_season;
  insert into public.leagues (season_id, tier, name) values (v_season, 2, 'Liga 2') returning id into v_league;

  -- ------------------------------------------------------------------
  -- Neuer Monat
  -- ------------------------------------------------------------------
  insert into public.league_members (season_id, league_id, profile_id) select v_season, v_league, unnest(p);
  select count(*), min(title || '|' || body) into v_n, v_text from private.push_outbox where season_id = v_season;
  assert v_n = 4 and v_text = 'Deine Gegner sind da|Du spielst im Februar in Liga 2.', 'neuer Monat: ' || v_n || ' ' || v_text;
  v_ok := array_append(v_ok, 'Neuer Monat: alle Eingeteilten bekommen ihre Liga');

  -- Läuft der Monat schon, gilt 9 Uhr am 1. (hier verschoben: der laufende Kalendermonat)
  update public.seasons set status = 'completed' where id = v_season;
  delete from public.seasons where month = date_trunc('month', now() at time zone 'Europe/Zurich')::date;
  insert into public.seasons (month) values (date_trunc('month', now() at time zone 'Europe/Zurich')::date)
  returning id into v_text;
  insert into public.leagues (season_id, tier, name) values (v_text::uuid, 1, 'Liga 1') returning id into v_league;
  insert into public.league_members (season_id, league_id, profile_id) values (v_text::uuid, v_league, p[1]);
  select send_after into v_time from private.push_outbox where season_id = v_text::uuid;
  assert v_time = greatest(now(), (date_trunc('month', now() at time zone 'Europe/Zurich') + interval '9 hours') at time zone 'Europe/Zurich'),
    'Uhrzeit: ' || v_time;
  delete from public.seasons where id = v_text::uuid;
  assert not exists (select 1 from private.push_outbox where season_id = v_text::uuid), 'mit dem Monat gelöscht';
  v_ok := array_append(v_ok, 'Neuer Monat: frühestens am 1. um 9 Uhr, verschwindet beim Rückgängigmachen');

  update public.seasons set status = 'active' where id = v_season;
  select id into v_league from public.leagues where season_id = v_season;
  insert into public.matches (season_id, league_id, player1_id, player2_id) values (v_season, v_league, p[1], p[2]) returning id into m12;
  insert into public.matches (season_id, league_id, player1_id, player2_id) values (v_season, v_league, p[1], p[3]) returning id into m13;
  insert into public.matches (season_id, league_id, player1_id, player2_id) values (v_season, v_league, p[1], p[4]) returning id into m14;

  -- ------------------------------------------------------------------
  -- Resultate
  -- ------------------------------------------------------------------
  perform pg_temp.as_user(p[1]);
  perform public.submit_result(m12, 3, 1);
  v_text := pg_temp.queued(m12);
  assert v_text = 'Testperson 2|Stimmt das Resultat?|Testperson 1 hat 3:1 für sich eingetragen.', v_text;
  perform pg_temp.as_user(p[1]);
  perform public.submit_result(m12, 2, 3);
  v_text := pg_temp.queued(m12);
  assert v_text = 'Testperson 2|Stimmt das Resultat?|Testperson 1 hat 3:2 für dich eingetragen.', v_text;
  v_ok := array_append(v_ok, 'Resultat eingetragen oder geändert: nur das Gegenüber, nur die neuste Meldung');

  perform pg_temp.as_user(p[2]);
  perform public.submit_result(m12, 1, 3);
  v_text := pg_temp.queued(m12);
  assert v_text like '%Testperson 1|Testperson 2 sieht es anders|Testperson 2 hat 3:1 für sich eingetragen. Stimmt das?%', v_text;
  v_ok := array_append(v_ok, 'Anderes Resultat: Die erste Person wird gefragt');

  perform pg_temp.as_user(p[1]);
  perform public.dispute_result(m12);
  v_text := pg_temp.queued(m12);
  assert v_text = 'Testadmin|Zwei sind sich nicht einig|Testperson 1 gegen Testperson 2: Bitte entscheide.'
    || ' // Testperson 4|Zwei sind sich nicht einig|Testperson 1 gegen Testperson 2: Bitte entscheide.', v_text;
  v_ok := array_append(v_ok, 'Nicht einig: alle Admins');

  perform pg_temp.as_user(p[1]);
  perform public.submit_result(m14, 3, 0);
  perform pg_temp.as_user(p[4]);
  perform public.submit_result(m14, 0, 3);
  perform pg_temp.as_user(p[1]);
  perform public.dispute_result(m14);
  v_text := pg_temp.queued(m14);
  assert v_text = 'Testadmin|Zwei sind sich nicht einig|Testperson 1 gegen Testperson 4: Bitte entscheide.', v_text;
  v_ok := array_append(v_ok, 'Nicht einig: nicht an den Admin, der selbst mitspielt');

  -- ------------------------------------------------------------------
  -- Forfait
  -- ------------------------------------------------------------------
  perform pg_temp.as_user(p[3]);
  perform public.give_forfeit(m13);
  v_text := pg_temp.queued(m13);
  assert v_text = 'Testperson 1|Testperson 3 gibt Forfait|Du gewinnst 3:0.', v_text;
  perform pg_temp.as_user(p[3]);
  perform public.revoke_forfeit(m13);
  v_text := pg_temp.queued(m13);
  assert v_text = 'Testperson 1|Forfait zurückgenommen|Dein Spiel gegen Testperson 3 ist wieder offen.', v_text;
  v_ok := array_append(v_ok, 'Forfait und zurückgenommenes Forfait: das Gegenüber');

  update private.push_outbox set done_at = now() where done_at is null;
  perform pg_temp.as_user(p[1]);
  perform public.submit_result(m13, 3, 0);
  perform pg_temp.as_system();
  update private.push_outbox set done_at = now() where done_at is null;
  perform pg_temp.as_user(p[3]);
  perform public.confirm_result(m13, 3, 0);
  assert pg_temp.queued(m13) = '', 'bestätigt: keine Meldung';
  update public.matches set status = 'locked' where season_id = v_season;
  assert pg_temp.queued(m13) = '' and pg_temp.queued(m12) = '', 'Monatswechsel: keine Meldung';
  v_ok := array_append(v_ok, 'Bestätigen und Monatsabschluss lösen keine Meldung aus');

  -- ------------------------------------------------------------------
  -- Geräte
  -- ------------------------------------------------------------------
  perform pg_temp.as_user(p[1]);
  perform public.save_push_subscription('https://fcm.googleapis.com/fcm/send/test-a', k_p256dh, k_auth);
  perform pg_temp.as_user(p[2]);
  select count(*) into v_n from public.push_subscriptions;
  assert v_n = 0, 'fremdes Gerät sichtbar';
  delete from public.push_subscriptions;
  get diagnostics v_n = row_count;
  assert v_n = 0, 'fremdes Gerät gelöscht';
  v_text := pg_temp.fails(format('insert into public.push_subscriptions (profile_id, endpoint, p256dh, auth) values (%L, %L, %L, %L)',
    p[1], 'https://fcm.googleapis.com/x', k_p256dh, k_auth));
  assert v_text like 'permission denied%', v_text;
  v_ok := array_append(v_ok, 'Geräte: nur die eigenen sichtbar und löschbar');

  foreach v_text in array array['https://example.com/x', 'http://fcm.googleapis.com/x', 'https://fcm.googleapis.com.example.com/x',
    'https://fcm.googleapis.com@example.com/x', 'https://127.0.0.1/x', 'https://example.com/.push.apple.com/'] loop
    assert pg_temp.fails(format('select public.save_push_subscription(%L, %L, %L)', v_text, k_p256dh, k_auth))
      like '%violates check constraint%', 'Adresse angenommen: ' || v_text;
  end loop;
  v_ok := array_append(v_ok, 'Geräte: nur Adressen der Browser-Dienste');

  perform public.save_push_subscription('https://fcm.googleapis.com/fcm/send/test-a', k_p256dh, k_auth);
  select count(*) into v_n from public.push_subscriptions;
  assert v_n = 1, 'Gerät übernommen';
  v_ok := array_append(v_ok, 'Geräte: Wer am selben Gerät neu einschaltet, übernimmt es');
  assert pg_temp.fails('select * from public.claim_push_messages()') like 'permission denied%', 'Ausgang abholen';
  assert pg_temp.fails('select public.finish_push_messages(array[]::bigint[], array[]::uuid[])') like 'permission denied%', 'abschliessen';

  -- ------------------------------------------------------------------
  -- Abholen
  -- ------------------------------------------------------------------
  perform pg_temp.as_system();
  insert into private.push_outbox (profile_id, title, body, send_after) values
    (p[1], 'ohne Gerät', '', now()), (p[2], 'jetzt', '', now()), (p[2], 'später', '', now() + interval '1 hour'),
    (p[2], 'zu alt', '', now() - interval '13 hours');
  select count(*), min(title) into v_n, v_text from public.claim_push_messages();
  assert v_n = 1 and v_text = 'jetzt', 'abgeholt: ' || v_n || ' ' || v_text;
  select count(*) into v_n from public.claim_push_messages();
  assert v_n = 0, 'nicht doppelt abgeholt';
  update private.push_outbox set claimed_at = now() - interval '6 minutes' where title = 'jetzt';
  select * into r from public.claim_push_messages();
  assert r.title = 'jetzt', 'nach einem gescheiterten Versuch nochmals';
  perform public.finish_push_messages(array[r.message_id], array[r.subscription_id]);
  assert (select done_at is not null from private.push_outbox where id = r.message_id), 'erledigt';
  assert not exists (select 1 from public.push_subscriptions where id = r.subscription_id), 'Gerät entfernt';
  v_ok := array_append(v_ok, 'Abholen: nur Fälliges, nicht doppelt, nur Server; tote Geräte fallen weg');

  raise exception 'TESTS_OK %', to_json(v_ok)::text;
end
$test$;
