-- Benachrichtigung an die Admins, wenn sich jemand neu registriert.
--
-- Bekommen sie nur, wer Admin ist und Benachrichtigungen auf dem eigenen Gerät eingeschaltet hat.
-- Name und Klassierung genügen, die Telefonnummer gehört nicht auf einen Sperrbildschirm.
-- Ein Fehler dabei darf nie eine Registrierung verhindern, darum nur als Warnung.
create function private.queue_registration_push ()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into private.push_outbox (profile_id, title, body, tab)
  select a.id, new.display_name || ' ist neu dabei', 'Klassierung: ' || new.stt_class, 'admin'
  from public.profiles a
  where a.role = 'admin' and a.status <> 'excluded' and a.id <> new.id;
  return null;
exception when others then
  raise warning 'Benachrichtigungen: %', sqlerrm;
  return null;
end;
$$;
revoke execute on function private.queue_registration_push () from public, anon, authenticated;

create trigger profiles_registration_push after insert on public.profiles
  for each row execute function private.queue_registration_push();
