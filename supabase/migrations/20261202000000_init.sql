-- Scene: core schema
-- Privacy model
--   * events rows are readable by everyone, but private events only carry an
--     approximate map position (snapped to a ~500 m grid by a trigger).
--   * the exact address + coordinates live in event_locations, readable only by
--     the host, approved guests, or anyone for public events.
--   * guest lists and videos of private events follow the same rule.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------- profiles
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 40),
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''), split_part(new.email, '@', 1))
  );
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------- events
create table public.events (
  id uuid primary key default gen_random_uuid(),
  host_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  title text not null check (char_length(title) between 3 and 80),
  description text not null default '' check (char_length(description) <= 2000),
  category text not null check (category in ('sports','concert','food','business','hangout','carshow','coffee','nightlife','other')),
  visibility text not null check (visibility in ('public','private')),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  area_name text not null default '' check (char_length(area_name) <= 60),
  lat double precision not null check (lat between -90 and 90),
  lng double precision not null check (lng between -180 and 180),
  rules text[] not null default '{}',
  tags text[] not null default '{}',
  capacity int check (capacity is null or capacity between 1 and 100000),
  created_at timestamptz not null default now(),
  check (ends_at > starts_at),
  check (ends_at - starts_at <= interval '3 days')
);
create index events_time_idx on public.events (ends_at, starts_at);

-- Private events never store their exact spot in this public table.
create or replace function public.snap_private_location()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.visibility = 'private' then
    new.lat := round(new.lat / 0.005) * 0.005;
    new.lng := round(new.lng / 0.005) * 0.005;
  end if;
  return new;
end $$;

create trigger events_snap_location
  before insert or update of lat, lng, visibility on public.events
  for each row execute function public.snap_private_location();

create table public.event_locations (
  event_id uuid primary key references public.events (id) on delete cascade,
  address text not null check (char_length(address) between 3 and 200),
  lat double precision not null,
  lng double precision not null
);

