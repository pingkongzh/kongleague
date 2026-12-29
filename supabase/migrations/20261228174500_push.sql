-- Benachrichtigungen aufs Handy (#21, erste Etappe)
--
-- 1. push_subscriptions: Empfangsadressen, eine pro Gerät. Legt nur an, wer in der App einschaltet.
-- 2. private.push_outbox: Meldungen, die noch zu senden sind. Trigger legen sie an bei
--    - Resultat eingetragen oder vom Gegenüber anders eingetragen → wer antworten soll
--    - Forfait, und wenn es zurückgenommen wird → Gegenüber
--    - nicht einig → Admins, die nicht selbst mitspielen
--    - neuer Monat → alle Eingeteilten, am 1. um 9 Uhr
-- 3. Die Serverfunktion push holt sie ab und verschickt sie. Geweckt wird sie sofort; ein Job
--    schaut alle 5 Minuten nach, was später fällig ist oder nicht geklappt hat.
--
-- Eine Meldung darf nie verhindern, dass ein Resultat gespeichert wird oder der Monat wechselt:
-- Fehler beim Anlegen gibt es darum nur als Warnung.

-- ============================================================================
-- Empfangsadressen
-- ============================================================================
create table public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles (id) on delete cascade,
  -- Nur die Dienste der Browser: Der Server ruft diese Adresse auf, sie darf nicht beliebig sein
  endpoint text not null unique check (
    length(endpoint) <= 1000
    and endpoint ~ '^https://(fcm\.googleapis\.com|jmt17\.google\.com|[a-z0-9-]+\.push\.apple\.com|[a-z0-9-]+\.push\.services\.mozilla\.com|[a-z0-9.-]+\.notify\.windows\.com)/'
  ),
  p256dh text not null check (p256dh ~ '^[A-Za-z0-9_-]{80,100}$'),
  auth text not null check (auth ~ '^[A-Za-z0-9_-]{16,40}$'),
  created_at timestamptz not null default now()
);
create index push_subscriptions_profile on public.push_subscriptions (profile_id);
comment on table public.push_subscriptions is 'Empfangsadressen für Benachrichtigungen, eine pro Gerät';

alter table public.push_subscriptions enable row level security;
revoke all on public.push_subscriptions from public, anon, authenticated;
grant select, delete on public.push_subscriptions to authenticated;
grant all on public.push_subscriptions to service_role;
create policy "Eigene Geräte sehen" on public.push_subscriptions
  for select to authenticated using (profile_id = (select auth.uid()));
create policy "Eigene Geräte löschen" on public.push_subscriptions
  for delete to authenticated using (profile_id = (select auth.uid()));

