"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { plural, type Status } from "@/lib/events";
import type { FeedEvent, Reservation } from "@/lib/types";
import { Icon } from "./Icon";
import { LocalTime } from "./LocalTime";

const HALF_HOUR = 30 * 60 * 1000;

export function ReservePanel({ event: e, reservation: r, isHost, signedIn, status }: {
  event: FeedEvent; reservation: Reservation | null; isHost: boolean; signedIn: boolean; status: Status;
}) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();
  const priv = e.visibility === "private";
  const spotsLeft = e.capacity ? Math.max(0, e.capacity - e.going_count) : null;

  async function cancel() {
    setBusy(true); setError(null);
    const { error } = await createClient().from("reservations").delete().eq("event_id", e.id).eq("user_id", r!.user_id);
    setBusy(false);
    if (error) return setError(error.message);
    router.refresh();
  }

  let body: React.ReactNode;
  if (isHost) {
    body = (<>
      <Box tone="ok" title="You’re hosting this event">Review who asked to join and post updates from the event.</Box>
      <Link href="/host" className="btn-primary w-full">Review requests</Link>
    </>);
  } else if (status === "ended") {
    body = <Box tone="muted" title="This event has ended">Reservations are closed.</Box>;
  } else if (!r) {
    body = (<>
      {signedIn
        ? <button type="button" className="btn-primary w-full py-3" onClick={() => setOpen(true)} disabled={spotsLeft === 0}>{spotsLeft === 0 ? "This event is full" : priv ? "Request to join" : "Reserve a spot"}</button>
        : <Link href={`/login?next=/events/${e.id}`} className="btn-primary w-full py-3">Sign in to {priv ? "request to join" : "reserve"}</Link>}
      <p className="mt-2 text-sm text-ink-muted">{priv
        ? "Tell the host roughly when you’ll arrive. The address and guest list unlock if they accept."
        : "Free to reserve. Pick roughly when you’ll show up so the host can plan."}</p>
    </>);
  } else {
    const when = r.arrive_at ? <>arriving around <LocalTime iso={r.arrive_at} /></> : <>arrival time not set</>;
    const party = r.party_size > 1 ? ` · party of ${r.party_size}` : "";
    body = (<>
      {r.status === "going" && <Box tone="ok" title="You’re going">{when}{party}</Box>}
      {r.status === "approved" && <Box tone="ok" title={`${e.host_name} accepted you`}>{when}{party}. The address and guest list are below.</Box>}
      {r.status === "requested" && <Box tone="wait" title={`Request sent to ${e.host_name}`}>{when}{party}. You&rsquo;ll see the address once they accept.</Box>}
      {r.status === "declined" && <Box tone="muted" title="The host declined this request">Private events can fill up. Try another one nearby.</Box>}
      <div className="flex gap-2">
        {r.status !== "declined" && <button type="button" className="btn-secondary flex-1" onClick={() => setOpen(true)}>Change time</button>}
        {r.status !== "declined" && <button type="button" className="btn-quiet flex-1" disabled={busy} onClick={cancel}>{r.status === "requested" ? "Withdraw" : "Cancel"}</button>}
      </div>
    </>);
  }

  return (
    <div className="card p-5">
      <div className="mb-4 flex gap-6">
        <Stat value={e.going_count.toLocaleString()} label="going" />
        {spotsLeft !== null && <Stat value={spotsLeft.toLocaleString()} label="spots left" />}
        <Stat value={String(e.video_count)} label={e.video_count === 1 ? "video" : "videos"} />
      </div>
      {e.capacity && (
        <div className="mb-4 h-1.5 overflow-hidden rounded-full bg-canvas" aria-hidden>
          <div className="h-full rounded-full bg-brand-500" style={{ width: `${Math.min(100, (e.going_count / e.capacity) * 100)}%` }} />
        </div>
      )}
      {body}
      {error && <p role="alert" className="mt-3 rounded-lg bg-live-50 px-3 py-2 text-sm text-live-700">{error}</p>}
      {open && <ReserveDialog e={e} r={r} onClose={() => setOpen(false)} />}
    </div>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return <div><div className="font-display text-2xl font-bold tabular-nums">{value}</div><div className="text-xs text-ink-muted">{label}</div></div>;
}

function Box({ tone, title, children }: { tone: "ok" | "wait" | "muted"; title: string; children: React.ReactNode }) {
  const cls = tone === "ok" ? "bg-ok-50 text-ok-700" : tone === "wait" ? "bg-wait-50 text-wait-700" : "bg-canvas text-ink-soft";
  return <div className={`mb-3 rounded-lg px-4 py-3 text-sm ${cls}`}><p className="font-semibold">{title}</p><p className="text-ink-soft">{children}</p></div>;
}

