-- Klassierung (Level) wählt man nur bei der Registrierung; danach ändert sie
-- nur ein Admin. Grund: Sie bestimmt die Startliga und die Niveau-Gruppen.
do $$
declare
  v_def text;
begin
  v_def := pg_get_functiondef('public.profiles_guard()'::regprocedure);
  v_def := replace(v_def,
    E'    if new.phone <> old.phone then\n      raise exception ''Die Telefonnummer kann nur ein Admin ändern'';\n    end if;',
    E'    if new.phone <> old.phone then\n      raise exception ''Die Telefonnummer kann nur ein Admin ändern'';\n    end if;\n    if new.stt_class is distinct from old.stt_class then\n      raise exception ''Die Klassierung kann nur ein Admin ändern'';\n    end if;');
  if v_def not like '%Die Klassierung kann nur ein Admin ändern%' then
    raise exception 'profiles_guard: Stelle für die Prüfung nicht gefunden';
  end if;
  execute v_def;
end
$$;