-- Dieses Gerät eintragen. Meldet sich jemand anderes am selben Gerät an und schaltet ein,
-- gehört die Adresse danach dieser Person.
create function public.save_push_subscription (p_endpoint text, p_p256dh text, p_auth text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
begin
  if v_uid is null then
    raise exception 'Nicht angemeldet';
  end if;
  insert into public.push_subscriptions (profile_id, endpoint, p256dh, auth)
  values (v_uid, p_endpoint, p_p256dh, p_auth)
  on conflict (endpoint) do update
    set profile_id = excluded.profile_id, p256dh = excluded.p256dh, auth = excluded.auth, created_at = now();
  -- Höchstens zehn Geräte pro Person, die ältesten fallen weg
  delete from public.push_subscriptions
  where id in (
    select s.id from public.push_subscriptions s
    where s.profile_id = v_uid order by s.created_at desc, s.id offset 10
  );
end;
$$;
revoke execute on function public.save_push_subscription (text, text, text) from public, anon;
grant execute on function public.save_push_subscription (text, text, text) to authenticated;

-- ============================================================================
-- Ausgang
-- ============================================================================
create table private.push_outbox (
  id bigint generated always as identity primary key,
  profile_id uuid not null references public.profiles (id) on delete cascade,
  match_id uuid references public.matches (id) on delete cascade,
  -- Wird ein Monatswechsel rückgängig gemacht, verschwinden auch seine Meldungen
  season_id uuid references public.seasons (id) on delete cascade,
  title text not null,
  body text not null,
  tab text not null default 'matches',
  send_after timestamptz not null default now(),
  claimed_at timestamptz,
  attempts smallint not null default 0,
  done_at timestamptz
);
create index push_outbox_due on private.push_outbox (send_after) where done_at is null;
create index push_outbox_profile on private.push_outbox (profile_id);
create index push_outbox_match on private.push_outbox (match_id);
create index push_outbox_season on private.push_outbox (season_id);
revoke all on private.push_outbox from public, anon, authenticated;

-- Fällig und noch nicht in Arbeit; nach 5 Minuten ohne Rückmeldung gilt ein Versuch als gescheitert
create function private.push_due (o private.push_outbox)
returns boolean
language sql
stable
set search_path = ''
as $$
  select o.done_at is null and o.send_after <= now()
    and (o.claimed_at is null or o.claimed_at < now() - interval '5 minutes')
$$;

-- Serverfunktion wecken, wenn etwas fällig ist (gleiche Einträge im Vault wie der Monatswechsel)
create function private.kick_push ()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_url text;
  v_secret text;
begin
  if not exists (select 1 from private.push_outbox o where o.done_at is null and private.push_due(o)) then
    return;
  end if;
  select decrypted_secret into v_url from vault.decrypted_secrets where name = 'project_url';
  select decrypted_secret into v_secret from vault.decrypted_secrets where name = 'rollover_secret';
  if v_url is null or v_secret is null then
    return;
  end if;
  perform net.http_post(
    url := v_url || '/functions/v1/push',
    headers := jsonb_build_object('Content-Type', 'application/json', 'Authorization', 'Bearer ' || v_secret),
    body := '{}'::jsonb,
    timeout_milliseconds := 30000
  );
end;
$$;

create function private.push_outbox_kick ()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.kick_push();
  return null;
exception when others then
  raise warning 'Benachrichtigungen: %', sqlerrm;
  return null;
end;
$$;
create trigger push_outbox_kick after insert on private.push_outbox
  for each statement execute function private.push_outbox_kick();

-- ============================================================================
-- Meldungen zu einer Partie
-- ============================================================================
create function private.queue_match_push ()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_to uuid;
  v_from uuid;
  v_name text;
  v_title text;
  v_body text;
begin
  if new.status = 'disputed' and old.status <> 'disputed' then
    delete from private.push_outbox where match_id = new.id and done_at is null;
    insert into private.push_outbox (profile_id, match_id, title, body, tab)
    select a.id, new.id, 'Zwei sind sich nicht einig',
      p1.display_name || ' gegen ' || p2.display_name || ': Bitte entscheide.', 'admin'
    from public.profiles a, public.profiles p1, public.profiles p2
    where a.role = 'admin' and a.status <> 'excluded' and a.id not in (new.player1_id, new.player2_id)
      and p1.id = new.player1_id and p2.id = new.player2_id;
    return null;
  end if;

  if new.forfeit_by is not null and new.forfeit_by is distinct from old.forfeit_by then
    v_from := new.forfeit_by;
    v_title := '% gibt Forfait';
    v_body := 'Du gewinnst 3:0.';
  elsif old.forfeit_by is not null and new.status = 'open' then
    v_from := old.forfeit_by;
    v_title := 'Forfait zurückgenommen';
    v_body := 'Dein Spiel gegen % ist wieder offen.';
  elsif new.status = 'entered' and new.forfeit_by is null and new.confirmed_at is null
    and (new.score1, new.score2, new.entered_by) is distinct from (old.score1, old.score2, old.entered_by) then
    v_from := new.entered_by;
    v_title := case when new.previous_score1 is null then 'Stimmt das Resultat?' else '% sieht es anders' end;
    -- Das höhere Resultat zuerst, dazu wer gewonnen hat: „3:1“ allein wäre missverständlich
    v_body := '% hat ' || greatest(new.score1, new.score2) || ':' || least(new.score1, new.score2)
      || case when (new.score1 > new.score2) = (new.entered_by = new.player1_id) then ' für sich' else ' für dich' end
      || ' eingetragen.' || case when new.previous_score1 is null then '' else ' Stimmt das?' end;
  else
    return null;
  end if;

  v_to := case when v_from = new.player1_id then new.player2_id else new.player1_id end;
  if v_to = (select auth.uid()) then
    return null;
  end if;
  select display_name into v_name from public.profiles where id = v_from;
  -- Noch nicht Verschicktes zur selben Partie ist überholt
  delete from private.push_outbox where match_id = new.id and profile_id = v_to and done_at is null;
  insert into private.push_outbox (profile_id, match_id, title, body)
  values (v_to, new.id, replace(v_title, '%', v_name), replace(v_body, '%', v_name));
  return null;
exception when others then
  raise warning 'Benachrichtigungen: %', sqlerrm;
  return null;
end;
$$;
create trigger matches_push after update on public.matches
  for each row execute function private.queue_match_push();

-- ============================================================================
-- Neuer Monat: am 1. um 9 Uhr, nicht um Mitternacht beim Wechsel
-- ============================================================================
create function private.queue_month_push ()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into private.push_outbox (profile_id, season_id, title, body, send_after)
  select n.profile_id, s.id, 'Deine Gegner sind da',
    'Du spielst im ' || (array['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August',
      'September', 'Oktober', 'November', 'Dezember'])[extract(month from s.month)::integer]
      || ' in Liga ' || l.tier || '.',
    case
      -- Nur in der Testversion: Der Monat wurde vorzeitig gewechselt
      when now() < s.month::timestamp at time zone 'Europe/Zurich' then now()
      else greatest(now(), (s.month + time '09:00') at time zone 'Europe/Zurich')
    end
  from new_members n
  join public.leagues l on l.id = n.league_id
  join public.seasons s on s.id = n.season_id
  where s.status = 'active';
  return null;
exception when others then
  raise warning 'Benachrichtigungen: %', sqlerrm;
  return null;
end;
$$;
create trigger league_members_push after insert on public.league_members
  referencing new table as new_members
  for each statement execute function private.queue_month_push();

-- ============================================================================
-- Für die Serverfunktion push
-- ============================================================================
-- Fällige Meldungen abholen, eine Zeile pro Gerät. Wer kein Gerät hat, bekommt nichts.
create function public.claim_push_messages ()
returns table (
  message_id bigint, subscription_id uuid, endpoint text, p256dh text, auth text,
  title text, body text, tab text, tag text
)
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
begin
  -- Zu spät, zu oft versucht, oder niemand da, der sie empfangen will
  update private.push_outbox o set done_at = now()
  where private.push_due(o) and (
    o.send_after < now() - interval '12 hours'
    or o.attempts >= 3
    or not exists (
      select 1 from public.push_subscriptions s join public.profiles p on p.id = s.profile_id
      where s.profile_id = o.profile_id and p.status <> 'excluded'
    )
  );
  return query
    with due as (
      select o.id from private.push_outbox o
      where private.push_due(o) order by o.id limit 100 for update skip locked
    ), claimed as (
      update private.push_outbox o set claimed_at = now(), attempts = o.attempts + 1
      from due where o.id = due.id
      returning o.*
    )
    select c.id, s.id, s.endpoint, s.p256dh, s.auth, c.title, c.body, c.tab,
      coalesce('match-' || c.match_id, 'season-' || c.season_id, 'message-' || c.id)
    from claimed c join public.push_subscriptions s on s.profile_id = c.profile_id;
end;
$$;

-- Ergebnis melden: erledigte Meldungen und Geräte, die es nicht mehr gibt
create function public.finish_push_messages (p_done bigint[], p_gone uuid[])
returns void
language sql
security definer
set search_path = ''
as $$
  update private.push_outbox set done_at = now() where id = any (p_done);
  delete from public.push_subscriptions where id = any (p_gone);
$$;

revoke execute on function public.claim_push_messages () from public, anon, authenticated;
revoke execute on function public.finish_push_messages (bigint[], uuid[]) from public, anon, authenticated;
grant execute on function public.claim_push_messages () to service_role;
grant execute on function public.finish_push_messages (bigint[], uuid[]) to service_role;
revoke execute on function private.push_due (private.push_outbox) from public, anon, authenticated;
revoke execute on function private.kick_push () from public, anon, authenticated;
revoke execute on function private.push_outbox_kick () from public, anon, authenticated;
revoke execute on function private.queue_match_push () from public, anon, authenticated;
revoke execute on function private.queue_month_push () from public, anon, authenticated;

-- Alle 5 Minuten: später Fälliges verschicken, Erledigtes nach einer Woche löschen
select cron.schedule(
  'push',
  '*/5 * * * *',
  $cron$
    delete from private.push_outbox where done_at < now() - interval '7 days';
    select private.kick_push();
  $cron$
);
