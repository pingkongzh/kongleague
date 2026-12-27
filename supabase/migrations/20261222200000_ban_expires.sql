-- Sperre läuft nach einem Monat ab: Eine Sperre gilt nur für den laufenden Monat.
-- Wer sich danach nicht wieder anmeldet, ist ab dem nächsten Monatswechsel
-- pausiert (bisher blieb der Status für immer „gesperrt“).
--
-- Abgelaufen ist eine Sperre, wenn die Person im abgeschlossenen Monat in keiner
-- Liga war, ihn also ausgesetzt hat. Wer in einer Liga war und trotzdem gesperrt
-- ist, wurde mitten im Monat von einem Admin gesperrt: Diese Sperre gilt erst für
-- den neuen Monat und bleibt bestehen.
--
-- Der Wechsel hält die abgelaufenen Sperren fest, damit sie beim
-- Rückgängigmachen wieder gelten.

alter table private.rollover_log add column expired_bans uuid[] not null default '{}';

do $$
declare
  v_def text;
begin
  v_def := pg_get_functiondef('public.apply_month_rollover(jsonb)'::regprocedure);
  v_def := replace(v_def,
    '  v_auto_paused uuid[];',
    '  v_auto_paused uuid[];
  v_expired_bans uuid[] := ''{}'';');
  v_def := replace(v_def,
    '  update public.profiles set status = ''blocked'' where id = any (v_auto_paused);',
    '  -- Sperren aus dem abgeschlossenen Monat sind abgelaufen → pausiert
  if v_from is not null then
    select coalesce(array_agg(p.id), ''{}'') into v_expired_bans
    from public.profiles p
    where p.status = ''blocked''
      and not exists (
        select 1 from public.league_members m where m.season_id = v_from and m.profile_id = p.id
      );
    update public.profiles set status = ''paused'' where id = any (v_expired_bans);
  end if;

  update public.profiles set status = ''blocked'' where id = any (v_auto_paused);');
  v_def := replace(v_def,
    '(new_season_id, from_season_id, auto_paused, match_status)',
    '(new_season_id, from_season_id, auto_paused, expired_bans, match_status)');
  v_def := replace(v_def,
    '(v_new.id, v_from, v_auto_paused, v_match_status)',
    '(v_new.id, v_from, v_auto_paused, v_expired_bans, v_match_status)');
  if v_def not like '%v_expired_bans uuid[] := %'
     or v_def not like '%where id = any (v_expired_bans)%'
     or v_def not like '%auto_paused, expired_bans, match_status)%'
     or v_def not like '%v_auto_paused, v_expired_bans, v_match_status)%' then
    raise exception 'apply_month_rollover: Stelle für abgelaufene Sperren nicht gefunden';
  end if;
  execute v_def;

  v_def := pg_get_functiondef('public.undo_last_rollover()'::regprocedure);
  v_def := replace(v_def,
    '  where id = any (v_log.auto_paused) and status = ''blocked'';',
    '  where id = any (v_log.auto_paused) and status = ''blocked'';

  -- Abgelaufene Sperren gelten im wieder geöffneten Monat wieder (nur wer noch pausiert ist)
  update public.profiles set status = ''blocked''
  where id = any (v_log.expired_bans) and status = ''paused'';');
  if v_def not like '%any (v_log.expired_bans)%' then
    raise exception 'undo_last_rollover: Stelle für abgelaufene Sperren nicht gefunden';
  end if;
  execute v_def;
end
$$;
