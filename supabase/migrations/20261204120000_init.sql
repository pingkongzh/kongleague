-- KONGLeague MVP: Grundschema
-- Tabellen, Fristen, Zugriffsrechte (RLS) und Funktionen für Resultate.
-- Alle Zeiten gelten in Schweizer Zeit (Europe/Zurich).

-- ============================================================================
-- Tabellen
-- ============================================================================

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null check (char_length(btrim(display_name)) between 2 and 40),
  -- Einheitliches Format +41…, siehe src/lib/phone.js
  phone text not null unique check (phone ~ '^\+[1-9][0-9]{7,14}$'),
  stt_class text not null default 'Hobby' check (
    stt_class in (
      'Hobby', '≈ D-Niveau', '≈ C-Niveau', '≈ B-Niveau',
      'D1', 'D2', 'D3', 'D4', 'D5',
      'C6', 'C7', 'C8', 'C9', 'C10',
      'B11', 'B12', 'B13', 'B14', 'B15',
      'A16+'
    )
  ),
  role text not null default 'player' check (role in ('player', 'admin')),
  -- 'paused' = nimmt am Folgemonat nicht teil
  status text not null default 'active' check (status in ('active', 'paused')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.profiles is 'Spielerprofil, 1:1 zu auth.users';

create table public.seasons (
  id uuid primary key default gen_random_uuid(),
  -- erster Tag des Liga-Monats
  month date not null unique check (extract(day from month) = 1),
  status text not null default 'active' check (status in ('active', 'completed')),
  planning_from timestamptz not null,
  roster_freeze_at timestamptz not null,
  result_lock_at timestamptz not null,
  created_at timestamptz not null default now(),
  check (planning_from < roster_freeze_at and roster_freeze_at < result_lock_at)
);

comment on table public.seasons is 'Ein Liga-Monat mit seinen Fristen';

-- Es gibt höchstens einen laufenden Monat
create unique index seasons_one_active on public.seasons ((true)) where status = 'active';

create table public.leagues (
  id uuid primary key default gen_random_uuid(),
  season_id uuid not null references public.seasons (id) on delete cascade,
  tier integer not null check (tier >= 1),
  name text not null,
  unique (season_id, tier),
  unique (id, season_id)
);

create table public.league_members (
  season_id uuid not null,
  league_id uuid not null,
  profile_id uuid not null references public.profiles (id) on delete cascade,
  -- Endplatzierung, wird beim Monatswechsel gesetzt
  final_rank integer check (final_rank >= 1),
  primary key (league_id, profile_id),
  -- pro Monat spielt jeder in höchstens einer Liga
  unique (season_id, profile_id),
  foreign key (league_id, season_id) references public.leagues (id, season_id) on delete cascade
);

create table public.matches (
  id uuid primary key default gen_random_uuid(),
  season_id uuid not null,
  league_id uuid not null,
  player1_id uuid not null,
  player2_id uuid not null,
  score1 smallint,
  score2 smallint,
  -- open: noch nicht gespielt · entered: eingetragen · disputed: angefochten · locked: gesperrt
  status text not null default 'open' check (status in ('open', 'entered', 'disputed', 'locked')),
  entered_by uuid references public.profiles (id),
  entered_at timestamptz,
  correction_until timestamptz,
  disputed_by uuid references public.profiles (id),
  disputed_at timestamptz,
  updated_at timestamptz not null default now(),
  foreign key (league_id, season_id) references public.leagues (id, season_id) on delete cascade,
  foreign key (league_id, player1_id) references public.league_members (league_id, profile_id) on delete cascade,
  foreign key (league_id, player2_id) references public.league_members (league_id, profile_id) on delete cascade,
  check (player1_id <> player2_id),
  -- Best-of-5: 3:0, 3:1 oder 3:2
  check (
    (score1 is null and score2 is null)
    or (greatest(score1, score2) = 3 and least(score1, score2) between 0 and 2)
  ),
  check (status <> 'open' or score1 is null),
  check (status not in ('entered', 'disputed') or score1 is not null)
);

-- Jede Paarung nur einmal pro Liga
create unique index matches_pair
  on public.matches (league_id, least(player1_id, player2_id), greatest(player1_id, player2_id));
create index matches_season on public.matches (season_id);
create index matches_player1 on public.matches (player1_id);
create index matches_player2 on public.matches (player2_id);
create index league_members_profile on public.league_members (profile_id);

create table public.match_events (
  id bigint generated always as identity primary key,
  match_id uuid not null references public.matches (id) on delete cascade,
  -- wer die Änderung gemacht hat; leer = System (z. B. Monatswechsel)
  actor_id uuid,
  action text not null check (
    action in ('entered', 'corrected', 'disputed', 'resolved', 'reset', 'locked')
  ),
  score1 smallint,
  score2 smallint,
  created_at timestamptz not null default now()
);

create index match_events_match on public.match_events (match_id);

comment on table public.match_events is 'Verlauf jeder Änderung an einem Resultat, nur von der Datenbank geschrieben';

-- ============================================================================
-- Fristen
-- ============================================================================

-- Fristen eines Liga-Monats, gleich wie src/rules/deadlines.js
create function public.season_deadlines (p_month date)
returns table (
  planning_from timestamptz,
  roster_freeze_at timestamptz,
  result_lock_at timestamptz,
  rollover_at timestamptz
)
language sql
stable
set search_path = ''
as $$
  select
    (m + interval '19 days') at time zone 'Europe/Zurich',
    (m + interval '1 month' - interval '2 days' + interval '20 hours') at time zone 'Europe/Zurich',
    (m + interval '1 month' - interval '1 day' + interval '22 hours') at time zone 'Europe/Zurich',
    (m + interval '1 month') at time zone 'Europe/Zurich'
  from (select date_trunc('month', p_month)::timestamp as m) as t
$$;

-- Fehlende Fristen beim Anlegen eines Monats automatisch setzen
create function public.seasons_fill_deadlines ()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  d record;
begin
  select * into d from public.season_deadlines(new.month);
  new.planning_from := coalesce(new.planning_from, d.planning_from);
  new.roster_freeze_at := coalesce(new.roster_freeze_at, d.roster_freeze_at);
  new.result_lock_at := coalesce(new.result_lock_at, d.result_lock_at);
  return new;
end;
$$;

create trigger seasons_fill_deadlines
  before insert on public.seasons
  for each row execute function public.seasons_fill_deadlines();

-- ============================================================================
-- Rechte-Hilfsfunktionen
-- ============================================================================

create function public.is_admin ()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles where id = (select auth.uid()) and role = 'admin'
  )
