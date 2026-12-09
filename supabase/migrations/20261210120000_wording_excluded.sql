-- Wortwahl (#7): „gesperrt“ ist nur für die Monatssperre wegen fehlender
-- Pflichtspiele reserviert. Ausgeschlossene bekommen eine eigene Meldung.
do $$
declare
  v_def text;
  f text;
begin
  foreach f in array array['submit_result(uuid, integer, integer)', 'dispute_result(uuid)'] loop
    v_def := pg_get_functiondef(('public.' || f)::regprocedure);
    v_def := replace(v_def, '''Dein Zugang zur Liga ist gesperrt''', '''Du bist von der Liga ausgeschlossen''');
    if v_def not like '%Du bist von der Liga ausgeschlossen%' then
      raise exception '%: Meldung nicht gefunden', f;
    end if;
    execute v_def;
  end loop;
end
$$;
