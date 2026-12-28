-- Resultate bestätigen und Forfait geben (ab Februar 2027)
--
-- Bestätigen: Ein eingetragenes Resultat zählt sofort. Das Gegenüber bestätigt es
-- (confirm_result) oder trägt ein, was stimmt (submit_result). Dann antwortet die
-- Person, die zuerst eingetragen hat. Ist auch sie nicht einverstanden, entscheidet
-- ein Admin (dispute_result). Ohne Antwort gilt das Resultat nach 24 Stunden.
-- Eintragen und Ändern geht bis zur Resultatsperre (letzter Tag 22:00), antworten bis
-- zum Monatswechsel (00:00).
--
-- Forfait: Wer ein offenes Spiel nicht spielen kann, gibt selbst Forfait (give_forfeit).
-- Das Gegenüber gewinnt 3:0. Für die Person, die Forfait gibt, zählt es nicht als
-- gespielt (src/rules/ranking.js). Zurücknehmen geht 24 Stunden lang, höchstens bis zur
-- Resultatsperre. Ein Admin kann ein Forfait für andere eintragen.
--
-- Admins sind bei ihren eigenen Partien normale Spieler (#19): Ihr Resultat braucht
-- eine Bestätigung, und bei Uneinigkeit entscheidet ein anderer Admin.

alter table public.matches
  add column confirmed_at timestamptz,
  add column previous_score1 smallint,
  add column previous_score2 smallint,
  add column forfeit_by uuid references public.profiles (id),
  add constraint matches_previous_check check ((previous_score1 is null) = (previous_score2 is null)),
  add constraint matches_forfeit_check check (
    forfeit_by is null
    or (forfeit_by = player1_id and coalesce(score1, -1) = 0 and coalesce(score2, -1) = 3)
    or (forfeit_by = player2_id and coalesce(score1, -1) = 3 and coalesce(score2, -1) = 0)
  );
create index matches_forfeit_by on public.matches (forfeit_by);

comment on column public.matches.correction_until is
  'Bis dann kann das Gegenüber antworten (bzw. ein Forfait zurückgenommen werden), danach gilt das Resultat';
comment on column public.matches.confirmed_at is 'Vom Gegenüber bestätigt; leer = noch nicht oder ohne Antwort gültig geworden';
comment on column public.matches.previous_score1 is 'Resultat, mit dem das Gegenüber nicht einverstanden war';
comment on column public.matches.forfeit_by is 'Wer Forfait gegeben hat; zählt für diese Person nicht als gespielt';

-- ============================================================================
-- Verlauf
-- ============================================================================
alter table public.match_events drop constraint match_events_action_check;
alter table public.match_events
  add constraint match_events_action_check check (
    action in ('entered', 'corrected', 'confirmed', 'disputed', 'resolved', 'decided', 'forfeit', 'reset', 'locked')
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
  elsif new.forfeit_by is not null and new.forfeit_by is distinct from old.forfeit_by then
    v_action := 'forfeit';
  elsif new.status = 'decided' and old.status = 'disputed' then
    v_action := 'resolved';
  elsif new.status = 'decided' and old.status <> 'decided' then
    v_action := 'decided';
  elsif old.status = 'open' and new.score1 is not null then
    v_action := 'entered';
  elsif new.score1 is distinct from old.score1 or new.score2 is distinct from old.score2 then
    v_action := 'corrected';
  elsif new.confirmed_at is not null and old.confirmed_at is null then
    v_action := 'confirmed';
  else
    return new;
  end if;

  insert into public.match_events (match_id, actor_id, action, score1, score2)
  values (new.id, (select auth.uid()), v_action, new.score1, new.score2);
  return new;
end;
$$;

-- ============================================================================
-- Hilfsfunktionen
-- ============================================================================

-- Antwortfrist: 24 Stunden, höchstens bis zum Monatswechsel
create function private.answer_deadline (p_season public.seasons)
returns timestamptz
language sql
stable
set search_path = ''
as $$
  select least(now() + interval '24 hours', d.rollover_at)
  from public.season_deadlines(p_season.month) d
$$;
revoke execute on function private.answer_deadline (public.seasons) from public, anon, authenticated;

-- ============================================================================
-- Resultat eintragen, ändern oder als Gegenüber ein anderes eintragen
-- ============================================================================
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
  v_player boolean;
begin
  if v_uid is null then
    raise exception 'Nicht angemeldet';
  end if;
  if private.is_excluded() then
    raise exception 'Du bist von der Liga ausgeschlossen';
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
  v_player := v_uid in (v_match.player1_id, v_match.player2_id);

  -- Admin bei fremden Partien: im laufenden Monat jede, im abgeschlossenen nur noch
  -- angefochtene. Was ein Admin setzt, ist abgeschlossen.
  if private.is_admin() and not v_player then
    if v_season.status <> 'active' and v_match.status <> 'disputed' then
      raise exception 'Dieser Monat ist abgeschlossen';
    end if;
    update public.matches
    set score1 = p_score1,
        score2 = p_score2,
        status = 'decided',
        forfeit_by = null,
        previous_score1 = null,
        previous_score2 = null,
        entered_by = coalesce(entered_by, v_uid),
        entered_at = coalesce(entered_at, now()),
        correction_until = coalesce(correction_until, private.answer_deadline(v_season))
    where id = p_match_id
    returning * into v_match;
    return v_match;
  end if;

  if not v_player then
    raise exception 'Nur die beiden Spieler dieser Partie können das Resultat eintragen';
  end if;
  if v_match.status = 'disputed' then
    raise exception 'Ihr seid euch nicht einig, ein Admin entscheidet';
  end if;
  if v_match.status = 'decided' then
    raise exception 'Ein Admin hat diese Partie entschieden, sie lässt sich nicht mehr ändern';
  end if;
  if v_season.status <> 'active' then
    raise exception 'Dieser Monat ist abgeschlossen';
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
        correction_until = private.answer_deadline(v_season)
    where id = p_match_id
    returning * into v_match;
    return v_match;
  end if;

  if v_match.status <> 'entered' then
    raise exception 'Diese Partie ist gesperrt';
  end if;
  if v_match.forfeit_by is not null then
    raise exception 'Diese Partie ist ein Forfait';
  end if;
  if v_match.confirmed_at is not null or now() >= v_match.correction_until then
    raise exception 'Dieses Resultat gilt, nur noch ein Admin kann es ändern';
  end if;

  if p_score1 = v_match.score1 and p_score2 = v_match.score2 then
    -- Das Gegenüber trägt dasselbe ein: Das ist eine Bestätigung
    if v_match.entered_by <> v_uid then
      update public.matches set confirmed_at = now() where id = p_match_id returning * into v_match;
    end if;
    return v_match;
  end if;

  if v_match.entered_by = v_uid then
    -- Eigenen Eintrag ändern. Wer dabei zum Resultat des Gegenübers zurückkehrt, ist einverstanden.
    update public.matches
    set score1 = p_score1,
        score2 = p_score2,
        entered_at = now(),
        correction_until = private.answer_deadline(v_season),
        confirmed_at = case
          when p_score1 = v_match.previous_score1 and p_score2 = v_match.previous_score2 then now()
        end
    where id = p_match_id
    returning * into v_match;
    return v_match;
  end if;

  if v_match.previous_score1 is not null then
    raise exception 'Ihr seid euch nicht einig. Tippe auf «Stimmt nicht», dann entscheidet ein Admin';
  end if;
  update public.matches
  set previous_score1 = score1,
      previous_score2 = score2,
      score1 = p_score1,
      score2 = p_score2,
      entered_by = v_uid,
      entered_at = now(),
      correction_until = private.answer_deadline(v_season)
  where id = p_match_id
  returning * into v_match;
  return v_match;
end;
$$;

-- ============================================================================
-- Resultat bestätigen („Stimmt“)
-- ============================================================================
-- Das gesehene Resultat kommt mit, damit niemand eines bestätigt, das inzwischen geändert wurde.
create function public.confirm_result (p_match_id uuid, p_score1 integer, p_score2 integer)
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
  if private.is_excluded() then
    raise exception 'Du bist von der Liga ausgeschlossen';
  end if;

  select * into v_match from public.matches where id = p_match_id for update;
  if not found then
    raise exception 'Partie nicht gefunden';
  end if;
  if v_uid not in (v_match.player1_id, v_match.player2_id) then
    raise exception 'Nur die beiden Spieler dieser Partie können das Resultat bestätigen';
  end if;
  if v_match.status <> 'entered' then
    raise exception 'Hier gibt es nichts zu bestätigen';
  end if;
  if v_match.entered_by = v_uid then
    raise exception 'Das eigene Resultat bestätigt dein Gegenüber';
  end if;
  if p_score1 is distinct from v_match.score1::integer or p_score2 is distinct from v_match.score2::integer then
    raise exception 'Das Resultat wurde inzwischen geändert, schau es dir nochmals an';
  end if;
  -- Schon bestätigt oder Frist vorbei: Das Resultat gilt ohnehin
  if v_match.confirmed_at is not null or now() >= v_match.correction_until then
    return v_match;
  end if;

  update public.matches set confirmed_at = now() where id = p_match_id returning * into v_match;
  return v_match;
end;
$$;

-- ============================================================================
-- Uneinig: ein Admin entscheidet
-- ============================================================================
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
  if private.is_excluded() then
    raise exception 'Du bist von der Liga ausgeschlossen';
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
  if v_match.status <> 'entered' or v_match.forfeit_by is not null then
    raise exception 'Nur ein eingetragenes Resultat kann angefochten werden';
  end if;
  if v_match.entered_by = v_uid then
    raise exception 'Das eigene Resultat kann nicht angefochten werden, nur geändert';
  end if;
  if v_season.status <> 'active' or v_match.confirmed_at is not null or now() >= v_match.correction_until then
    raise exception 'Dieses Resultat gilt, nur noch ein Admin kann es ändern';
  end if;

  update public.matches
  set status = 'disputed', disputed_by = v_uid, disputed_at = now()
  where id = p_match_id
  returning * into v_match;
  return v_match;
end;
$$;

-- ============================================================================
-- Forfait
-- ============================================================================
-- Ohne p_player_id: selbst Forfait geben, nur bei einer eigenen offenen Partie.
-- Mit p_player_id: Ein Admin trägt es für diese Person ein, nur bei fremden Partien.
create function public.give_forfeit (p_match_id uuid, p_player_id uuid default null)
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
  if private.is_excluded() then
    raise exception 'Du bist von der Liga ausgeschlossen';
  end if;

  select * into v_match from public.matches where id = p_match_id for update;
  if not found then
    raise exception 'Partie nicht gefunden';
  end if;
  select * into v_season from public.seasons where id = v_match.season_id;

  if p_player_id is not null and p_player_id <> v_uid then
    if not private.is_admin() then
      raise exception 'Forfait geben kann man nur für sich selbst';
    end if;
    if v_uid in (v_match.player1_id, v_match.player2_id) then
      raise exception 'Bei deinen eigenen Spielen entscheidet ein anderer Admin';
    end if;
    if p_player_id not in (v_match.player1_id, v_match.player2_id) then
      raise exception 'Diese Person spielt in dieser Partie nicht mit';
    end if;
    if v_season.status <> 'active' and v_match.status <> 'disputed' then
      raise exception 'Dieser Monat ist abgeschlossen';
    end if;
    update public.matches
    set score1 = case when player1_id = p_player_id then 0 else 3 end,
        score2 = case when player2_id = p_player_id then 0 else 3 end,
        forfeit_by = p_player_id,
        status = 'decided',
        previous_score1 = null,
        previous_score2 = null,
        entered_by = coalesce(entered_by, v_uid),
        entered_at = coalesce(entered_at, now()),
        correction_until = coalesce(correction_until, now())
    where id = p_match_id
    returning * into v_match;
    return v_match;
  end if;

  if v_uid not in (v_match.player1_id, v_match.player2_id) then
    raise exception 'Forfait geben kann man nur für sich selbst';
  end if;
  if v_match.status <> 'open' then
    raise exception 'Für diese Partie gibt es schon ein Resultat';
  end if;
  if v_season.status <> 'active' or now() >= v_season.result_lock_at then
    raise exception 'Die Resultatsperre ist erreicht';
  end if;

  update public.matches
  set score1 = case when player1_id = v_uid then 0 else 3 end,
      score2 = case when player2_id = v_uid then 0 else 3 end,
      forfeit_by = v_uid,
      status = 'entered',
      entered_by = v_uid,
      entered_at = now(),
      correction_until = least(now() + interval '24 hours', v_season.result_lock_at)
  where id = p_match_id
  returning * into v_match;
  return v_match;
end;
$$;

-- Eigenes Forfait zurücknehmen: Die Partie ist wieder offen
create function public.revoke_forfeit (p_match_id uuid)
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
  if private.is_excluded() then
    raise exception 'Du bist von der Liga ausgeschlossen';
  end if;

  select * into v_match from public.matches where id = p_match_id for update;
  if not found then
    raise exception 'Partie nicht gefunden';
  end if;
  select * into v_season from public.seasons where id = v_match.season_id;

  if v_match.forfeit_by is distinct from v_uid or v_match.status <> 'entered' then
    raise exception 'Zurücknehmen kannst du nur ein Forfait, das du selbst gegeben hast';
  end if;
  if v_season.status <> 'active' or now() >= v_match.correction_until then
    raise exception 'Zurücknehmen geht nicht mehr, melde dich bei einem Admin';
  end if;

  update public.matches
  set score1 = null, score2 = null, status = 'open', forfeit_by = null,
      entered_by = null, entered_at = null, correction_until = null
  where id = p_match_id
  returning * into v_match;
  return v_match;
end;
$$;

-- ============================================================================
-- Zurücksetzen (Admins)
-- ============================================================================
create or replace function public.reset_result (p_match_id uuid)
returns public.matches
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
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
  if exists (
    select 1 from public.matches m where m.id = p_match_id and v_uid in (m.player1_id, m.player2_id)
  ) then
    raise exception 'Bei deinen eigenen Spielen entscheidet ein anderer Admin';
  end if;
  update public.matches
  set score1 = null, score2 = null, status = 'open',
      entered_by = null, entered_at = null, correction_until = null,
      disputed_by = null, disputed_at = null,
      confirmed_at = null, previous_score1 = null, previous_score2 = null, forfeit_by = null
  where id = p_match_id
  returning * into v_match;
  if not found then
    raise exception 'Partie nicht gefunden';
  end if;
  return v_match;
end;
$$;

revoke execute on function public.confirm_result (uuid, integer, integer) from public, anon;
revoke execute on function public.give_forfeit (uuid, uuid) from public, anon;
revoke execute on function public.revoke_forfeit (uuid) from public, anon;
grant execute on function public.confirm_result (uuid, integer, integer) to authenticated;
grant execute on function public.give_forfeit (uuid, uuid) to authenticated;
grant execute on function public.revoke_forfeit (uuid) to authenticated;
