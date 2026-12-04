-- Login mit Telefonnummer und 6-stelligem PIN (Phase 4)
--
-- Registrieren, Anmelden und PIN-Reset laufen über Serverfunktionen
-- (supabase/functions). Die Anmelde-E-Mail in auth.users ist ein interner,
-- nicht erratbarer Wert; Spieler sehen nur ihre Telefonnummer.

-- Nach einem PIN-Reset durch einen Admin muss der Spieler einen neuen PIN wählen.
alter table public.profiles
  add column must_change_pin boolean not null default false;

-- Fehlversuche pro Telefonnummer. Nur die Serverfunktion „login“ greift darauf zu.
create table private.login_attempts (
  phone text primary key,
  failed_count integer not null default 0,
  locked_until timestamptz,
  last_failed_at timestamptz
);
alter table private.login_attempts enable row level security;
revoke all on table private.login_attempts from public, anon, authenticated;
grant all on table private.login_attempts to service_role;

-- Prüft vor dem Anmelden, ob die Nummer gesperrt ist.
-- Liefert die Sekunden bis zum Ende der Sperre, 0 = nicht gesperrt.
create function public.login_lock_seconds (p_phone text)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select greatest(0, ceil(extract(epoch from locked_until - now())))::integer
     from private.login_attempts where phone = p_phone),
    0
  )
$$;

-- Hält das Ergebnis eines Anmeldeversuchs fest. Nach 5 Fehlversuchen in Folge
-- ist die Nummer 15 Minuten gesperrt.
create function public.login_record_attempt (p_phone text, p_success boolean)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count integer;
begin
  if p_success then
    delete from private.login_attempts where phone = p_phone;
    return 0;
  end if;

  insert into private.login_attempts as a (phone, failed_count, last_failed_at)
  values (p_phone, 1, now())
  on conflict (phone) do update
    set failed_count = case
          -- nach Ablauf einer Sperre neu zählen
          when a.locked_until is not null and a.locked_until <= now() then 1
          else a.failed_count + 1
        end,
        locked_until = case
          when a.locked_until is not null and a.locked_until <= now() then null
          else a.locked_until
        end,
        last_failed_at = now()
  returning failed_count into v_count;

  if v_count >= 5 then
    update private.login_attempts
    set locked_until = now() + interval '15 minutes'
    where phone = p_phone;
  end if;
  return v_count;
end;
$$;

-- Sperre aufheben, z. B. nach einem PIN-Reset durch einen Admin
create function public.login_clear_attempts (p_phone text)
returns void
language sql
security definer
set search_path = ''
as $$
  delete from private.login_attempts where phone = p_phone
$$;

revoke execute on function public.login_lock_seconds (text) from public, anon, authenticated;
revoke execute on function public.login_record_attempt (text, boolean) from public, anon, authenticated;
revoke execute on function public.login_clear_attempts (text) from public, anon, authenticated;
grant execute on function public.login_lock_seconds (text) to service_role;
grant execute on function public.login_record_attempt (text, boolean) to service_role;
grant execute on function public.login_clear_attempts (text) to service_role;

-- Telefonnummer und PIN-Pflicht ändern nur Admins und die Serverfunktionen.
-- Die Nummer ist das Login, eine Änderung braucht darum einen Admin.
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

-- Profile legt nur noch die Serverfunktion „register“ an.
drop policy "Eigenes Profil anlegen" on public.profiles;
revoke insert on table public.profiles from authenticated;