$$;

-- ============================================================================
-- Profile: Schutz vor unerlaubten Änderungen
-- ============================================================================

-- Gilt nur für eingeloggte Nutzer; der Monatswechsel-Job und Admins sind ausgenommen.
create function public.profiles_guard ()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user = 'authenticated' and not public.is_admin() then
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

create trigger profiles_guard
  before update on public.profiles
  for each row execute function public.profiles_guard();

-- ============================================================================
-- Resultate
-- ============================================================================

-- Jede Änderung an einem Resultat wird protokolliert.
create function public.matches_log_event ()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_action text;
begin
  if new.status = 'locked' and old.status <> 'locked' then
    v_action := 'locked';
  elsif new.status = 'disputed' and old.status <> 'disputed' then
    v_action := 'disputed';
  elsif new.score1 is null and old.score1 is not null then
    v_action := 'reset';
  elsif old.status = 'open' and new.score1 is not null then
    v_action := 'entered';
  elsif old.status = 'disputed' and new.status = 'entered' then
    v_action := 'resolved';
  elsif new.score1 is distinct from old.score1 or new.score2 is distinct from old.score2 then
    v_action := 'corrected';
  else
    return new;
  end if;

  insert into public.match_events (match_id, actor_id, action, score1, score2)
  values (new.id, (select auth.uid()), v_action, new.score1, new.score2);
  return new;
