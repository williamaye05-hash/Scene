-- Picture for each event (a key from lib/eventIcons.ts). Empty means "pick automatically".
alter table public.events
  add column if not exists icon text check (icon is null or icon ~ '^[a-z0-9-]{1,32}$');

-- Return the picture with the event list. The return type changes, so the function is recreated.
drop function if exists public.event_feed(text, boolean, uuid);

create function public.event_feed(q text default null, include_ended boolean default false, only_id uuid default null)
returns table (
  id uuid, host_id uuid, host_name text, title text, description text, category text, icon text,
  visibility text, starts_at timestamptz, ends_at timestamptz, area_name text,
  lat double precision, lng double precision, rules text[], tags text[], capacity int,
  going_count int, video_count int, latest_video_at timestamptz
)
language sql stable security definer set search_path = '' as $$
  select e.id, e.host_id, p.display_name, e.title, e.description, e.category, e.icon,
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

revoke execute on function public.event_feed(text, boolean, uuid) from public;
grant execute on function public.event_feed(text, boolean, uuid) to anon, authenticated;
