-- #18 Spieler dauerhaft ausschliessen (Fabios Frontend-Feedback, Variante A)
--
-- „Ausgeschlossen“ (excluded) ist ein eigener Status, getrennt von „pausiert“
-- (freiwillig) und „gesperrt“ (Pflichtspiele nicht erreicht):
-- - Der Spieler kann sich sofort nicht mehr anmelden (Konto in Supabase Auth
--   gesperrt) und nicht mit derselben Nummer neu registrieren.
-- - Er spielt den laufenden Monat fertig: Seine Partien laufen normal, die
--   Gegner tragen weiter Resultate ein. Ab dem nächsten Monat wird er nicht mehr
--   eingeteilt. Seine Resultate bleiben in allen Tabellen erhalten.
-- - Setzen und Aufheben nur über die Serverfunktion „admin-exclude“; nach dem
--   Aufheben ist er pausiert und meldet sich selbst wieder an.

alter table public.profiles drop constraint profiles_status_check;
alter table public.profiles
  add constraint profiles_status_check check (status in ('active', 'paused', 'blocked', 'excluded'));

create or replace function public.profiles_guard ()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  -- Ausschliessen und Aufheben nur über die Serverfunktion (sperrt auch das Login)
  if current_user = 'authenticated'
     and (new.status = 'excluded' or old.status = 'excluded')
     and new.status <> old.status then
    raise exception 'Ausschliessen und Aufheben gehen nur über die Admin-Funktion „Dauerhaft ausschliessen“';
  end if;

  if current_user = 'authenticated' and not private.is_admin() then
    if new.id <> old.id then
      raise exception 'Die Profil-ID kann nicht geändert werden';
    end if;
    if new.role <> old.role then
      raise exception 'Nur Admins können Rollen ändern';
    end if;
    if new.phone <> old.phone then
      raise exception 'Die Telefonnummer kann nur ein Admin ändern';
    end if;
    if new.must_change_pin and not old.must_change_pin then
      raise exception 'Nur Admins können einen neuen PIN verlangen';
    end if;
    if new.avatar_path is distinct from old.avatar_path
       and new.avatar_path is not null
       and split_part(new.avatar_path, '/', 1) <> old.id::text then
      raise exception 'Das Profilbild muss im eigenen Ordner liegen';
    end if;
    if new.status = 'blocked' and old.status <> 'blocked' then
      raise exception 'Sperren kann nur ein Admin oder der Monatswechsel';
    end if;
    if new.status <> old.status and exists (
      select 1 from public.seasons
      where status = 'active' and now() >= roster_freeze_at
    ) then
      raise exception 'Der Kader für den Folgemonat ist eingefroren';
    end if;
  end if;
  new.updated_at := now();
  return new;
end;
$$;

-- Ausgeschlossene können auch mit einer noch gültigen Anmeldung nichts mehr eintragen
create function private.is_excluded ()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles where id = (select auth.uid()) and status = 'excluded'
  )
$$;
revoke execute on function private.is_excluded () from public, anon;
grant execute on function private.is_excluded () to authenticated, service_role;

do $$
declare
  v_def text;
  f text;
begin
  foreach f in array array['submit_result(uuid, integer, integer)', 'dispute_result(uuid)'] loop
    v_def := pg_get_functiondef(('public.' || f)::regprocedure);
    v_def := replace(v_def,
      E'  if v_uid is null then\n    raise exception ''Nicht angemeldet'';\n  end if;',
      E'  if v_uid is null then\n    raise exception ''Nicht angemeldet'';\n  end if;\n  if private.is_excluded() then\n    raise exception ''Dein Zugang zur Liga ist gesperrt'';\n  end if;');
    if v_def not like '%private.is_excluded()%' then
      raise exception '%: Stelle für die Prüfung nicht gefunden', f;
    end if;
    execute v_def;
  end loop;
end
$$;