end;
$$;

create trigger matches_log_event
  after update on public.matches
  for each row execute function public.matches_log_event();

create function public.matches_touch ()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger matches_touch
  before update on public.matches
  for each row execute function public.matches_touch();

-- Resultat eintragen oder korrigieren.
-- Spieler: nur eigene Partien, bis zur Resultatsperre; eingetragene Resultate
-- können beide Spieler bis zum Ende der Korrekturfrist (24 h, höchstens bis
-- zur Resultatsperre) ändern. Admins: jederzeit im laufenden Monat, auch um
-- eine Anfechtung zu entscheiden.
create function public.submit_result (p_match_id uuid, p_score1 integer, p_score2 integer)
returns public.matches
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_match public.matches;
  v_season public.seasons;
  v_admin boolean := public.is_admin();
begin
  if v_uid is null then
    raise exception 'Nicht angemeldet';
  end if;

  if p_score1 is null or p_score2 is null
     or greatest(p_score1, p_score2) <> 3 or least(p_score1, p_score2) not between 0 and 2 then
    raise exception 'Ungültiges Resultat: erlaubt sind 3:0, 3:1 oder 3:2';
  end if;

  select * into v_match from public.matches where id = p_match_id for update;
  if not found then
    raise exception 'Partie nicht gefunden';
  end if;

  select * into v_season from public.seasons where id = v_match.season_id;
  if v_season.status <> 'active' then
    raise exception 'Dieser Monat ist abgeschlossen';
  end if;

  if v_admin then
    update public.matches
    set score1 = p_score1,
        score2 = p_score2,
        status = 'entered',
        entered_by = coalesce(entered_by, v_uid),
        entered_at = coalesce(entered_at, now()),
        correction_until = coalesce(correction_until, least(now() + interval '24 hours', v_season.result_lock_at))
    where id = p_match_id
    returning * into v_match;
    return v_match;
  end if;

  if v_uid not in (v_match.player1_id, v_match.player2_id) then
    raise exception 'Nur die beiden Spieler dieser Partie können das Resultat eintragen';
  end if;

  if now() >= v_season.result_lock_at then
    raise exception 'Die Resultatsperre ist erreicht';
  end if;

  if v_match.status = 'open' then
    update public.matches
    set score1 = p_score1,
        score2 = p_score2,
        status = 'entered',
        entered_by = v_uid,
        entered_at = now(),
        correction_until = least(now() + interval '24 hours', v_season.result_lock_at)
    where id = p_match_id
    returning * into v_match;
  elsif v_match.status = 'entered' then
    if now() >= v_match.correction_until then
      raise exception 'Die Korrekturfrist für dieses Resultat ist abgelaufen';
    end if;
    update public.matches
    set score1 = p_score1,
        score2 = p_score2,
        entered_by = v_uid
    where id = p_match_id
    returning * into v_match;
  elsif v_match.status = 'disputed' then
    raise exception 'Das Resultat ist angefochten, ein Admin entscheidet';
  else
    raise exception 'Diese Partie ist gesperrt';
  end if;

  return v_match;
end;
$$;

-- Resultat anfechten: nur der Gegner dessen, der zuletzt eingetragen hat,
-- innerhalb der Korrekturfrist. Bis ein Admin entscheidet, gilt das
-- eingetragene Resultat und ist markiert.
create function public.dispute_result (p_match_id uuid)
returns public.matches
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_match public.matches;
begin
  if v_uid is null then
    raise exception 'Nicht angemeldet';
  end if;

  select * into v_match from public.matches where id = p_match_id for update;
  if not found then
    raise exception 'Partie nicht gefunden';
  end if;

  if v_uid not in (v_match.player1_id, v_match.player2_id) then
    raise exception 'Nur die beiden Spieler dieser Partie können anfechten';
  end if;
  if v_match.status <> 'entered' then
    raise exception 'Nur ein eingetragenes Resultat kann angefochten werden';
  end if;
  if v_match.entered_by = v_uid then
    raise exception 'Das eigene Resultat kann nicht angefochten werden, nur korrigiert';
  end if;
  if now() >= v_match.correction_until then
    raise exception 'Die Frist zum Anfechten ist abgelaufen';
  end if;

  update public.matches
  set status = 'disputed', disputed_by = v_uid, disputed_at = now()
  where id = p_match_id
  returning * into v_match;
  return v_match;