-- ---------------------------------------------------------------- reservations
create table public.reservations (
  event_id uuid not null references public.events (id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  arrive_at timestamptz,
  party_size int not null default 1 check (party_size between 1 and 8),
  note text not null default '' check (char_length(note) <= 300),
  status text not null default 'going' check (status in ('going','requested','approved','declined')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (event_id, user_id)
);
create index reservations_user_idx on public.reservations (user_id);

-- ---------------------------------------------------------------- videos
create table public.videos (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  storage_path text not null unique,
  caption text not null default '' check (char_length(caption) <= 150),
  created_at timestamptz not null default now()
);
create index videos_event_idx on public.videos (event_id, created_at desc);

-- ---------------------------------------------------------------- reports
create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  event_id uuid references public.events (id) on delete cascade,
  video_id uuid references public.videos (id) on delete cascade,
  reason text not null check (char_length(reason) between 3 and 500),
  created_at timestamptz not null default now(),
  check (event_id is not null or video_id is not null)
);

-- ---------------------------------------------------------------- access helpers
create or replace function public.is_host(eid uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.events e where e.id = eid and e.host_id = auth.uid());
$$;

-- Can the current user see the exact address, guest list and videos?
create or replace function public.can_view_details(eid uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.events e
    where e.id = eid
      and (
        e.visibility = 'public'
        or e.host_id = auth.uid()
        or exists (
          select 1 from public.reservations r
          where r.event_id = e.id and r.user_id = auth.uid() and r.status = 'approved'
        )
      )
  );
$$;

-- ---------------------------------------------------------------- reservation rules
create or replace function public.reservation_guard()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  ev public.events;
  taken int;
begin
  select * into ev from public.events where id = new.event_id;

  if tg_op = 'INSERT' then
    if ev.host_id = new.user_id then
      raise exception 'You are the host of this event';
    end if;
    if ev.ends_at <= now() then
      raise exception 'This event has ended';
    end if;
    -- status is decided here, never by the client
    new.status := case when ev.visibility = 'public' then 'going' else 'requested' end;
  else
    if auth.uid() = ev.host_id and auth.uid() <> old.user_id then
      -- hosts may only accept or decline requests to private events
      if ev.visibility <> 'private' or new.status not in ('approved','declined','requested') then
        raise exception 'Hosts can only accept or decline requests';
      end if;
      new.arrive_at := old.arrive_at;
      new.party_size := old.party_size;
      new.note := old.note;
    else
      -- guests may change their own arrival time, party size and note only
      new.status := old.status;
    end if;
    new.event_id := old.event_id;
    new.user_id := old.user_id;
    new.created_at := old.created_at;
  end if;

  if new.arrive_at is not null and (new.arrive_at < ev.starts_at - interval '1 hour' or new.arrive_at > ev.ends_at) then
    raise exception 'Arrival time must be during the event';
  end if;

  if ev.capacity is not null and new.status in ('going','approved') then
    select coalesce(sum(party_size), 0) into taken
    from public.reservations
    where event_id = new.event_id and status in ('going','approved') and user_id <> new.user_id;
    if taken + new.party_size > ev.capacity then
      raise exception 'This event is full';
    end if;
  end if;

  new.updated_at := now();
  return new;
end $$;

create trigger reservations_guard
  before insert or update on public.reservations
  for each row execute function public.reservation_guard();

-- ---------------------------------------------------------------- RLS
alter table public.profiles enable row level security;
alter table public.events enable row level security;
alter table public.event_locations enable row level security;
alter table public.reservations enable row level security;
alter table public.videos enable row level security;
alter table public.reports enable row level security;

create policy "profiles are readable" on public.profiles for select using (true);
create policy "edit own profile" on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

create policy "events are readable" on public.events for select using (true);
create policy "create own events" on public.events for insert to authenticated
  with check (host_id = auth.uid());
create policy "hosts edit events" on public.events for update to authenticated
  using (host_id = auth.uid()) with check (host_id = auth.uid());
create policy "hosts delete events" on public.events for delete to authenticated
  using (host_id = auth.uid());

create policy "address for allowed viewers" on public.event_locations for select
  using (public.can_view_details(event_id));
create policy "hosts set address" on public.event_locations for insert to authenticated
  with check (public.is_host(event_id));
create policy "hosts edit address" on public.event_locations for update to authenticated
  using (public.is_host(event_id)) with check (public.is_host(event_id));

create policy "see own or hosted reservations" on public.reservations for select to authenticated
  using (user_id = auth.uid() or public.is_host(event_id));
create policy "reserve for yourself" on public.reservations for insert to authenticated
  with check (user_id = auth.uid());
create policy "update own or hosted reservations" on public.reservations for update to authenticated
  using (user_id = auth.uid() or public.is_host(event_id));
create policy "cancel own reservation" on public.reservations for delete to authenticated
  using (user_id = auth.uid());

create policy "videos for allowed viewers" on public.videos for select
  using (public.can_view_details(event_id));
create policy "post videos during the event" on public.videos for insert to authenticated
  with check (
    user_id = auth.uid()
    and public.can_view_details(event_id)
    and exists (
      select 1 from public.events e
      where e.id = event_id
        and now() between e.starts_at - interval '2 hours' and e.ends_at + interval '2 hours'
    )
  );
create policy "remove own videos or as host" on public.videos for delete to authenticated
  using (user_id = auth.uid() or public.is_host(event_id));

create policy "file reports" on public.reports for insert to authenticated
  with check (reporter_id = auth.uid());

-- ---------------------------------------------------------------- read API
-- Event list with counts. Security definer so counts include reservations the
-- caller cannot read row by row; it only exposes columns that are already public.
create or replace function public.event_feed(q text default null, include_ended boolean default false, only_id uuid default null)
returns table (
  id uuid, host_id uuid, host_name text, title text, description text, category text,
  visibility text, starts_at timestamptz, ends_at timestamptz, area_name text,
  lat double precision, lng double precision, rules text[], tags text[], capacity int,
  going_count int, video_count int, latest_video_at timestamptz
)
language sql stable security definer set search_path = '' as $$
  select e.id, e.host_id, p.display_name, e.title, e.description, e.category,
         e.visibility, e.starts_at, e.ends_at, e.area_name, e.lat, e.lng, e.rules, e.tags, e.capacity,
         coalesce((select sum(r.party_size) from public.reservations r
                   where r.event_id = e.id and r.status in ('going','approved')), 0)::int + 1,
         case when public.can_view_details(e.id)
              then (select count(*) from public.videos v where v.event_id = e.id)::int else 0 end,
         case when public.can_view_details(e.id)
              then (select max(v.created_at) from public.videos v where v.event_id = e.id) end
  from public.events e
  join public.profiles p on p.id = e.host_id
  where (only_id is null or e.id = only_id)
    and (include_ended or only_id is not null or e.ends_at > now())
    and (
      q is null or btrim(q) = '' or not exists (
        select 1 from unnest(string_to_array(lower(btrim(q)), ' ')) w
        where w <> '' and position(w in lower(
          e.title || ' ' || e.description || ' ' || e.category || ' ' || e.area_name || ' ' ||
          array_to_string(e.tags, ' ') ||
          case e.category when 'concert' then ' music live' when 'hangout' then ' hang out social'
                          when 'carshow' then ' car show cars' when 'nightlife' then ' party' else '' end
        )) = 0
      )
    );
$$;

-- Guest list: names for allowed viewers; arrival times only for the host.
create or replace function public.event_guests(eid uuid)
returns table (user_id uuid, display_name text, party_size int, status text, arrive_at timestamptz, note text)
language sql stable security definer set search_path = '' as $$
  select r.user_id, p.display_name, r.party_size, r.status,
         case when public.is_host(eid) then r.arrive_at end,
         case when public.is_host(eid) then r.note else '' end
  from public.reservations r
  join public.profiles p on p.id = r.user_id
  where r.event_id = eid
    and public.can_view_details(eid)
    and (r.status in ('going','approved') or public.is_host(eid))
  order by r.created_at;
$$;

revoke execute on function public.event_feed(text, boolean, uuid) from public;
revoke execute on function public.event_guests(uuid) from public;
grant execute on function public.event_feed(text, boolean, uuid) to anon, authenticated;
grant execute on function public.event_guests(uuid) to anon, authenticated;

-- ---------------------------------------------------------------- video storage
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('event-videos', 'event-videos', false, 104857600,
        array['video/mp4','video/quicktime','video/webm'])
on conflict (id) do nothing;

-- object path: <event_id>/<user_id>/<file>
create or replace function public.can_view_video_path(path text)
returns boolean language plpgsql stable security definer set search_path = '' as $$
declare first text := split_part(path, '/', 1);
begin
  if first !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    return false;
  end if;
  return public.can_view_details(first::uuid);
end $$;

create policy "watch videos you may see" on storage.objects for select
  using (
    bucket_id = 'event-videos'
    and public.can_view_video_path(name)
  );
create policy "upload your own videos" on storage.objects for insert to authenticated
  with check (
    bucket_id = 'event-videos'
    and split_part(name, '/', 2) = auth.uid()::text
    and public.can_view_video_path(name)
  );
create policy "delete your own videos" on storage.objects for delete to authenticated
  using (bucket_id = 'event-videos' and owner = auth.uid());