function ReserveDialog({ e, r, onClose }: { e: FeedEvent; r: Reservation | null; onClose: () => void }) {
  const router = useRouter();
  const priv = e.visibility === "private";
  const slots = useMemo(() => {
    const start = Math.max(new Date(e.starts_at).getTime(), Date.now());
    const first = Math.ceil(start / HALF_HOUR) * HALF_HOUR;
    const end = new Date(e.ends_at).getTime();
    const out: string[] = [];
    for (let t = first; t < end && out.length < 48; t += HALF_HOUR) out.push(new Date(t).toISOString());
    return out;
  }, [e.starts_at, e.ends_at]);
  const [arrive, setArrive] = useState<string | null | undefined>(r ? r.arrive_at : undefined);
  const [party, setParty] = useState(r?.party_size ?? 1);
  const [note, setNote] = useState(r?.note ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => ev.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = ""; };
  }, [onClose]);

  async function submit(ev: React.FormEvent) {
    ev.preventDefault();
    if (arrive === undefined) return;
    setBusy(true); setError(null);
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setBusy(false); return setError("Your session expired. Sign in again."); }
    const { error } = await supabase.from("reservations").upsert({
      event_id: e.id, user_id: user.id, arrive_at: arrive, party_size: party, note: priv ? note.trim() : "",
    });
    setBusy(false);
    if (error) return setError(error.message);
    onClose();
    router.refresh();
  }

  return (
    <div className="fixed inset-0 z-[2000] flex items-end justify-center bg-ink/40 sm:items-center" onClick={(ev) => ev.target === ev.currentTarget && onClose()}>
      <form onSubmit={submit} role="dialog" aria-modal="true" aria-labelledby="rs-title"
        className="max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-t-2xl bg-white p-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] shadow-pop sm:rounded-2xl">
        <div className="flex items-start justify-between gap-4">
          <div><h2 id="rs-title" className="text-xl font-bold">{priv ? "Request to join" : "Reserve a spot"}</h2>
            <p className="mt-0.5 text-sm text-ink-muted">{e.title}</p></div>
          <button type="button" onClick={onClose} aria-label="Close" className="grid h-9 w-9 place-items-center rounded-full hover:bg-canvas"><Icon name="close" size={18} /></button>
        </div>

        <fieldset className="mt-6">
          <legend className="label">About what time will you show up?</legend>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            {slots.map((s) => (
              <button key={s} type="button" aria-pressed={arrive === s} onClick={() => setArrive(s)}
                className={`chip justify-center tabular-nums ${arrive === s ? "chip-on" : ""}`}><LocalTime iso={s} /></button>
            ))}
            <button type="button" aria-pressed={arrive === null} onClick={() => setArrive(null)} className={`chip justify-center ${arrive === null ? "chip-on" : ""}`}>Not sure</button>
          </div>
        </fieldset>

        <div className="mt-6">
          <span className="label">How many people, including you?</span>
          <div className="inline-flex items-center gap-4 rounded-lg border border-line-strong p-1">
            <button type="button" aria-label="Fewer people" onClick={() => setParty(Math.max(1, party - 1))} className="grid h-9 w-9 place-items-center rounded-md hover:bg-canvas"><Icon name="minus" size={16} /></button>
            <output className="min-w-5 text-center font-semibold tabular-nums" aria-live="polite">{party}</output>
            <button type="button" aria-label="More people" onClick={() => setParty(Math.min(8, party + 1))} className="grid h-9 w-9 place-items-center rounded-md hover:bg-canvas"><Icon name="plus" size={16} /></button>
          </div>
        </div>

        {priv && (
          <div className="mt-6">
            <label htmlFor="rs-note" className="label">Note to {e.host_name} <span className="font-normal text-ink-faint">(optional)</span></label>
            <textarea id="rs-note" value={note} onChange={(ev) => setNote(ev.target.value)} maxLength={300} rows={3} className="input" placeholder="Who you are, who invited you…" />
            <p className="mt-1.5 text-xs text-ink-muted">The host sees your name, arrival time, party size and this note. The address and guest list unlock only if they accept.</p>
          </div>
        )}

        {error && <p role="alert" className="mt-4 rounded-lg bg-live-50 px-3 py-2 text-sm text-live-700">{error}</p>}
        <button className="btn-primary mt-6 w-full py-3" disabled={busy || arrive === undefined}>
          {busy ? "Saving…" : r ? "Save changes" : priv ? "Send request" : `Confirm ${plural(party, "spot")}`}
        </button>
      </form>
    </div>
  );
}
