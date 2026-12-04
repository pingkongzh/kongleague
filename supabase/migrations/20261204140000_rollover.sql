-- Monatswechsel (Phase 5)
--
-- Die Serverfunktion „rollover“ berechnet mit den Ligaregeln aus src/rules den
-- Plan für den Folgemonat. Diese Funktion schreibt ihn in einem einzigen
-- Schritt: Entweder wird alles gespeichert oder nichts. Läuft sie für einen
-- Monat ein zweites Mal, erkennt sie das und tut nichts.
--
-- p_plan:
--   from_season_id     laufender Monat (null = Startmonat)
--   expected_version   Stand der Resultate, auf dem der Plan beruht
--   next_month         erster Tag des neuen Monats, z. B. 2027-01-01
--   final_ranks        [{ profile_id, league_id, rank }]
--   auto_paused        [profile_id] – 0 Spiele, für den neuen Monat pausiert
--   leagues            [[profile_id, …], …] – oberste Liga zuerst, in Rangfolge

create function public.apply_month_rollover (p_plan jsonb)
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
  i integer;
  j integer;
begin
  -- Laufenden Monat sperren, damit zwei gleichzeitige Läufe nacheinander warten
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

    -- Endplatzierungen festhalten
    update public.league_members m
    set final_rank = r.rank
    from jsonb_to_recordset(coalesce(p_plan -> 'final_ranks', '[]')) as r (profile_id uuid, league_id uuid, rank integer)
    where m.league_id = r.league_id and m.profile_id = r.profile_id and m.season_id = v_from;

    -- Alle Partien sperren und den Monat abschliessen
    update public.matches set status = 'locked' where season_id = v_from and status <> 'locked';
    update public.seasons set status = 'completed' where id = v_from;
  end if;

  -- Wer im Monat kein Spiel hatte, pausiert im neuen Monat
  update public.profiles set status = 'paused'
  where id in (select (jsonb_array_elements_text(coalesce(p_plan -> 'auto_paused', '[]')))::uuid);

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

    -- Spielplan: jeder gegen jeden
    for i in 1 .. array_length(v_ids, 1) loop
      for j in i + 1 .. array_length(v_ids, 1) loop
        insert into public.matches (season_id, league_id, player1_id, player2_id)
        values (v_new.id, v_league_id, v_ids[i], v_ids[j]);
      end loop;
    end loop;
  end loop;

  return jsonb_build_object(
    'status', 'done',
    'season_id', v_new.id,
    'month', v_new.month,
    'leagues', v_tier,
    'players', v_players
  );
end;
$$;

revoke execute on function public.apply_month_rollover (jsonb) from public, anon, authenticated;
grant execute on function public.apply_month_rollover (jsonb) to service_role;

-- Stand der Resultate eines Monats, damit der Plan nicht auf veralteten Daten beruht
create function public.season_results_version (p_season_id uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(max(updated_at)::text, '') from public.matches where season_id = p_season_id
$$;

revoke execute on function public.season_results_version (uuid) from public, anon, authenticated;
grant execute on function public.season_results_version (uuid) to service_role;

-- ============================================================================
-- Stündlicher Auslöser
-- ============================================================================
-- Jede Stunde ruft die Datenbank die Serverfunktion „rollover“ auf. Die prüft
-- selbst, ob der Monat vorbei ist (1. des Monats, 00:00 Schweizer Zeit), und
-- tut sonst nichts. So ist der Wechsel unabhängig von Sommer- und Winterzeit,
-- und ein fehlgeschlagener Lauf wird eine Stunde später wiederholt.
--
-- Adresse und Geheimnis liegen im Vault (nicht im Repo), siehe supabase/README.md:
--   project_url       z. B. https://xyz.supabase.co
--   rollover_secret   gleicher Wert wie das Secret ROLLOVER_SECRET der Funktion

create extension if not exists pg_cron with schema pg_catalog;
create extension if not exists pg_net with schema extensions;

select cron.schedule(
  'month-rollover',
  '1 * * * *',
  $cron$
    select net.http_post(
      url := (select decrypted_secret from vault.decrypted_secrets where name = 'project_url')
        || '/functions/v1/rollover',
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'rollover_secret')
      ),
      body := '{"source": "cron"}'::jsonb,
      timeout_milliseconds := 30000
    )
    where exists (select 1 from vault.decrypted_secrets where name = 'rollover_secret')
  $cron$
);
