# Scene

Find public and privately hosted events in your city, see live videos from people who are there, and reserve a spot.

- **Discover** (`/`): keyword search (sports, volleyball, music, coffee…) and the top public events, ranked by people going and videos posted.
- **Map** (`/map`): big public events always show large; smaller events appear as you zoom in. Private events only show an approximate area.
- **Event page** (`/events/[id]`): videos newest first (play them back-to-back), description, who can come, type of event, reserve with an arrival time.
- **Private events**: guests send a request with their arrival time and a note. The exact address, guest list and videos unlock only after the host accepts.
- **Hosting** (`/host`): accept or decline requests. **Post an event** (`/events/new`).

Built with Next.js 15 (App Router), Supabase (Postgres, auth, storage) and Leaflet.

## How privacy is enforced

All rules live in the database (`supabase/migrations/`), not just in the UI, so they hold even if someone calls the API directly:

- Private events are stored on the public map snapped to a ~500 m grid. The exact address and coordinates are in `event_locations`, readable only by the host, approved guests, or anyone for public events.
- Reservation status is set by the database: joining a public event is instant (`going`), joining a private one creates a `requested` row. Only that event's host can approve or decline. Guests can't change their own status.
- Guest lists and videos of private events follow the same "host or approved guest" rule. Arrival times and notes are visible only to the host.
- Videos are stored in a private bucket and served through short-lived signed links. Users can post only to events they're allowed to see, from 2 hours before start until 2 hours after the end.

`scripts/test-privacy.mjs` checks these rules against a running backend.

## Run it locally

Needs Node 20+ and Docker.

```bash
npm install
npx supabase start          # local Postgres, auth and storage in Docker
npx supabase db reset       # applies the schema and sample data
cp .env.example .env.local  # then paste the anon key from `npx supabase status` into NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
npm run dev
```

Open http://localhost:3000 and sign in with `demo@scene.test` / `password123`. That account hosts "Board Game Night" and has 3 requests waiting. Every other sample account (`mei@`, `tasha@`, `marcus@`… `@scene.test`) uses the same password.

Optional sample videos (needs ffmpeg): `SUPABASE_SERVICE_ROLE_KEY=<from supabase status> node scripts/seed-videos.mjs`

Privacy checks: `node scripts/test-privacy.mjs` (run `npx supabase db reset` afterwards, since it changes data).

## Go live

1. Create a project at supabase.com. Run `npx supabase link` then `npx supabase db push` to create the tables. Don't run `seed.sql` in production.
2. In Supabase, under Authentication, turn on email confirmation and set your site URL.
3. Deploy to Vercel (or any Node host) with the variables from `.env.example`.
4. Before real traffic, switch the map background to a provider with a key (MapTiler has a free tier): set `NEXT_PUBLIC_MAP_TILE_URL` in Vercel. The default OpenStreetMap tiles are for light use only.

## Not built yet

- Moderation tools: reports are saved to the `reports` table, but there's no admin screen yet. Videos aren't automatically scanned.
- Blocking users, notifications (push or email when a host accepts you), editing or deleting events from the UI.
- Age checks: "21+" is shown as a rule, but nothing verifies age.
- Video processing (compression, thumbnails). Uploads are stored as-is, up to 100 MB.
- Real-time updates: pages refresh on your own actions, not when others act.
