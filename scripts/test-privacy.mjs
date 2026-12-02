// Checks the privacy rules against a running Supabase (local by default).
// Usage: node scripts/test-privacy.mjs   (after `npx supabase db reset`)
import { createClient } from '@supabase/supabase-js';
import { readFileSync } from 'node:fs';

const env = Object.fromEntries(
  readFileSync(new URL('../.env.local', import.meta.url), 'utf8')
    .split('\n').filter((l) => l.includes('=')).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1)])
);
const URL_ = env.NEXT_PUBLIC_SUPABASE_URL;
const KEY = env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

const PUBLIC_LIVE = '10000000-0000-4000-8000-000000000001';
const ROOFTOP = '10000000-0000-4000-8000-000000000007'; // private, Marcus hosts
const BOARD = '10000000-0000-4000-8000-000000000010';   // private, demo user hosts
const TASHA = '00000000-0000-4000-8000-000000000011';

let failed = 0;
const check = (name, ok, extra = '') => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${extra ? '  ' + extra : ''}`); if (!ok) failed++; };
async function as(email) {
  const c = createClient(URL_, KEY, { auth: { persistSession: false } });
  if (email) { const { error } = await c.auth.signInWithPassword({ email, password: 'password123' }); if (error) throw error; }
  return c;
}

const anon = await as(null);
const demo = await as('demo@scene.test');
const tasha = await as('tasha@scene.test');
const mei = await as('mei@scene.test');
const marcus = await as('marcus@scene.test');

// events + approximate location
const { data: ev } = await anon.from('events').select('id,lat,lng').eq('id', BOARD).single();
check('anyone can list a private event', !!ev);
check('private event position is snapped (not exact)', ev && Math.abs(ev.lat / 0.005 - Math.round(ev.lat / 0.005)) < 1e-9 && ev.lat !== 32.7493, `lat=${ev?.lat}`);

// address visibility
let r = await anon.from('event_locations').select('address').eq('event_id', PUBLIC_LIVE);
check('public event address is visible to anyone', r.data?.length === 1);
r = await anon.from('event_locations').select('address').eq('event_id', BOARD);
check('private address hidden from signed-out visitors', r.data?.length === 0);
r = await tasha.from('event_locations').select('address').eq('event_id', BOARD);
check('private address hidden while request is pending', r.data?.length === 0);
r = await demo.from('event_locations').select('address').eq('event_id', BOARD);
check('host sees own private address', r.data?.length === 1);

// guest list
r = await tasha.rpc('event_guests', { eid: BOARD });
check('guest list hidden while pending', r.data?.length === 0);

// guests cannot approve themselves
r = await tasha.from('reservations').update({ status: 'approved' }).eq('event_id', BOARD).eq('user_id', TASHA).select('status');
check('guest cannot approve own request', r.data?.[0]?.status === 'requested', JSON.stringify(r.data ?? r.error));

// new request to a private event is forced to "requested"
r = await mei.from('reservations').insert({ event_id: ROOFTOP, status: 'approved', party_size: 1 }).select('status').single();
check('joining private event creates a request, not approval', r.data?.status === 'requested', JSON.stringify(r.data ?? r.error));

// public reserve is instant
r = await mei.from('reservations').upsert({ event_id: '10000000-0000-4000-8000-000000000004', party_size: 2 }).select('status').single();
check('reserving a public event is instant', r.data?.status === 'going', JSON.stringify(r.data ?? r.error));

// a different host cannot approve requests to someone else's event
r = await marcus.from('reservations').update({ status: 'approved' }).eq('event_id', BOARD).eq('user_id', TASHA).select();
check('other hosts cannot approve your guests', (r.data?.length ?? 0) === 0);

// host approves -> details unlock
r = await demo.from('reservations').update({ status: 'approved' }).eq('event_id', BOARD).eq('user_id', TASHA).select('status').single();
check('host can approve a request', r.data?.status === 'approved', JSON.stringify(r.data ?? r.error));
r = await tasha.from('event_locations').select('address').eq('event_id', BOARD);
check('address unlocks after approval', r.data?.length === 1);
r = await tasha.rpc('event_guests', { eid: BOARD });
check('guest list unlocks after approval', r.data?.length >= 1 && r.data.every((g) => g.arrive_at === null && g.note === ''), `rows=${r.data?.length}`);
r = await demo.rpc('event_guests', { eid: BOARD });
check('host sees arrival times and notes', r.data?.some((g) => g.arrive_at && g.note));

// host cannot reserve own event
r = await demo.from('reservations').insert({ event_id: BOARD });
check('host cannot reserve own event', !!r.error);

// videos
const blob = new Blob([new Uint8Array([0, 0, 0, 24, 102, 116, 121, 112])], { type: 'video/mp4' });
const { data: meiUser } = await mei.auth.getUser();
r = await mei.storage.from('event-videos').upload(`${PUBLIC_LIVE}/${meiUser.user.id}/t.mp4`, blob, { contentType: 'video/mp4' });
check('upload video to a public live event', !r.error, r.error?.message);
r = await mei.storage.from('event-videos').upload(`${ROOFTOP}/${meiUser.user.id}/t.mp4`, blob, { contentType: 'video/mp4' });
check('cannot upload to a private event before approval', !!r.error);
r = await mei.storage.from('event-videos').upload(`${PUBLIC_LIVE}/${TASHA}/fake.mp4`, blob, { contentType: 'video/mp4' });
check('cannot upload into someone else’s folder', !!r.error);
r = await mei.from('videos').insert({ event_id: ROOFTOP, storage_path: 'x/y.mp4' });
check('cannot post a video row to a private event before approval', !!r.error);

// search
r = await anon.rpc('event_feed', { q: 'music' });
check('search "music" finds the concert', r.data?.some((e) => e.category === 'concert'));
r = await anon.rpc('event_feed', { q: 'volleyball' });
check('search "volleyball" finds volleyball', r.data?.length === 1);
r = await anon.rpc('event_feed', {});
const board = r.data?.find((e) => e.id === BOARD);
check('feed hides video counts of private events from outsiders', board && board.video_count === 0);

console.log(failed ? `\n${failed} check(s) failed` : '\nAll checks passed');
process.exit(failed ? 1 : 0);
