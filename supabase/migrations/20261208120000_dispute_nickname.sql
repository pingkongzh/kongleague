-- #1 Anfechten neu und #2 eindeutige Nicknames (Fabios Frontend-Feedback)
--
-- Anfechten:
-- - In den ersten 24 Stunden nach dem Eintrag kann nur korrigiert werden.
-- - Danach kann der Spieler, der das Resultat nicht zuletzt eingetragen hat,
--   bis zur Resultatsperre anfechten. Endet die Korrekturfrist erst mit der
--   Resultatsperre (Eintrag in den letzten 24 h), ist Anfechten sofort möglich.
-- - Entscheidet ein Admin, ist die Partie abgeschlossen (Status „decided“):
--   keine Korrektur und keine Anfechtung mehr.
-- - Beim Monatswechsel bleiben angefochtene Partien offen. Der Admin kann sie
--   danach noch entscheiden (nur entscheiden, nicht zurücksetzen); das ändert
--   die Tabelle des alten Monats, nicht die Einteilung.

alter table public.matches drop constraint matches_status_check;
alter table public.matches
  add constraint matches_status_check check (status in ('open', 'entered', 'disputed', 'decided', 'locked'));
alter table public.matches drop constraint matches_check3;
alter table public.matches
  add constraint matches_check3 check (status not in ('entered', 'disputed', 'decided') or score1 is not null);

alter table public.match_events drop constraint match_events_action_check;
alter table public.match_events
  add constraint match_events_action_check check (
    action in ('entered', 'corrected', 'disputed', 'resolved', 'decided', 'reset', 'locked')
  );

create or replace function public.matches_log_event ()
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
  elsif new.status = 'decided' and old.status = 'disputed' then
    v_action := 'resolved';
  elsif new.status = 'decided' and old.status <> 'decided' then
    v_action := 'decided';
  elsif old.status = 'open' and new.score1 is not null then
    v_action := 'entered';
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

create or replace function public.submit_result (p_match_id uuid, p_score1 integer, p_score2 integer)
returns public.matches
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_match public.matches;
  v_season public.seasons;
  v_admin boolean := private.is_admin();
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

  -- Admin: im laufenden Monat jede Partie; im abgeschlossenen nur noch offene
  -- Anfechtungen entscheiden. Was ein Admin setzt, ist abgeschlossen.
  if v_admin then
    if v_season.status <> 'active' and v_match.status <> 'disputed' then
      raise exception 'Dieser Monat ist abgeschlossen';
    end if;
    update public.matches
    set score1 = p_score1,
        score2 = p_score2,
        status = 'decided',
        entered_by = coalesce(entered_by, v_uid),
        entered_at = coalesce(entered_at, now()),
        correction_until = coalesce(correction_until, least(now() + interval '24 hours', v_season.result_lock_at))
    where id = p_match_id
    returning * into v_match;
    return v_match;
  end if;

  if v_season.status <> 'active' then
    raise exception 'Dieser Monat ist abgeschlossen';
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
    set score1 = p_score1, score2 = p_score2, entered_by = v_uid
    where id = p_match_id
    returning * into v_match;
  elsif v_match.status = 'disputed' then
    raise exception 'Das Resultat ist angefochten, ein Admin entscheidet';
  elsif v_match.status = 'decided' then
    raise exception 'Ein Admin hat diese Partie entschieden, sie lässt sich nicht mehr ändern';
  else
    raise exception 'Diese Partie ist gesperrt';
  end if;

  return v_match;
end;
$$;

create or replace function public.dispute_result (p_match_id uuid)
returns public.matches
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_match public.matches;
  v_season public.seasons;
begin
  if v_uid is null then
    raise exception 'Nicht angemeldet';
  end if;

  select * into v_match from public.matches where id = p_match_id for update;
  if not found then
    raise exception 'Partie nicht gefunden';
  end if;
  select * into v_season from public.seasons where id = v_match.season_id;

  if v_uid not in (v_match.player1_id, v_match.player2_id) then
    raise exception 'Nur die beiden Spieler dieser Partie können anfechten';
  end if;
  if v_match.status = 'decided' then
    raise exception 'Ein Admin hat diese Partie entschieden, sie lässt sich nicht mehr anfechten';
  end if;
  if v_match.status <> 'entered' then
    raise exception 'Nur ein eingetragenes Resultat kann angefochten werden';
  end if;
  if v_match.entered_by = v_uid then
    raise exception 'Das eigene Resultat kann nicht angefochten werden, nur korrigiert';
  end if;
  if v_season.status <> 'active' or now() >= v_season.result_lock_at then
    raise exception 'Die Frist zum Anfechten ist abgelaufen (Resultatsperre)';
  end if;
  -- Erst korrigieren, dann anfechten; ausser die Korrekturfrist reicht bis zur Resultatsperre
  if now() < v_match.correction_until and v_match.correction_until < v_season.result_lock_at then
    raise exception 'Anfechten ist erst nach der Korrekturfrist möglich, bis dahin kannst du korrigieren';
  end if;

  update public.matches
  set status = 'disputed', disputed_by = v_uid, disputed_at = now()
  where id = p_match_id
  returning * into v_match;
  return v_match;
end;
$$;

-- Zurücksetzen nur im laufenden Monat
create or replace function public.reset_result (p_match_id uuid)
returns public.matches
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_match public.matches;
begin
  if not private.is_admin() then
    raise exception 'Nur Admins können Resultate zurücksetzen';
  end if;
  if exists (
    select 1 from public.matches m join public.seasons s on s.id = m.season_id
    where m.id = p_match_id and s.status <> 'active'
  ) then
    raise exception 'In einem abgeschlossenen Monat kann man nur noch entscheiden, nicht zurücksetzen';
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

-- Monatswechsel: angefochtene Partien bleiben offen, alle anderen werden gesperrt
do $$
declare
  v_def text;
begin
  v_def := pg_get_functiondef('public.apply_month_rollover(jsonb)'::regprocedure);
  v_def := replace(v_def,
    'update public.matches set status = ''locked'' where season_id = v_from and status <> ''locked'';',
    'update public.matches set status = ''locked'' where season_id = v_from and status not in (''locked'', ''disputed'');');
  if v_def not like '%status not in (''locked'', ''disputed'')%' then
    raise exception 'apply_month_rollover: Stelle zum Sperren nicht gefunden';
  end if;
  execute v_def;
end
$$;

-- ============================================================================
-- #2 Eindeutige Nicknames, ohne Unterschied von Gross- und Kleinschreibung
-- ============================================================================
create unique index profiles_nickname_unique on public.profiles (lower(btrim(display_name)));
