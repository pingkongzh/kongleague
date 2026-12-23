-- Tests für die Sperre nach falschen Club-Codes (club_code_attempt).
-- Läuft als ein Block und endet absichtlich mit „TESTS_OK“, damit die Datenbank
-- alle Testdaten wieder zurückrollt. Ausführen mit: node scripts/db.mjs test
do $test$
declare
  v_ok text[] := '{}';
  v_n integer;
  i integer;
begin
  for i in 1..9 loop
    assert public.club_code_attempt('test-a', false) = 0, 'Fehlversuch ' || i || ' sperrt noch nicht';
  end loop;
  assert public.club_code_attempt('test-a', false) = 3600, '10. Fehlversuch sperrt';
  assert public.club_code_attempt('test-a', true) between 3590 and 3600, 'richtiger Code während der Sperre';
  v_ok := array_append(v_ok, 'Der 10. falsche Club-Code sperrt den Anschluss für eine Stunde, auch für den richtigen Code');

  assert public.club_code_attempt('test-b', true) = 0, 'anderer Anschluss, richtiger Code';
  assert public.club_code_attempt('test-b', false) = 0, 'anderer Anschluss, falscher Code';
  v_ok := array_append(v_ok, 'Andere Anschlüsse sind von der Sperre nicht betroffen');

  update private.club_code_attempts set locked_until = now() - interval '1 second' where source = 'test-a';
  assert public.club_code_attempt('test-a', false) = 3600, 'nach Ablauf sperrt der nächste falsche Code sofort';
  update private.club_code_attempts set locked_until = now() - interval '1 second' where source = 'test-a';
  assert public.club_code_attempt('test-a', true) = 0, 'nach Ablauf geht der richtige Code';
  select count(*) into v_n from private.club_code_attempts where source = 'test-a';
  assert v_n = 0, 'richtiger Code setzt die Zählung zurück';
  v_ok := array_append(v_ok, 'Nach Ablauf sperrt ein falscher Code sofort wieder, der richtige setzt die Zählung zurück');

  update private.club_code_attempts set last_failed_at = now() - interval '25 hours' where source = 'test-b';
  perform public.club_code_attempt('test-c', true);
  select count(*) into v_n from private.club_code_attempts where source = 'test-b';
  assert v_n = 0, 'alte Einträge werden gelöscht';
  v_ok := array_append(v_ok, 'Einträge werden nach einem Tag gelöscht');

  assert not has_function_privilege('anon', 'public.club_code_attempt(text, boolean)', 'execute')
    and not has_function_privilege('authenticated', 'public.club_code_attempt(text, boolean)', 'execute'), 'Rechte';
  v_ok := array_append(v_ok, 'Nur der Server darf Versuche festhalten');

  raise exception 'TESTS_OK %', to_json(v_ok);
end
$test$;
