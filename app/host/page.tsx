import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import type { Category, ReservationStatus } from "@/lib/types";
import { EventGlyph, EmptyState, PrivateBadge, ReservationPill } from "@/components/bits";
import { LocalTime, TimeRange } from "@/components/LocalTime";
import { RequestActions } from "@/components/RequestActions";
import { Icon } from "@/components/Icon";

export const metadata: Metadata = { title: "Hosting" };

type Ev = { id: string; title: string; category: Category; icon: string | null; tags: string[]; visibility: "public" | "private"; starts_at: string; ends_at: string; area_name: string; capacity: number | null };
type Req = { event_id: string; user_id: string; status: ReservationStatus; arrive_at: string | null; party_size: number; note: string; created_at: string; profiles: { display_name: string } };

export default async function Host() {
  const { supabase, user } = await requireUser("/host");
  const load = (cols: string) => supabase.from("events").select(cols)
    .eq("host_id", user.id).gt("ends_at", new Date().toISOString()).order("starts_at");
  const first = await load("id, title, category, icon, tags, visibility, starts_at, ends_at, area_name, capacity");
  // Before the pictures database update, the icon column doesn't exist yet; pictures are then picked automatically.
  const evs = first.error ? (await load("id, title, category, tags, visibility, starts_at, ends_at, area_name, capacity")).data : first.data;
  const events = (evs ?? []) as unknown as Ev[];
  const { data: rs } = events.length
    ? await supabase.from("reservations").select("event_id, user_id, status, arrive_at, party_size, note, created_at, profiles(display_name)")
        .in("event_id", events.map((e) => e.id)).order("created_at")
    : { data: [] };
  const reqs = (rs ?? []) as unknown as Req[];

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold">Hosting</h1>
          <p className="mt-1 text-ink-muted">Approve who comes to your private events. Approved guests get the address and guest list.</p>
        </div>
        <Link href="/events/new" className="btn-primary"><Icon name="plus" size={16} /> Post an event</Link>
      </div>
      <div className="mt-8 flex flex-col gap-6">
        {!events.length && <EmptyState>You&rsquo;re not hosting anything coming up. <Link href="/events/new" className="font-semibold text-brand-700">Post an event</Link>.</EmptyState>}
        {events.map((e) => {
          const mine = reqs.filter((r) => r.event_id === e.id);
          const pending = mine.filter((r) => r.status === "requested");
          const guests = mine.filter((r) => r.status === "going" || r.status === "approved");
          const headcount = guests.reduce((n, r) => n + r.party_size, 1);
          return (
            <section key={e.id} className="card">
              <div className="flex items-center gap-3.5 border-b border-line p-4 sm:p-5">
                <EventGlyph e={e} size={44} />
                <div className="min-w-0 flex-1">
                  <Link href={`/events/${e.id}`} className="block truncate font-display text-lg font-bold hover:text-brand-700">{e.title}</Link>
                  <p className="flex flex-wrap items-center gap-2 text-sm text-ink-muted">
                    {e.visibility === "private" && <PrivateBadge />}
                    <LocalTime iso={e.starts_at} mode="day" />, <TimeRange start={e.starts_at} end={e.ends_at} /> · {headcount}{e.capacity ? ` of ${e.capacity}` : ""} going
                  </p>
                </div>
              </div>
              {e.visibility === "private" ? (
                <div className="p-4 sm:p-5">
                  <h3 className="text-sm font-semibold text-ink-soft">Waiting for you ({pending.length})</h3>
                  {pending.length ? (
                    <ul className="mt-2 divide-y divide-line">
                      {pending.map((r) => (
                        <li key={r.user_id} className="flex flex-wrap items-center gap-3 py-3">
                          <span className="grid h-9 w-9 flex-none place-items-center rounded-full bg-brand-50 text-sm font-bold text-brand-700">{r.profiles.display_name.slice(0, 1)}</span>
                          <div className="min-w-0 flex-1">
                            <p className="font-semibold">{r.profiles.display_name}{r.party_size > 1 && <span className="font-normal text-ink-muted"> +{r.party_size - 1}</span>}</p>
                            <p className="text-sm text-ink-muted">{r.arrive_at ? <>Arriving ~<LocalTime iso={r.arrive_at} /></> : "Arrival time not set"}</p>
                            {r.note && <p className="mt-0.5 text-sm text-ink-soft">&ldquo;{r.note}&rdquo;</p>}
                          </div>
                          <RequestActions eventId={e.id} userId={r.user_id} />
                        </li>
                      ))}
                    </ul>
                  ) : <p className="mt-1 text-sm text-ink-muted">No requests waiting.</p>}
                  {mine.some((r) => r.status !== "requested") && (
                    <>
                      <h3 className="mt-5 text-sm font-semibold text-ink-soft">Decided</h3>
                      <ul className="mt-2 flex flex-wrap gap-2">
                        {mine.filter((r) => r.status !== "requested").map((r) => (
                          <li key={r.user_id} className="flex items-center gap-2 rounded-full bg-canvas py-1 pl-3 pr-1.5 text-sm">
                            {r.profiles.display_name}{r.arrive_at && <span className="text-ink-muted">· <LocalTime iso={r.arrive_at} /></span>}
                            <ReservationPill status={r.status} />
                          </li>
                        ))}
                      </ul>
                    </>
                  )}
                </div>
              ) : (
                <p className="p-4 text-sm text-ink-muted sm:p-5">Public event: anyone can reserve without approval. {plural(guests.length)}</p>
              )}
            </section>
          );
        })}
      </div>
    </>
  );
}

function plural(n: number) {
  return n === 1 ? "1 reservation so far." : `${n} reservations so far.`;
}
