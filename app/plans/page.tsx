import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import type { Category, ReservationStatus } from "@/lib/types";
import { EventGlyph, EmptyState, ReservationPill } from "@/components/bits";
import { Icon } from "@/components/Icon";
import { LocalTime } from "@/components/LocalTime";

export const metadata: Metadata = { title: "My plans" };

type Row = {
  status: ReservationStatus; arrive_at: string | null; party_size: number;
  events: { id: string; title: string; category: Category; icon: string | null; tags: string[]; visibility: string; starts_at: string; ends_at: string; area_name: string };
};

export default async function Plans() {
  const { supabase, user } = await requireUser("/plans");
  const load = (cols: string) => supabase.from("reservations")
    .select(`status, arrive_at, party_size, events!inner(${cols})`)
    .eq("user_id", user.id).gt("events.ends_at", new Date().toISOString());
  const first = await load("id, title, category, icon, tags, visibility, starts_at, ends_at, area_name");
  // Before the pictures database update, the icon column doesn't exist yet; pictures are then picked automatically.
  const data = first.error ? (await load("id, title, category, tags, visibility, starts_at, ends_at, area_name")).data : first.data;
  const order: Record<ReservationStatus, number> = { approved: 0, going: 0, requested: 1, declined: 2 };
  const rows = ((data ?? []) as unknown as Row[]).sort((a, b) => order[a.status] - order[b.status] || a.events.starts_at.localeCompare(b.events.starts_at));

  return (
    <>
      <h1 className="text-3xl font-extrabold">My plans</h1>
      <p className="mt-1 text-ink-muted">Events you reserved and private events you asked to join.</p>
      <div className="mt-8">
        {rows.length ? (
          <div className="card overflow-hidden">
            {rows.map(({ events: e, ...r }) => (
              <Link key={e.id} href={`/events/${e.id}`} className="flex items-center gap-3.5 border-t border-line px-4 py-3.5 first:border-t-0 hover:bg-canvas">
                <EventGlyph e={e} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{e.title}</span>
                  <span className="block truncate text-sm text-ink-muted">
                    <LocalTime iso={e.starts_at} mode="day" /> · {r.arrive_at ? <>arriving ~<LocalTime iso={r.arrive_at} /></> : "arrival time not set"}
                    {r.party_size > 1 ? ` · ${r.party_size} people` : ""} · {e.area_name}
                    {r.status === "requested" && <> · <Icon name="lock" size={12} stroke={2.4} className="-mt-0.5 inline" /> address after approval</>}
                  </span>
                </span>
                <ReservationPill status={r.status} />
              </Link>
            ))}
          </div>
        ) : (
          <EmptyState>You haven&rsquo;t reserved anything yet. <Link href="/" className="font-semibold text-brand-700">Find something to do</Link>.</EmptyState>
        )}
      </div>
    </>
  );
}
