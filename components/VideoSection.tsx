"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { plural, timeAgo } from "@/lib/events";
import { EmptyState } from "./bits";
import { Icon } from "./Icon";

export type Clip = { id: string; caption: string; created_at: string; user_id: string; by: string; url: string | null };

const MAX_BYTES = 100 * 1024 * 1024;
const TYPES = ["video/mp4", "video/quicktime", "video/webm"];

export function VideoSection({ eventId, clips, canPost, signedIn, userId, emptyText }: {
  eventId: string; clips: Clip[]; canPost: boolean; signedIn: boolean; userId: string | null; emptyText: string;
}) {
  const [playing, setPlaying] = useState<number | null>(null);
  const [upload, setUpload] = useState<{ state: "idle" | "busy" | "error"; msg?: string }>({ state: "idle" });
  const input = useRef<HTMLInputElement>(null);
  const router = useRouter();

  async function onFile(file: File | undefined) {
    if (!file || !userId) return;
    if (!TYPES.includes(file.type)) return setUpload({ state: "error", msg: "Use an MP4, MOV or WebM video." });
    if (file.size > MAX_BYTES) return setUpload({ state: "error", msg: "Videos can be up to 100 MB." });
    setUpload({ state: "busy" });
    const supabase = createClient();
    const ext = file.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") || "mp4";
    const path = `${eventId}/${userId}/${crypto.randomUUID()}.${ext}`;
    const up = await supabase.storage.from("event-videos").upload(path, file, { contentType: file.type });
    if (up.error) return setUpload({ state: "error", msg: "Upload failed. You can post videos only while the event is on." });
    const caption = file.name.replace(/\.[^.]+$/, "").slice(0, 150);
    const { error } = await supabase.from("videos").insert({ event_id: eventId, storage_path: path, caption });
    if (error) {
      await supabase.storage.from("event-videos").remove([path]);
      return setUpload({ state: "error", msg: "Videos can be posted from 2 hours before the event until 2 hours after it ends." });
    }
    setUpload({ state: "idle" });
    if (input.current) input.current.value = "";
    router.refresh();
  }

  return (
    <section>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold">Videos from the event</h2>
          <p className="text-sm text-ink-muted">Posted by people who are there · newest first{clips.length ? ` · ${plural(clips.length, "clip")}` : ""}</p>
        </div>
        <div className="flex gap-2">
          {clips.length > 0 && <button type="button" className="btn-primary btn-sm" onClick={() => setPlaying(0)}><Icon name="play" size={14} /> Watch from latest</button>}
          {canPost && (
            <label className="btn-secondary btn-sm cursor-pointer has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand-500">
              <Icon name="upload" size={15} /> {upload.state === "busy" ? "Uploading…" : "Add your video"}
              <input ref={input} type="file" accept={TYPES.join(",")} className="sr-only" disabled={upload.state === "busy"} onChange={(ev) => onFile(ev.target.files?.[0])} />
            </label>
          )}
          {!signedIn && <a href={`/login?next=/events/${eventId}`} className="btn-secondary btn-sm"><Icon name="upload" size={15} /> Sign in to post</a>}
        </div>
      </div>
      {upload.state === "error" && <p role="alert" className="mt-3 rounded-lg bg-live-50 px-3 py-2 text-sm text-live-700">{upload.msg}</p>}

      {clips.length ? (
        <div className="mt-4 grid grid-cols-3 gap-2.5 sm:grid-cols-4">
          {clips.slice(0, 12).map((c, i) => (
            <button key={c.id} type="button" onClick={() => setPlaying(i)} aria-label={`Play video by ${c.by}, ${timeAgo(c.created_at)}`}
              className={`group relative overflow-hidden rounded-xl bg-ink text-left text-white ${i === 0 ? "col-span-2 row-span-2" : "aspect-[3/4]"}`}>
              {c.url && <video src={`${c.url}#t=0.1`} muted playsInline preload="metadata" className="absolute inset-0 h-full w-full object-cover opacity-90 transition group-hover:opacity-100" />}
              <span className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/0 to-black/0" />
              <span className="absolute left-1/2 top-1/2 grid h-10 w-10 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white/25 backdrop-blur-sm"><Icon name="play" size={16} /></span>
              {i === 0 && <span className="absolute left-2.5 top-2.5 rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-ink">Latest</span>}
              <span className="absolute inset-x-2.5 bottom-2.5 text-xs leading-tight">
                <b className="block truncate font-semibold">{c.by}</b>{timeAgo(c.created_at)}{i === 0 && c.caption ? ` · ${c.caption}` : ""}
              </span>
            </button>
          ))}
        </div>
      ) : (
        <div className="mt-4"><EmptyState>{emptyText}</EmptyState></div>
      )}
      {playing !== null && <Player clips={clips} start={playing} userId={userId} onClose={() => setPlaying(null)} />}
    </section>
  );
}

