-- Zahlen für die Startseite vor dem Login: wie viele Leute in wie vielen Ligen spielen.
-- Gäste können sonst nichts lesen. Diese Funktion gibt nur den Monat und zwei Zahlen heraus, nie Namen oder andere
-- Angaben zu Mitgliedern.
--
-- month:   laufender Monat oder null, solange noch keiner gestartet ist
-- people:  Leute in den Ligen dieses Monats, vor dem ersten Monat alle Angemeldeten
-- leagues: Ligen dieses Monats, vor dem ersten Monat null (die App rechnet sie aus der Anzahl Leute aus)
create function public.league_numbers ()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (
      select jsonb_build_object(
        'month', s.month,
        'people', (
          select count(*)
          from public.league_members m
          join public.leagues l on l.id = m.league_id
          where l.season_id = s.id
        ),
        'leagues', (select count(*) from public.leagues l where l.season_id = s.id)
      )
      from public.seasons s
      where s.status = 'active'
    ),
    jsonb_build_object(
      'month', null,
      'people', (select count(*) from public.profiles where status = 'active'),
      'leagues', null
    )
  )
$$;

revoke execute on function public.league_numbers () from public;
grant execute on function public.league_numbers () to anon, authenticated, service_role;
