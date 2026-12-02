import type { Metadata, Viewport } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import Link from "next/link";
import "leaflet/dist/leaflet.css";
import "maplibre-gl/dist/maplibre-gl.css";
import "./globals.css";
import { createClient } from "@/lib/supabase/server";
import { BottomNav, TopNav } from "@/components/NavLinks";
import { Icon } from "@/components/Icon";

const body = Inter({ subsets: ["latin"], variable: "--font-body" });
const display = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-display", weight: ["600", "700", "800"] });

export const metadata: Metadata = {
  title: { default: "Scene", template: "%s · Scene" },
  description: "Find public and private events happening in your city today.",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#ffffff" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  let pending = 0;
  let name = "";
  if (user) {
    const [{ data: profile }, { count }] = await Promise.all([
      supabase.from("profiles").select("display_name").eq("id", user.id).single(),
      supabase.from("reservations").select("event_id, events!inner(host_id)", { count: "exact", head: true })
        .eq("status", "requested").eq("events.host_id", user.id),
    ]);
    name = profile?.display_name ?? "";
    pending = count ?? 0;
  }

  return (
    <html lang="en" className={`${body.variable} ${display.variable}`}>
      <body className="min-h-dvh">
        <header className="sticky top-0 z-[1100] border-b border-line bg-white/95 pt-[env(safe-area-inset-top)] backdrop-blur">
          <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-4 sm:px-6">
            <Link href="/" className="flex items-center gap-2 font-display text-xl font-extrabold tracking-tight">
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-brand-600 text-white"><Icon name="pin" size={17} stroke={2.2} /></span>
              Scene
            </Link>
            <TopNav badge={pending} />
            <div className="ml-auto flex items-center gap-2">
              <Link href="/events/new" className="btn-primary btn-sm hidden sm:inline-flex"><Icon name="plus" size={16} /> Post an event</Link>
              {user ? (
                <form action="/auth/signout" method="post" className="flex items-center gap-2">
                  <span className="grid h-8 w-8 place-items-center rounded-full bg-brand-50 text-xs font-bold text-brand-700" title={name}>
                    {name.slice(0, 1).toUpperCase()}
                  </span>
                  <button className="btn-quiet btn-sm">Sign out</button>
                </form>
              ) : (
                <Link href="/login" className="btn-secondary btn-sm">Sign in</Link>
              )}
            </div>
          </div>
        </header>
        <main className="mx-auto max-w-6xl px-4 pb-28 pt-6 sm:px-6 md:pb-16 md:pt-8">{children}</main>
        <BottomNav badge={pending} />
      </body>
    </html>
  );
}