function Player({ clips, start, userId, onClose }: { clips: Clip[]; start: number; userId: string | null; onClose: () => void }) {
  const [i, setI] = useState(start);
  const [progress, setProgress] = useState(0);
  const [note, setNote] = useState<string | null>(null);
  const router = useRouter();
  const c = clips[i];
  const go = useCallback((d: number) => {
    setNote(null); setProgress(0);
    setI((cur) => { const n = cur + d; if (n >= clips.length) { onClose(); return cur; } return Math.max(0, n); });
  }, [clips.length, onClose]);

  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === "Escape") onClose();
      if (ev.key === "ArrowRight") go(1);
      if (ev.key === "ArrowLeft") go(-1);
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = ""; };
  }, [go, onClose]);

  async function report() {
    const { error } = await createClient().from("reports").insert({ video_id: c.id, reason: "Reported from the video player" });
    setNote(error ? "Sign in to report videos." : "Reported. Our team will review it.");
  }
  async function remove() {
    const supabase = createClient();
    const { data } = await supabase.from("videos").select("storage_path").eq("id", c.id).single();
    const { error } = await supabase.from("videos").delete().eq("id", c.id);
    if (error) return setNote("Couldn’t delete this video.");
    if (data) await supabase.storage.from("event-videos").remove([data.storage_path]);
    onClose(); router.refresh();
  }

  return (
    <div className="fixed inset-0 z-[2000] flex items-center justify-center bg-black" role="dialog" aria-modal="true" aria-label="Event videos">
      <div className="relative aspect-[9/16] h-[min(88dvh,780px)] max-w-full overflow-hidden bg-black sm:rounded-2xl">
        {c.url ? (
          <video key={c.id} src={c.url} autoPlay playsInline controls className="absolute inset-0 h-full w-full object-contain"
            onTimeUpdate={(ev) => { const v = ev.currentTarget; if (v.duration) setProgress(v.currentTime / v.duration); }}
            onEnded={() => go(1)} />
        ) : <p className="absolute inset-0 grid place-items-center text-sm text-white/70">This video is unavailable.</p>}
        <div className="absolute inset-x-3 top-3 z-10 flex gap-1">
          {clips.map((x, k) => (
            <span key={x.id} className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/30">
              <span className="block h-full bg-white" style={{ width: k < i ? "100%" : k === i ? `${progress * 100}%` : "0%" }} />
            </span>
          ))}
        </div>
        <div className="pointer-events-none absolute inset-x-4 top-7 z-10 text-sm text-white [text-shadow:0_1px_3px_rgba(0,0,0,.6)]">
          <b>{c.by}</b> · {timeAgo(c.created_at)}{i === 0 ? " · latest" : ""}
        </div>
        <button type="button" onClick={onClose} aria-label="Close videos" className="absolute right-3 top-6 z-20 grid h-9 w-9 place-items-center rounded-full bg-black/40 text-white"><Icon name="close" size={18} /></button>
        <div className="absolute inset-x-4 bottom-20 z-10 text-white [text-shadow:0_1px_4px_rgba(0,0,0,.7)]">
          {c.caption && <p className="font-semibold">{c.caption}</p>}
          <p className="text-xs text-white/80">{i + 1} of {clips.length}</p>
          {note && <p className="mt-2 inline-block rounded-md bg-black/60 px-2 py-1 text-xs">{note}</p>}
        </div>
        <div className="absolute bottom-[72px] right-3 z-20 flex gap-2">
          {c.user_id === userId
            ? <button type="button" onClick={remove} className="rounded-full bg-black/50 px-3 py-1.5 text-xs font-semibold text-white">Delete</button>
            : <button type="button" onClick={report} className="flex items-center gap-1 rounded-full bg-black/50 px-3 py-1.5 text-xs font-semibold text-white"><Icon name="flag" size={12} /> Report</button>}
        </div>
      </div>
      <button type="button" onClick={() => go(-1)} disabled={i === 0} aria-label="Newer video" className="absolute left-2 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white/15 text-white disabled:opacity-30 sm:left-6"><Icon name="chevronLeft" size={22} /></button>
      <button type="button" onClick={() => go(1)} aria-label="Older video" className="absolute right-2 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white/15 text-white sm:right-6"><Icon name="chevronRight" size={22} /></button>
    </div>
  );
}
