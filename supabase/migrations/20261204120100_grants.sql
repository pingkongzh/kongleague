-- Tabellenrechte ausdrücklich vergeben. Neue Supabase-Projekte geben neue
-- Tabellen nicht mehr automatisch für die App frei. Welche Zeilen jemand
-- tatsächlich lesen oder ändern darf, regeln die Policies (RLS).

revoke all on table
  public.profiles, public.seasons, public.leagues,
  public.league_members, public.matches, public.match_events
from anon;

grant select on table
  public.profiles, public.seasons, public.leagues,
  public.league_members, public.matches, public.match_events
to authenticated;

grant insert, update, delete on table public.profiles to authenticated;
grant insert, update, delete on table
  public.seasons, public.leagues, public.league_members, public.matches
to authenticated;

-- Der Monatswechsel-Job läuft als service_role und umgeht RLS.
grant all on table
  public.profiles, public.seasons, public.leagues,
  public.league_members, public.matches, public.match_events
to service_role;
grant execute on function
  public.submit_result (uuid, integer, integer),
  public.dispute_result (uuid),
  public.reset_result (uuid),
  public.is_admin (),
  public.season_deadlines (date)
to service_role;
