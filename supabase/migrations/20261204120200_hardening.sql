-- Aufräumen nach dem Supabase Security und Performance Advisor.

-- 1. is_admin() in ein Schema verschieben, das die App-Schnittstelle (REST)
--    nicht anbietet. Die Policies und Funktionen verwenden sie weiterhin.
create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated, service_role;

alter function public.is_admin () set schema private;
revoke execute on function private.is_admin () from public, anon;
grant execute on function private.is_admin () to authenticated, service_role;

-- Funktionen und Trigger, die is_admin() aufrufen, auf das neue Schema umstellen
create or replace function public.profiles_guard ()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user = 'authenticated' and not private.is_admin() then
    if new.id <> old.id then
      raise exception 'Die Profil-ID kann nicht geändert werden';
    end if;
    if new.role <> old.role then
      raise exception 'Nur Admins können Rollen ändern';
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

do $$
declare
  f text;
begin
  -- submit_result und reset_result enthalten den Aufruf im Funktionstext
  foreach f in array array['submit_result(uuid, integer, integer)', 'reset_result(uuid)'] loop
    execute (
      select replace(pg_get_functiondef(('public.' || f)::regprocedure), 'public.is_admin()', 'private.is_admin()')
    );
  end loop;
end
$$;

-- 2. Policies: eine Lese-Regel für alle, Schreib-Regeln getrennt nur für Admins
--    (statt „for all“, das sich mit der Lese-Regel überschneidet)
do $$
declare
  t record;
begin
  for t in
    select * from (values
      ('seasons', 'Admins verwalten Monate'),
      ('leagues', 'Admins verwalten Ligen'),
      ('league_members', 'Admins verwalten Ligamitglieder'),
      ('matches', 'Admins verwalten Partien')
    ) as v (tbl, pol)
  loop
    execute format('drop policy %I on public.%I', t.pol, t.tbl);
    execute format(
      'create policy %I on public.%I for insert to authenticated with check ((select private.is_admin()))',
      t.pol || ' (anlegen)', t.tbl);
    execute format(
      'create policy %I on public.%I for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()))',
      t.pol || ' (ändern)', t.tbl);
    execute format(
      'create policy %I on public.%I for delete to authenticated using ((select private.is_admin()))',
      t.pol || ' (löschen)', t.tbl);
  end loop;
end
$$;

alter policy "Eigenes Profil ändern, Admins alle" on public.profiles
  using (id = (select auth.uid()) or (select private.is_admin()))
  with check (id = (select auth.uid()) or (select private.is_admin()));
alter policy "Admins löschen Profile" on public.profiles
  using ((select private.is_admin()));

-- 3. Indizes für Fremdschlüssel
create index league_members_league_season on public.league_members (league_id, season_id);
create index matches_league_season on public.matches (league_id, season_id);
create index matches_league_player1 on public.matches (league_id, player1_id);
create index matches_league_player2 on public.matches (league_id, player2_id);
create index matches_entered_by on public.matches (entered_by);
create index matches_disputed_by on public.matches (disputed_by);
