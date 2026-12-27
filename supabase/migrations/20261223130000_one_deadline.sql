-- Ein gemeinsamer Anmeldeschluss: An- und Abmelden für den nächsten Monat schliesst neu gleichzeitig mit den
-- Resultaten, am letzten Tag um 22:00 (bisher am vorletzten Tag um 20:00).
-- Der Monatswechsel bleibt am 1. um 00:00, bis dahin ändert sich an Anmeldungen und Resultaten nichts mehr.

-- Bisher musste der Anmeldeschluss vor der Resultatsperre liegen, neu darf er auf denselben Zeitpunkt fallen
do $$
declare
  v_name text;
begin
  select conname into strict v_name
  from pg_constraint
  where conrelid = 'public.seasons'::regclass and contype = 'c'
    and pg_get_constraintdef(oid) like '%roster_freeze_at < result_lock_at%';
  execute format('alter table public.seasons drop constraint %I', v_name);
end
$$;
alter table public.seasons add constraint seasons_deadlines_order
  check (planning_from < roster_freeze_at and roster_freeze_at <= result_lock_at);

-- Fristen eines Liga-Monats, gleich wie src/rules/deadlines.js
create or replace function public.season_deadlines (p_month date)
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
    (m + interval '1 month' - interval '1 day' + interval '22 hours') at time zone 'Europe/Zurich',
    (m + interval '1 month' - interval '1 day' + interval '22 hours') at time zone 'Europe/Zurich',
    (m + interval '1 month') at time zone 'Europe/Zurich'
  from (select date_trunc('month', p_month)::timestamp as m) as t
$$;

-- Ein schon laufender Monat übernimmt die neue Frist
update public.seasons set roster_freeze_at = result_lock_at where status = 'active';
