-- Wann war ein Mitglied zuletzt online? Nur für Admins, für die Mitgliederliste im Admin-Tab.
--
-- Es wird nichts Neues gespeichert: Supabase erneuert die Anmeldung eines Geräts beim
-- Benutzen der App ungefähr jede Stunde und hält das in auth.sessions fest. Nach dem
-- Abmelden oder einem PIN-Reset gibt es die Sitzung nicht mehr, dann zählt die letzte Anmeldung.
create function public.member_activity ()
returns table (profile_id uuid, last_online_at timestamptz)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not coalesce(private.is_admin(), false) then
    raise exception 'Nur Admins sehen, wer wann online war';
  end if;
  return query
    select p.id,
      greatest(
        u.last_sign_in_at,
        -- refreshed_at ist ohne Zeitzone gespeichert (UTC)
        (select max(greatest(s.created_at, s.refreshed_at at time zone 'UTC'))
         from auth.sessions s where s.user_id = p.id)
      )
    from public.profiles p
    join auth.users u on u.id = p.id;
end;
$$;

revoke execute on function public.member_activity () from public, anon;
grant execute on function public.member_activity () to authenticated;
