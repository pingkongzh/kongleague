-- Sperre nach mehreren falschen Club-Codes. Gezählt wird pro Internet-Anschluss (als HMAC, nie die
-- IP-Adresse selbst), damit niemand die Registrierung für alle blockieren kann.

create table private.club_code_attempts (
  source text primary key,
  failed_count integer not null default 0,
  locked_until timestamptz,
  last_failed_at timestamptz not null default now()
);
alter table private.club_code_attempts enable row level security;
revoke all on table private.club_code_attempts from public, anon, authenticated;
grant all on table private.club_code_attempts to service_role;

-- Hält einen Versuch fest und liefert die Sekunden, die der Anschluss gesperrt ist (0 = nicht gesperrt).
-- Während der Sperre hilft auch der richtige Code nicht. Nach 10 falschen Codes gilt eine Stunde Sperre,
-- danach sperrt jeder weitere falsche Code wieder für eine Stunde. Der richtige Code oder ein Tag ohne
-- falschen Code setzt die Zählung zurück.
-- Prüfen und Zählen laufen in einem Schritt, damit viele gleichzeitige Anfragen die Sperre nicht umgehen.
create function public.club_code_attempt (p_source text, p_success boolean)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_row private.club_code_attempts;
begin
  delete from private.club_code_attempts where last_failed_at < now() - interval '1 day';

  if p_success then
    select * into v_row from private.club_code_attempts where source = p_source for update;
  else
    insert into private.club_code_attempts as a (source) values (p_source)
    on conflict (source) do update set source = excluded.source
    returning * into v_row;
  end if;

  if v_row.locked_until > clock_timestamp() then
    return ceil(extract(epoch from v_row.locked_until - clock_timestamp()))::integer;
  end if;

  if p_success then
    delete from private.club_code_attempts where source = p_source;
    return 0;
  end if;

  update private.club_code_attempts
  set failed_count = failed_count + 1,
      last_failed_at = clock_timestamp(),
      locked_until = case when failed_count + 1 >= 10 then clock_timestamp() + interval '1 hour' end
  where source = p_source
  returning * into v_row;
  return case when v_row.locked_until is null then 0 else 3600 end;
end;
$$;

revoke execute on function public.club_code_attempt (text, boolean) from public, anon, authenticated;
grant execute on function public.club_code_attempt (text, boolean) to service_role;
