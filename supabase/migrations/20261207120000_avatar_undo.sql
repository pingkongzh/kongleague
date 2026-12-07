-- Profilbild (Pflicht) und Rückgängigmachen des letzten Monatswechsels

-- ============================================================================
-- Profilbild
-- ============================================================================
-- Bilder liegen im Storage-Bucket „avatars“, je Mitglied im Ordner <profil-id>/.
-- Die App verkleinert sie vor dem Hochladen auf 256 × 256 Pixel (JPEG).
-- Die Dateinamen sind zufällig; wer die Adresse nicht kennt, findet das Bild nicht.

alter table public.profiles add column avatar_path text;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 512000, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "Eigenes Profilbild hochladen" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "Eigenes Profilbild ersetzen" on storage.objects
  for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "Eigenes Profilbild löschen, Admins alle" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'avatars'
    and ((storage.foldername(name))[1] = (select auth.uid())::text or (select private.is_admin()))
  );

-- Mitglieder dürfen avatar_path nur auf ein Bild im eigenen Ordner setzen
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

-- ============================================================================
-- Monatswechsel rückgängig machen
-- ============================================================================
-- Jeder Wechsel hält fest, was er verändert hat, damit ein Admin den letzten
-- Wechsel rückgängig machen kann. Der dabei entstandene Monat wird gelöscht,
-- mit allem, was dort schon eingetragen wurde.

create table private.rollover_log (
  new_season_id uuid primary key references public.seasons (id) on delete cascade,
  from_season_id uuid references public.seasons (id) on delete set null,
  auto_paused uuid[] not null default '{}',
  match_status jsonb not null default '[]',
  created_at timestamptz not null default now()
);
alter table private.rollover_log enable row level security;
revoke all on table private.rollover_log from public, anon, authenticated;
grant all on table private.rollover_log to service_role;

create or replace function public.apply_month_rollover (p_plan jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_from uuid := nullif(p_plan ->> 'from_season_id', '')::uuid;
  v_active public.seasons;
  v_version text;
  v_new public.seasons;
  v_league_id uuid;
  v_ids uuid[];
  v_tier integer := 0;
  v_players integer := 0;
  v_match_status jsonb := '[]';
  v_auto_paused uuid[];
  i integer;
  j integer;
begin
  select * into v_active from public.seasons where status = 'active' for update;

  if v_from is null then
    if found then
      return jsonb_build_object('status', 'skipped', 'reason', 'Es läuft bereits ein Monat');
    end if;
  else
    if not found or v_active.id <> v_from then
      return jsonb_build_object('status', 'skipped', 'reason', 'Dieser Monat ist bereits abgeschlossen');
    end if;

    select coalesce(max(updated_at)::text, '') into v_version
    from public.matches where season_id = v_from;
    if v_version <> coalesce(p_plan ->> 'expected_version', '') then
      raise exception 'Resultate haben sich während des Monatswechsels geändert, bitte nochmal versuchen';
    end if;

    -- Für ein späteres Rückgängigmachen: Status der Partien vor dem Sperren
    select coalesce(jsonb_agg(jsonb_build_object('id', id, 'status', status)), '[]')
    into v_match_status
    from public.matches where season_id = v_from and status <> 'locked';

    update public.league_members m
    set final_rank = r.rank
    from jsonb_to_recordset(coalesce(p_plan -> 'final_ranks', '[]')) as r (profile_id uuid, league_id uuid, rank integer)
    where m.league_id = r.league_id and m.profile_id = r.profile_id and m.season_id = v_from;

    update public.matches set status = 'locked' where season_id = v_from and status <> 'locked';
    update public.seasons set status = 'completed' where id = v_from;
  end if;

  -- Nur wer bisher aktiv war, wird automatisch pausiert (und beim Rückgängigmachen wieder aktiv)
  select coalesce(array_agg(id), '{}') into v_auto_paused
  from public.profiles
  where status = 'active'
    and id in (select (jsonb_array_elements_text(coalesce(p_plan -> 'auto_paused', '[]')))::uuid);
  update public.profiles set status = 'paused' where id = any (v_auto_paused);

  insert into public.seasons (month) values ((p_plan ->> 'next_month')::date) returning * into v_new;

  for v_ids in
    select array(select jsonb_array_elements_text(l)::uuid)
    from jsonb_array_elements(coalesce(p_plan -> 'leagues', '[]')) with ordinality as t (l, n)
    order by n
  loop
    continue when coalesce(array_length(v_ids, 1), 0) = 0;
    v_tier := v_tier + 1;
    insert into public.leagues (season_id, tier, name)
    values (v_new.id, v_tier, 'Liga ' || v_tier)
    returning id into v_league_id;

    insert into public.league_members (season_id, league_id, profile_id)
    select v_new.id, v_league_id, unnest(v_ids);
    v_players := v_players + array_length(v_ids, 1);

    for i in 1 .. array_length(v_ids, 1) loop
      for j in i + 1 .. array_length(v_ids, 1) loop
        insert into public.matches (season_id, league_id, player1_id, player2_id)
        values (v_new.id, v_league_id, v_ids[i], v_ids[j]);
      end loop;
    end loop;
  end loop;

  insert into private.rollover_log (new_season_id, from_season_id, auto_paused, match_status)
  values (v_new.id, v_from, v_auto_paused, v_match_status);

  return jsonb_build_object(
    'status', 'done',
    'season_id', v_new.id,
    'month', v_new.month,
    'leagues', v_tier,
    'players', v_players
  );
end;
$$;

-- Letzten Monatswechsel rückgängig machen (nur Admins).
-- Löscht den laufenden Monat mit allen Resultaten darin, öffnet den vorherigen
-- Monat wieder und hebt die automatischen Pausen dieses Wechsels auf.
create function public.undo_last_rollover ()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_active public.seasons;
  v_log private.rollover_log;
  v_reopened public.seasons;
begin
  if not private.is_admin() then
    raise exception 'Nur Admins können einen Monatswechsel rückgängig machen';
  end if;

  select * into v_active from public.seasons where status = 'active' for update;
  if not found then
    raise exception 'Es läuft kein Monat, den man rückgängig machen könnte';
  end if;

  select * into v_log from private.rollover_log where new_season_id = v_active.id;
  if not found then
    raise exception 'Für diesen Monat gibt es keinen Wechsel, der sich rückgängig machen lässt';
  end if;

  -- Automatische Pausen aufheben (nur wer noch pausiert ist)
  update public.profiles set status = 'active'
  where id = any (v_log.auto_paused) and status = 'paused';

  -- Laufenden Monat löschen (Ligen, Mitglieder, Partien und Verlauf werden mitgelöscht)
  delete from public.seasons where id = v_active.id;

  if v_log.from_season_id is not null then
    update public.seasons set status = 'active' where id = v_log.from_season_id
    returning * into v_reopened;

    update public.matches m
    set status = s.status
    from jsonb_to_recordset(v_log.match_status) as s (id uuid, status text)
    where m.id = s.id;

    update public.league_members set final_rank = null where season_id = v_log.from_season_id;

    delete from public.match_events e
    using public.matches m
    where e.match_id = m.id and m.season_id = v_log.from_season_id and e.action = 'locked';
  end if;

  return jsonb_build_object(
    'status', 'undone',
    'deleted_month', v_active.month,
    'reopened_month', v_reopened.month
  );
end;
$$;

revoke execute on function public.undo_last_rollover () from public, anon;
grant execute on function public.undo_last_rollover () to authenticated, service_role;
