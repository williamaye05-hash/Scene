import Link from "next/link";
import { CATEGORIES } from "@/lib/categories";
import { eventIcon } from "@/lib/eventIcons";
import { isBig, plural, statusOf, timeAgo, type Status } from "@/lib/events";
import type { Category, FeedEvent, ReservationStatus } from "@/lib/types";
import { Icon } from "./Icon";
import { LocalTime, TimeRange } from "./LocalTime";

export function StatusPill({ e, status }: { e: Pick<FeedEvent, "starts_at" | "ends_at">; status?: Status }) {
  const s = status ?? statusOf(e);
  if (s === "live")
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-live-50 px-2 py-0.5 text-xs font-semibold text-live-700">
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-live-500" /> Live now
      </span>
    );
  if (s === "ended") return <span className="rounded-full bg-canvas px-2 py-0.5 text-xs font-semibold text-ink-muted">Ended</span>;
  return (
    <span className="rounded-full bg-canvas px-2 py-0.5 text-xs font-semibold text-ink-soft">
      Starts <LocalTime iso={e.starts_at} />
    </span>
  );
}

const RES: Record<ReservationStatus, [string, string]> = {
  going: ["Going", "bg-ok-50 text-ok-700"],
  approved: ["Approved", "bg-ok-50 text-ok-700"],
  requested: ["Requested", "bg-wait-50 text-wait-700"],
  declined: ["Declined", "bg-canvas text-ink-muted"],
};
export function ReservationPill({ status }: { status: ReservationStatus }) {
  const [t, c] = RES[status];
  return <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${c}`}>{t}</span>;
}

type IconSource = { category: Category; icon?: string | null; title?: string; tags?: string[] };

// The event's own picture (volleyball, food truck, dice…) on its type's color.
export function EventGlyph({ e, size = 40 }: { e: IconSource; size?: number }) {
  const c = CATEGORIES[e.category];
  const pic = eventIcon(e);
  return (
    <span className="grid flex-none place-items-center rounded-lg" style={{ width: size, height: size, background: c.bg, color: c.fg }} title={pic.label}>
      <Icon path={pic.path} size={Math.round(size * 0.5)} />
    </span>
  );
}

// Cover picture used on cards and in the post-an-event preview.
export function EventCover({ e, height = "h-32", children }: { e: IconSource; height?: string; children?: React.ReactNode }) {
  const c = CATEGORIES[e.category];
  const pic = eventIcon(e);
  return (
    <div className={`relative overflow-hidden ${height}`}
      style={{ background: c.bg, color: c.fg, backgroundImage: `radial-gradient(${c.pin}26 1.2px, transparent 1.2px)`, backgroundSize: "14px 14px" }}>
      <span className="absolute left-1/2 top-1/2 grid h-16 w-16 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-2xl bg-white shadow-lift" aria-hidden>
        <Icon path={pic.path} size={32} stroke={1.8} />
      </span>
      {children}
    </div>
  );
}

export function CategoryBadge({ category }: { category: Category }) {
  const c = CATEGORIES[category];
  return (
    <span className="inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-semibold" style={{ background: c.bg, color: c.fg }}>
      <Icon path={c.icon} size={13} /> {c.label}
    </span>
  );
}

export function PrivateBadge() {
  return (
    <span className="inline-flex items-center gap-1 rounded-md bg-canvas px-2 py-0.5 text-xs font-semibold text-ink-soft ring-1 ring-inset ring-line">
      <Icon name="lock" size={12} stroke={2.4} /> Private
    </span>
  );
}

export function EventCard({ e, rank }: { e: FeedEvent; rank?: number }) {
  const c = CATEGORIES[e.category];
  return (
    <Link href={`/events/${e.id}`} className="card group flex flex-col overflow-hidden transition-shadow hover:shadow-lift">
      <EventCover e={e}>
        <div className="absolute left-3 top-3 flex gap-1.5">
          <StatusPill e={e} />
          {isBig(e) && rank && rank <= 3 && <span className="rounded-full bg-white/80 px-2 py-0.5 text-xs font-semibold text-ink-soft">#{rank} today</span>}
        </div>
        <div className="absolute bottom-3 left-3 flex items-center gap-1.5 text-xs font-medium">
          <Icon name="video" size={14} />
          {e.video_count ? <>{plural(e.video_count, "clip")} · latest {timeAgo(e.latest_video_at!)}</> : "No clips yet"}
        </div>
      </EventCover>
      <div className="flex flex-1 flex-col gap-1 p-4">
        <span className="eyebrow" style={{ color: c.fg }}>{c.label}</span>
        <h3 className="text-[17px] font-bold leading-snug group-hover:text-brand-700">{e.title}</h3>
        <p className="mt-auto flex items-center gap-1.5 pt-1 text-sm text-ink-muted">
          <Icon name="clock" size={14} /> <TimeRange start={e.starts_at} end={e.ends_at} /> · {e.area_name}
        </p>
        <p className="flex items-center gap-1.5 text-sm text-ink-muted">
          <Icon name="users" size={14} /> {plural(e.going_count, "person", "people")} going
        </p>
      </div>
    </Link>
  );
}

export function EventRow({ e, right }: { e: FeedEvent; right?: React.ReactNode }) {
  return (
    <Link href={`/events/${e.id}`} className="flex items-center gap-3.5 border-t border-line px-4 py-3 first:border-t-0 hover:bg-canvas">
      <EventGlyph e={e} />
      <span className="min-w-0 flex-1">
        <span className="block truncate font-semibold">{e.title}</span>
        <span className="block truncate text-sm text-ink-muted">
          {e.visibility === "private" && <><Icon name="lock" size={12} stroke={2.4} className="-mt-0.5 mr-1 inline" />Private · </>}
          <LocalTime iso={e.starts_at} /> · {e.area_name} · {e.going_count.toLocaleString()} going
        </span>
      </span>
      <span className="flex flex-none flex-col items-end gap-1 text-xs text-ink-muted">
        {right ?? <StatusPill e={e} />}
        {e.video_count > 0 && <span className="flex items-center gap-1"><Icon name="video" size={12} />{e.video_count}</span>}
      </span>
    </Link>
  );
}

export function EmptyState({ children }: { children: React.ReactNode }) {
  return <div className="rounded-xl border border-dashed border-line-strong bg-canvas px-6 py-10 text-center text-sm text-ink-muted">{children}</div>;
}
