import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { QUICK_SEARCHES } from "@/lib/categories";
import { CITY_NAME, isBig, score, statusOf } from "@/lib/events";
import type { FeedEvent } from "@/lib/types";
import { EmptyState, EventCard, EventRow } from "@/components/bits";
import { Icon } from "@/components/Icon";

export const dynamic = "force-dynamic";

export default async function Home({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q = "" } = await searchParams;
  const query = q.trim().slice(0, 80);
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("event_feed", { q: query || null });
  const events = (data ?? []) as FeedEvent[];
  const now = Date.now();

  return (
    <>
      <section className="pb-2">
        <p className="eyebrow">{CITY_NAME}</p>
        <h1 className="mt-2 text-3xl font-extrabold sm:text-[40px] sm:leading-[1.1]">What&rsquo;s happening around you</h1>
        <p className="mt-2 max-w-xl text-ink-muted">Public events anyone can join, and private ones you can ask the host to get into.</p>
        <form action="/" role="search" className="mt-6 flex max-w-2xl items-center gap-2 rounded-xl border border-line-strong bg-white p-1.5 pl-4 shadow-card focus-within:border-brand-500 focus-within:ring-4 focus-within:ring-brand-100">
          <Icon name="search" size={20} className="text-ink-faint" />
          <input name="q" defaultValue={query} type="search" placeholder="Search sports, volleyball, music, coffee…" aria-label="Search events"
            className="min-w-0 flex-1 bg-transparent py-2 text-[16px] outline-none placeholder:text-ink-faint" />
          <button className="btn-primary">Search</button>
        </form>
        <div className="mt-4 flex flex-wrap gap-2" aria-label="Quick searches">
          {QUICK_SEARCHES.map((k) => (
            <Link key={k} href={query.toLowerCase() === k ? "/" : `/?q=${encodeURIComponent(k)}`}
              className={`chip ${query.toLowerCase() === k ? "chip-on" : ""}`}>{k}</Link>
          ))}
        </div>
      </section>

      {error && <div className="mt-8"><EmptyState>Couldn&rsquo;t load events right now. Refresh to try again.</EmptyState></div>}

      {query ? (
        <section className="mt-10">
          <h2 className="mb-4 text-xl font-bold">{events.length} {events.length === 1 ? "event" : "events"} for &ldquo;{query}&rdquo;</h2>
          {events.length ? (
            <div className="card overflow-hidden">{[...events].sort((a, b) => score(b, now) - score(a, now)).map((e) => <EventRow key={e.id} e={e} />)}</div>
          ) : (
            <EmptyState>Nothing matches &ldquo;{query}&rdquo; right now. Try a broader word like &ldquo;sports&rdquo; or &ldquo;music&rdquo;.</EmptyState>
          )}
        </section>
      ) : (
        <Sections events={events} now={now} />
      )}
    </>
  );
}

function Sections({ events, now }: { events: FeedEvent[]; now: number }) {
  const top = events.filter((e) => e.visibility === "public").sort((a, b) => score(b, now) - score(a, now)).slice(0, 6);
  const live = events.filter((e) => statusOf(e, now) === "live")
    .sort((a, b) => (b.latest_video_at ?? "").localeCompare(a.latest_video_at ?? ""));
  const later = events.filter((e) => statusOf(e, now) === "soon" && !isBig(e))
    .sort((a, b) => a.starts_at.localeCompare(b.starts_at));

  if (!events.length) return <div className="mt-10"><EmptyState>No events posted yet. <Link className="font-semibold text-brand-700" href="/events/new">Post the first one</Link>.</EmptyState></div>;

  return (
    <>
      <section className="mt-12">
        <div className="mb-4 flex items-end justify-between gap-4">
          <h2 className="text-xl font-bold">Top public events</h2>
          <span className="text-sm text-ink-muted">Ranked by people going and videos posted</span>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{top.map((e, i) => <EventCard key={e.id} e={e} rank={i + 1} />)}</div>
      </section>
      <div className="mt-12 grid grid-cols-1 gap-10 lg:grid-cols-2">
        <section className="min-w-0">
          <div className="mb-4 flex items-end justify-between"><h2 className="text-xl font-bold">Live right now</h2><Link href="/map" className="text-sm font-semibold text-brand-700">See on map</Link></div>
          {live.length ? <div className="card overflow-hidden">{live.map((e) => <EventRow key={e.id} e={e} />)}</div> : <EmptyState>Nothing is live yet.</EmptyState>}
        </section>
        <section className="min-w-0">
          <div className="mb-4"><h2 className="text-xl font-bold">Smaller events coming up</h2></div>
          {later.length ? <div className="card overflow-hidden">{later.map((e) => <EventRow key={e.id} e={e} />)}</div> : <EmptyState>Nothing else scheduled yet.</EmptyState>}
        </section>
      </div>
    </>
  );
}