end;
$$;

-- Resultat zurücksetzen (nur Admins)
create function public.reset_result (p_match_id uuid)
returns public.matches
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_match public.matches;
begin
  if not public.is_admin() then
    raise exception 'Nur Admins können Resultate zurücksetzen';
  end if;
  update public.matches
  set score1 = null, score2 = null, status = 'open',
      entered_by = null, entered_at = null, correction_until = null,
      disputed_by = null, disputed_at = null
  where id = p_match_id
  returning * into v_match;
  if not found then
    raise exception 'Partie nicht gefunden';
  end if;
  return v_match;
end;
$$;

-- ============================================================================
-- Zugriffsrechte
-- ============================================================================
-- Gäste (anon) sehen nichts. Eingeloggte Mitglieder sehen alles, auch
-- Telefonnummern (für WhatsApp). Schreiben dürfen sie nur ihr eigenes Profil;
-- Resultate nur über die Funktionen oben. Ligen und Monate verwalten Admins
-- und der Monatswechsel-Job.

alter table public.profiles enable row level security;
alter table public.seasons enable row level security;
alter table public.leagues enable row level security;
alter table public.league_members enable row level security;
alter table public.matches enable row level security;
alter table public.match_events enable row level security;

create policy "Mitglieder sehen alle Profile" on public.profiles
  for select to authenticated using (true);
create policy "Eigenes Profil anlegen" on public.profiles
  for insert to authenticated
  with check (id = (select auth.uid()) and role = 'player');
create policy "Eigenes Profil ändern, Admins alle" on public.profiles
  for update to authenticated
  using (id = (select auth.uid()) or (select public.is_admin()))
  with check (id = (select auth.uid()) or (select public.is_admin()));
create policy "Admins löschen Profile" on public.profiles
  for delete to authenticated using ((select public.is_admin()));

create policy "Mitglieder sehen Monate" on public.seasons
  for select to authenticated using (true);
create policy "Admins verwalten Monate" on public.seasons
  for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "Mitglieder sehen Ligen" on public.leagues
  for select to authenticated using (true);
create policy "Admins verwalten Ligen" on public.leagues
  for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "Mitglieder sehen Ligamitglieder" on public.league_members
  for select to authenticated using (true);
create policy "Admins verwalten Ligamitglieder" on public.league_members
  for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "Mitglieder sehen Partien" on public.matches
  for select to authenticated using (true);
create policy "Admins verwalten Partien" on public.matches
  for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "Mitglieder sehen den Verlauf" on public.match_events
  for select to authenticated using (true);

-- Funktionen nur für eingeloggte Nutzer
revoke execute on function public.submit_result (uuid, integer, integer) from public, anon;
revoke execute on function public.dispute_result (uuid) from public, anon;
revoke execute on function public.reset_result (uuid) from public, anon;
revoke execute on function public.is_admin () from public, anon;
revoke execute on function public.season_deadlines (date) from public, anon;
grant execute on function public.submit_result (uuid, integer, integer) to authenticated;
grant execute on function public.dispute_result (uuid) to authenticated;
grant execute on function public.reset_result (uuid) to authenticated;
grant execute on function public.is_admin () to authenticated;
grant execute on function public.season_deadlines (date) to authenticated;

-- Interne Trigger-Funktionen sind nicht direkt aufrufbar
revoke execute on function public.seasons_fill_deadlines () from public, anon, authenticated;
revoke execute on function public.profiles_guard () from public, anon, authenticated;
revoke execute on function public.matches_log_event () from public, anon, authenticated;
revoke execute on function public.matches_touch () from public, anon, authenticated;
