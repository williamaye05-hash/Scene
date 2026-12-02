"use client";
import { useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { CATEGORIES, CATEGORY_KEYS } from "@/lib/categories";
import type { Category } from "@/lib/types";
import { suggestIcon } from "@/lib/eventIcons";
import { IconPicker } from "./IconPicker";

const LocationPicker = dynamic(() => import("./LocationPicker"), { ssr: false, loading: () => <div className="h-64 animate-pulse bg-canvas" /> });

const today = () => { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); };
const splitTags = (s: string) => s.split(",").map((t) => t.trim().toLowerCase()).filter(Boolean).slice(0, 12);
const lines = (s: string) => s.split("\n").map((x) => x.trim()).filter(Boolean).slice(0, 10);

export function NewEventForm() {
  const router = useRouter();
  const [visibility, setVisibility] = useState<"public" | "private">("public");
  const [point, setPoint] = useState<[number, number] | null>(null);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<Category>("sports");
  const [tagText, setTagText] = useState("");
  const [icon, setIcon] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    const f = new FormData(ev.currentTarget);
    if (!point) return setError("Tap the map to place your event.");
    const date = String(f.get("date"));
    const start = new Date(`${date}T${f.get("start")}`);
    const end = new Date(`${date}T${f.get("end")}`);
    if (end <= start) end.setDate(end.getDate() + 1); // runs past midnight
    if (end.getTime() < Date.now()) return setError("That time has already passed.");
    const cap = String(f.get("capacity") ?? "").trim();

    setBusy(true); setError(null);
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setBusy(false); return setError("Your session expired. Sign in again."); }
    const row = {
      host_id: user.id,
      title: title.trim(),
      category,
      icon: icon ?? suggestIcon({ title, tags: splitTags(tagText), category }).key,
      visibility,
      starts_at: start.toISOString(),
      ends_at: end.toISOString(),
      area_name: String(f.get("area")).trim(),
      lat: point[0], lng: point[1],
      description: String(f.get("description")).trim(),
      rules: lines(String(f.get("rules"))),
      tags: splitTags(tagText),
      capacity: cap ? Number(cap) : null,
    };
    let { data: event, error: e1 } = await supabase.from("events").insert(row).select("id").single();
    if (e1?.code === "PGRST204") {
      // Database not updated for pictures yet: save the event without one (it's picked automatically).
      const { icon: _skip, ...rest } = row; void _skip;
      ({ data: event, error: e1 } = await supabase.from("events").insert(rest).select("id").single());
    }
    if (e1 || !event) { setBusy(false); return setError(e1?.message ?? "Couldn’t post the event."); }
    const { error: e2 } = await supabase.from("event_locations").insert({ event_id: event.id, address: String(f.get("address")).trim(), lat: point[0], lng: point[1] });
    if (e2) {
      await supabase.from("events").delete().eq("id", event.id);
      setBusy(false); return setError(e2.message);
    }
    router.push(`/events/${event.id}`);
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="mt-8 flex flex-col gap-6">
      <div><label htmlFor="title" className="label">Event name</label>
        <input id="title" name="title" required minLength={3} maxLength={80} className="input" placeholder="Sunday pickup volleyball" value={title} onChange={(ev) => setTitle(ev.target.value)} /></div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div><label htmlFor="category" className="label">Type of event</label>
          <select id="category" name="category" className="input" value={category} onChange={(ev) => setCategory(ev.target.value as Category)}>
            {CATEGORY_KEYS.map((k) => <option key={k} value={k}>{CATEGORIES[k].label}</option>)}
          </select></div>
        <div><label htmlFor="capacity" className="label">Spots <span className="font-normal text-ink-faint">(optional)</span></label>
          <input id="capacity" name="capacity" type="number" min={1} max={100000} className="input" placeholder="No limit" /></div>
      </div>

      <IconPicker title={title} tags={splitTags(tagText)} category={category} value={icon} onChange={setIcon} />

      <fieldset>
        <legend className="label">Who can see the details?</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          {([["public", "Public", "Anyone can see the address and reserve a spot."], ["private", "Private", "People request to join. You approve each one."]] as const).map(([v, t, d]) => (
            <label key={v} className={`card cursor-pointer p-4 ${visibility === v ? "border-brand-500 ring-4 ring-brand-100" : ""}`}>
              <input type="radio" name="vis" value={v} checked={visibility === v} onChange={() => setVisibility(v)} className="sr-only" />
              <span className="block font-semibold">{t}</span><span className="text-sm text-ink-muted">{d}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-3">
        <div><label htmlFor="date" className="label">Date</label><input id="date" name="date" type="date" required defaultValue={today()} className="input" /></div>
        <div><label htmlFor="start" className="label">Starts</label><input id="start" name="start" type="time" required defaultValue="18:00" className="input" /></div>
        <div><label htmlFor="end" className="label">Ends</label><input id="end" name="end" type="time" required defaultValue="21:00" className="input" /></div>
      </div>

      <div>
        <span className="label">Location</span>
        <div className="overflow-hidden rounded-xl border border-line-strong"><LocationPicker value={point} onPick={setPoint} /></div>
        <p className="mt-1.5 text-xs text-ink-muted">{point ? "Drag the pin to adjust." : "Tap the map where it’s happening."}
          {visibility === "private" && " On the public map, private events only show an approximate area (about 500 m)."}</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label htmlFor="address" className="label">Address</label>
          <input id="address" name="address" required minLength={3} maxLength={200} className="input" placeholder="Street address or meeting spot" />
          <p className="mt-1.5 text-xs text-ink-muted">{visibility === "private" ? "Hidden until you accept someone." : "Shown to everyone."}</p></div>
        <div><label htmlFor="area" className="label">Neighborhood</label>
          <input id="area" name="area" required maxLength={60} className="input" placeholder="Pearl" /></div>
      </div>

      <div><label htmlFor="description" className="label">Description</label>
        <textarea id="description" name="description" rows={4} maxLength={2000} className="input" placeholder="What’s happening, what to bring" /></div>
      <div><label htmlFor="rules" className="label">Who can come</label>
        <textarea id="rules" name="rules" rows={3} className="input" placeholder={"One rule per line, for example:\n21+\nBring your own racket"} /></div>
      <div><label htmlFor="tags" className="label">Keywords</label>
        <input id="tags" name="tags" className="input" placeholder="volleyball, beach, pickup" value={tagText} onChange={(ev) => setTagText(ev.target.value)} />
        <p className="mt-1.5 text-xs text-ink-muted">Separate with commas. People find your event by searching these.</p></div>

      {error && <p role="alert" className="rounded-lg bg-live-50 px-3 py-2 text-sm text-live-700">{error}</p>}
      <button className="btn-primary py-3" disabled={busy}>{busy ? "Posting…" : "Post event"}</button>
    </form>
  );
}
