import { createBrowserClient } from "@supabase/ssr";
import { SUPABASE_KEY, SUPABASE_URL } from "@/lib/supabase/key";

export function createClient() {
  return createBrowserClient(
    SUPABASE_URL,
    SUPABASE_KEY
  );
}
