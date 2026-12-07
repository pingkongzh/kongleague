-- Rückgängigmachen nur einen Schritt: nur der zuletzt abgeschlossene Monat.
-- Vorher konnte man nach einem Rückgängigmachen weiter zurückgehen, bis zum
-- Löschen des Startmonats.

create or replace function public.undo_last_rollover ()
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

    -- Nur ein Schritt zurück: Der wieder geöffnete Monat lässt sich nicht
    -- seinerseits rückgängig machen.
    delete from private.rollover_log where new_season_id = v_log.from_season_id;
  end if;

  return jsonb_build_object(
    'status', 'undone',
    'deleted_month', v_active.month,
    'reopened_month', v_reopened.month
  );
end;
$$;

