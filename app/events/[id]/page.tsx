import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { CATEGORIES } from "@/lib/categories";
import { eventIcon } from "@/lib/eventIcons";
import { isBig, plural, statusOf } from "@/lib/events";
import type { FeedEvent, Reservation } from "@/lib/types";
import { CategoryBadge, PrivateBadge, StatusPill } from "@/components/bits";
import { Icon } from "@/components/Icon";
import { LocalTime, TimeRange } from "@/components/LocalTime";
import { ReservePanel } from "@/components/ReservePanel";
import { VideoSection, type Clip } from "@/components/VideoSection";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function load(id: string) {
  if (!UUID.test(id)) return null;
  const supabase = await createClient();
  const { data } = await supabase.rpc("event_feed", { only_id: id });
  return { supabase, event: (data?.[0] ?? null) as FeedEvent | null };
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const r = await load((await params).id);
  return { title: r?.event?.title ?? "Event" };
}

export default async function EventPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const r = await load(id);
  if (!r?.event) notFound();
  const { supabase, event: e } = r;

  const { data: { user } } = await supabase.auth.getUser();
  const [{ data: location }, { data: guests }, { data: mine }, { data: vids }] = await Promise.all([
    supabase.from("event_locations").select("address, lat, lng").eq("event_id", id).maybeSingle(),
    supabase.rpc("event_guests", { eid: id }),
    user ? supabase.from("reservations").select("*").eq("event_id", id).eq("user_id", user.id).maybeSingle() : Promise.resolve({ data: null }),
    supabase.from("videos").select("id, caption, created_at, storage_path, user_id, profiles(display_name)").eq("event_id", id).order("created_at", { ascending: false }).limit(60),
  ]);

  let clips: Clip[] = [];
  if (vids?.length) {
    const { data: signed } = await supabase.storage.from("event-videos").createSignedUrls(vids.map((v) => v.storage_path), 3600);
    clips = vids.map((v, i) => ({
      id: v.id, caption: v.caption, created_at: v.created_at, user_id: v.user_id,
      by: (v.profiles as unknown as { display_name: string } | null)?.display_name ?? "Someone",
      url: signed?.[i]?.signedUrl ?? null,
    }));
  }

  const c = CATEGORIES[e.category];
  const pic = eventIcon(e);
  const status = statusOf(e);
  const isHost = user?.id === e.host_id;
  const canSee = !!location;
  const reservation = (mine ?? null) as Reservation | null;
  const accepted = (guests ?? []).filter((g: { status: string }) => g.status === "going" || g.status === "approved");
  const canPost = !!user && canSee && status !== "ended";

  return (
    <article>
      <Link href="/" className="mb-5 inline-flex items-center gap-1 text-sm font-medium text-ink-muted hover:text-ink"><Icon name="back" size={16} /> Back</Link>

      <header className="relative overflow-hidden rounded-2xl border border-line p-6 sm:p-8" style={{ background: c.bg }}>
        <div aria-hidden className="pointer-events-none absolute inset-0" style={{ backgroundImage: `radial-gradient(${c.pin}22 1.2px, transparent 1.2px)`, backgroundSize: "16px 16px" }} />
        <span aria-hidden className="absolute right-6 top-6 hidden h-24 w-24 place-items-center rounded-3xl bg-white shadow-lift sm:grid" style={{ color: c.fg }}>
          <Icon path={pic.path} size={48} stroke={1.7} />
        </span>
        <div className="relative flex flex-wrap gap-2">
          <StatusPill e={e} status={status} />
          <CategoryBadge category={e.category} />
          {e.visibility === "private" ? <PrivateBadge /> : <span className="rounded-md bg-white/70 px-2 py-0.5 text-xs font-semibold text-ink-soft">Public</span>}
          {isBig(e) && <span className="rounded-md bg-white/70 px-2 py-0.5 text-xs font-semibold text-ink-soft">Top event</span>}
        </div>
        <h1 className="relative mt-4 max-w-3xl sm:pr-32 text-3xl font-extrabold sm:text-[40px] sm:leading-[1.1]">{e.title}</h1>
        <div className="relative mt-4 flex flex-wrap gap-x-6 gap-y-2 text-[15px] text-ink-soft">
          <span className="flex items-center gap-2"><Icon name="calendar" size={17} /><TimeRange start={e.starts_at} end={e.ends_at} withDay /></span>
          <span className="flex items-center gap-2"><Icon name="pin" size={17} />{e.area_name}</span>
          <span className="flex items-center gap-2"><Icon name="users" size={17} />Hosted by {e.host_name}</span>
        </div>
      </header>

      <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
        <aside className="lg:sticky lg:top-24 lg:order-2">
          <ReservePanel event={e} reservation={reservation} isHost={isHost} signedIn={!!user} status={status} />
        </aside>

        <div className="flex min-w-0 flex-col gap-10">
          <VideoSection eventId={e.id} clips={clips} canPost={canPost} signedIn={!!user} userId={user?.id ?? null}
            emptyText={!canSee ? "Videos from this private event are visible once the host accepts you." : status === "soon" ? "No videos yet. Clips show up here once people arrive and start posting." : "No videos yet. Be the first to post one."} />

          <section>
            <h2 className="text-xl font-bold">About</h2>
            <p className="mt-2 max-w-prose whitespace-pre-line leading-relaxed text-ink-soft">{e.description || "The host hasn’t added a description."}</p>
          </section>

          <section>
            <h2 className="text-xl font-bold">Who can come</h2>
            <ul className="mt-3 flex flex-col gap-2.5">
              {(e.rules.length ? e.rules : ["Everyone is welcome"]).map((w) => (
                <li key={w} className="flex gap-3 text-ink-soft"><Icon name="check" size={18} stroke={2.4} className="mt-0.5 flex-none text-ok-600" />{w}</li>
              ))}
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-bold">Type of event</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              <Link href={`/?q=${encodeURIComponent(c.label.toLowerCase())}`} className="chip"><span className="h-2.5 w-2.5 rounded-full" style={{ background: c.pin }} />{c.label}</Link>
              {e.tags.map((t) => <Link key={t} href={`/?q=${encodeURIComponent(t)}`} className="chip">{t}</Link>)}
            </div>
          </section>

          <section>
            <h2 className="text-xl font-bold">Location and who&rsquo;s going</h2>
            {canSee ? (
              <>
                <div className="mt-3 flex items-start gap-3">
                  <span className="grid h-10 w-10 flex-none place-items-center rounded-lg bg-canvas text-ink-soft"><Icon name="pin" size={19} /></span>
                  <div><p className="font-semibold">{location!.address}</p><p className="text-sm text-ink-muted">{e.area_name}</p>
                    <a className="text-sm font-semibold text-brand-700" target="_blank" rel="noreferrer"
                      href={`https://www.google.com/maps/dir/?api=1&destination=${location!.lat},${location!.lng}`}>Get directions</a></div>
                </div>
                <div className="mt-5 flex flex-wrap gap-2">
                  <span className="inline-flex items-center gap-2 rounded-full bg-brand-50 py-1 pl-1 pr-3 text-sm font-medium text-brand-700">
                    <span className="grid h-6 w-6 place-items-center rounded-full bg-brand-600 text-[11px] font-bold text-white">{e.host_name.slice(0, 1)}</span>{e.host_name} · host</span>
                  {accepted.slice(0, 24).map((g: { user_id: string; display_name: string; party_size: number }) => (
                    <span key={g.user_id} className="inline-flex items-center gap-2 rounded-full bg-canvas py-1 pl-1 pr-3 text-sm font-medium text-ink-soft">
                      <span className="grid h-6 w-6 place-items-center rounded-full bg-white text-[11px] font-bold ring-1 ring-line">{g.display_name.slice(0, 1)}</span>
                      {g.user_id === user?.id ? "You" : g.display_name}{g.party_size > 1 ? ` +${g.party_size - 1}` : ""}
                    </span>
                  ))}
                  {accepted.length > 24 && <span className="rounded-full bg-canvas px-3 py-1 text-sm text-ink-muted">+{accepted.length - 24} more</span>}
                </div>
              </>
            ) : (
              <div className="mt-3 flex gap-3 rounded-xl border border-line bg-canvas p-4">
                <span className="grid h-10 w-10 flex-none place-items-center rounded-full bg-ink text-white"><Icon name="lock" size={17} stroke={2.4} /></span>
                <div><p className="font-semibold">Hidden until the host accepts you</p>
                  <p className="text-sm text-ink-muted">This is a private event in {e.area_name}. Once {e.host_name} accepts your request, you&rsquo;ll see the exact address and the {plural(e.going_count, "person", "people")} going.</p></div>
              </div>
            )}
          </section>
          <p className="text-xs text-ink-faint">Posted by {e.host_name} · ends <LocalTime iso={e.ends_at} /></p>
        </div>
      </div>
    </article>
  );
}
