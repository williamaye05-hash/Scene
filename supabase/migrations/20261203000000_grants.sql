-- Explicit table permissions.
-- Newer Supabase projects don't grant the website's roles (anon = signed out,
-- authenticated = signed in) access to new tables automatically. These grants
-- open only what the app uses; row-level security policies still decide which rows.

grant usage on schema public to anon, authenticated;

grant select on public.profiles, public.events, public.event_locations, public.videos to anon, authenticated;

grant update (display_name) on public.profiles to authenticated;
grant insert, update, delete on public.events to authenticated;
grant insert, update on public.event_locations to authenticated;
grant select, insert, update, delete on public.reservations to authenticated;
grant insert, delete on public.videos to authenticated;
grant insert on public.reports to authenticated;

-- Helpers called inside the security policies.
grant execute on function public.is_host(uuid) to anon, authenticated;
grant execute on function public.can_view_details(uuid) to anon, authenticated;
grant execute on function public.can_view_video_path(text) to anon, authenticated;
