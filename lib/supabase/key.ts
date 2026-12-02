// Supabase's newer "publishable" key and the older "anon" key both work here.
// Each name is written out in full so Next.js can inline it into the browser bundle.
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
export const SUPABASE_KEY = (process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_OR_ANON_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)!;
