-- Status „gesperrt“ (blocked): wer im Monat 0 Spiele hatte, wird für den
-- Folgemonat automatisch gesperrt – bisher hiess das „pausiert“. Die Regel
-- bleibt gleich: Der Spieler kann sich vor dem Kader-Freeze selbst wieder
-- anmelden. „Pausiert“ heisst jetzt nur noch: selbst abgemeldet.
--
-- Status in der App:
--   dabei     active, in einer Liga des laufenden Monats
--   offen     active, noch keiner Liga zugeteilt (neu oder zurück aus einer Pause)
--   pausiert  paused, selbst abgemeldet
--   gesperrt  blocked, automatisch wegen 0 Spielen (oder durch einen Admin)

alter table public.profiles drop constraint profiles_status_check;
alter table public.profiles
  add constraint profiles_status_check check (status in ('active', 'paused', 'blocked'));

-- Bisherige automatische Pausen der letzten Wechsel werden zu Sperren
update public.profiles p set status = 'blocked'
where p.status = 'paused'
  and exists (select 1 from private.rollover_log l where p.id = any (l.auto_paused));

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

-- Monatswechsel: 0 Spiele → gesperrt (statt pausiert)
do $$
declare
  v_def text;
begin
  v_def := pg_get_functiondef('public.apply_month_rollover(jsonb)'::regprocedure);
  v_def := replace(v_def,
    'update public.profiles set status = ''paused'' where id = any (v_auto_paused);',
    'update public.profiles set status = ''blocked'' where id = any (v_auto_paused);');
  if v_def not like '%set status = ''blocked'' where id = any (v_auto_paused)%' then
    raise exception 'apply_month_rollover: Stelle zum Sperren nicht gefunden';
  end if;
  execute v_def;

  v_def := pg_get_functiondef('public.undo_last_rollover()'::regprocedure);
  v_def := replace(v_def,
    'where id = any (v_log.auto_paused) and status = ''paused'';',
    'where id = any (v_log.auto_paused) and status = ''blocked'';');
  if v_def not like '%and status = ''blocked'';%' then
    raise exception 'undo_last_rollover: Stelle zum Entsperren nicht gefunden';
  end if;
  execute v_def;
end
$$;
