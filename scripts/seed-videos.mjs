// Local-only: makes a few short sample clips with ffmpeg and attaches them to live events.
// Usage: SUPABASE_SERVICE_ROLE_KEY=... node scripts/seed-videos.mjs
import { createClient } from '@supabase/supabase-js';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? 'http://127.0.0.1:54321';
if (!url.includes('127.0.0.1') && !url.includes('localhost')) throw new Error('Refusing to seed a non-local project');
const admin = createClient(url, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });

const dir = mkdtempSync(join(tmpdir(), 'scene-clips-'));
const clip = (name, src) => {
  const out = join(dir, `${name}.mp4`);
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', src, '-t', '4', '-vf', 'scale=360:640,format=yuv420p', '-c:v', 'libx264', '-preset', 'veryfast', '-movflags', '+faststart', out]);
  return readFileSync(out);
};
const sources = [
  'testsrc2=size=360x640:rate=24', 'mandelbrot=size=360x640:rate=24', 'life=size=360x640:rate=24:mold=10:ratio=0.5:death_color=#F97316:life_color=#FFF7ED',
  'cellauto=size=360x640:rate=24:rule=110', 'gradients=size=360x640:rate=24:speed=0.05',
];
const files = sources.map((s, i) => clip(`c${i}`, s));

const U = (n) => `00000000-0000-4000-8000-0000000000${String(n).padStart(2, '0')}`;
const E = (n) => `10000000-0000-4000-8000-0000000000${String(n).padStart(2, '0')}`;
const plan = [
  [E(1), U(13), 3, 'Birria line is finally moving'], [E(1), U(15), 11, 'DJ just started'], [E(1), U(2), 26, 'Fountains lit up at sunset'],
  [E(1), U(11), 48, 'Mango sticky rice truck has no line'], [E(1), U(12), 95, 'Crowd check: busy but walkable'],
  [E(3), U(4), 2, 'R34 just rolled in'], [E(3), U(14), 9, 'Row of air-cooled 911s'], [E(3), U(15), 21, 'Lot is half full'],
  [E(8), U(9), 1, 'Semis tipping off now'], [E(8), U(14), 7, 'Buzzer beater on court 2'], [E(8), U(11), 33, 'Quarterfinal upset'],
  [E(7), U(7), 14, 'Setting up the lights'],
];
let k = 0;
for (const [event_id, user_id, minsAgo, caption] of plan) {
  const path = `${event_id}/${user_id}/seed-${k}.mp4`;
  const up = await admin.storage.from('event-videos').upload(path, files[k % files.length], { contentType: 'video/mp4', upsert: true });
  if (up.error) throw up.error;
  const { error } = await admin.from('videos').upsert({ event_id, user_id, storage_path: path, caption, created_at: new Date(Date.now() - minsAgo * 60000).toISOString() }, { onConflict: 'storage_path' });
  if (error) throw error;
  k++;
}
console.log(`Seeded ${k} videos`);
