"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import L from "leaflet";
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from "react-leaflet";
import { createClient } from "@/lib/supabase/client";
import { CATEGORIES, CATEGORY_KEYS } from "@/lib/categories";
import { CITY_CENTER, CITY_ZOOM, isBig, plural, score, statusOf, timeAgo } from "@/lib/events";
import type { Category, FeedEvent } from "@/lib/types";
import { EventRow, StatusPill } from "./bits";
import { Icon, ICONS } from "./Icon";
import { TimeRange } from "./LocalTime";

const SHOW_SMALL_AT = 14; // zoom level where smaller events turn from dots into icons
const SHOW_LABELS_AT = 16;

const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

function pinIcon(e: FeedEvent, zoom: number, selected: boolean) {
  const c = CATEGORIES[e.category];
  const big = isBig(e);
  const live = statusOf(e) === "live";
  const dot = !big && zoom < SHOW_SMALL_AT;
  const size = big ? 48 : dot ? 12 : 32;
  const ring = selected ? "box-shadow:0 0 0 3px #fff,0 0 0 5px #101828" : "box-shadow:0 0 0 2.5px #fff,0 2px 6px rgba(16,24,40,.25)";
  const svg = dot ? "" : `<svg width="${Math.round(size * 0.5)}" height="${Math.round(size * 0.5)}" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${c.icon}</svg>`;
  const lock = e.visibility === "private" && !dot
    ? `<span style="position:absolute;right:-4px;bottom:-4px;width:16px;height:16px;border-radius:50%;background:#101828;color:#fff;display:grid;place-items:center;box-shadow:0 0 0 2px #fff"><svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round">${ICONS.lock}</svg></span>`
    : "";
  const showLabel = big || zoom >= SHOW_LABELS_AT;
  const label = showLabel
    ? `<span style="margin-top:6px;white-space:nowrap;max-width:200px;overflow:hidden;text-overflow:ellipsis;background:#fff;color:#101828;font:600 12px/1 var(--font-body),system-ui;padding:5px 9px;border-radius:999px;box-shadow:0 1px 3px rgba(16,24,40,.15)">${escapeHtml(e.title)}${big ? ` <span style="color:#667085;font-weight:500">${e.going_count.toLocaleString()}</span>` : ""}</span>`
    : "";
  const html = `<div style="display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-${size / 2}px);width:max-content">
    <span class="${live && !dot ? "pin-live" : ""}" style="--pin:${c.pin};position:relative;width:${size}px;height:${size}px;border-radius:50%;background:${c.pin};display:grid;place-items:center;${ring}">${svg}${lock}</span>${label}</div>`;
  return L.divIcon({ html, className: "scene-pin", iconSize: [0, 0], iconAnchor: [0, 0] });
}

function Tracker({ onChange }: { onChange: (zoom: number, bounds: L.LatLngBounds) => void }) {
  const map = useMapEvents({
    zoomend: () => onChange(map.getZoom(), map.getBounds()),
    moveend: () => onChange(map.getZoom(), map.getBounds()),
  });
  useEffect(() => { onChange(map.getZoom(), map.getBounds()); }, [map, onChange]);
  return null;
}

function FlyTo({ target }: { target: [number, number, number] | null }) {
  const map = useMap();
  useEffect(() => { if (target) map.flyTo([target[0], target[1]], target[2], { duration: 0.6 }); }, [map, target]);
  return null;
}

export function EventMap() {
  const [events, setEvents] = useState<FeedEvent[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [filter, setFilter] = useState<Category | "all">("all");
  const [view, setView] = useState<{ zoom: number; bounds: L.LatLngBounds | null }>({ zoom: CITY_ZOOM, bounds: null });
  const [selected, setSelected] = useState<string | null>(null);
  const [fly, setFly] = useState<[number, number, number] | null>(null);
  const [map, setMap] = useState<L.Map | null>(null);

  useEffect(() => {
    createClient().rpc("event_feed", {}).then(({ data, error }) => {
      if (error) setFailed(true);
      setEvents((data ?? []) as FeedEvent[]);
    });
  }, []);

  const shown = useMemo(() => (events ?? []).filter((e) => filter === "all" || e.category === filter), [events, filter]);
  const sel = shown.find((e) => e.id === selected) ?? null;
  const smallHidden = view.zoom < SHOW_SMALL_AT ? shown.filter((e) => !isBig(e)).length : 0;
  const inView = useMemo(() => shown
    .filter((e) => view.bounds?.contains([e.lat, e.lng]) && (isBig(e) || view.zoom >= SHOW_SMALL_AT))
    .sort((a, b) => Number(isBig(b)) - Number(isBig(a)) || score(b) - score(a)), [shown, view]);
  const onChange = useMemo(() => (zoom: number, bounds: L.LatLngBounds) => setView({ zoom, bounds }), []);

  return (
    <div>
      <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Filter by type">
        <button type="button" onClick={() => setFilter("all")} className={`chip ${filter === "all" ? "chip-on" : ""}`}>All types</button>
        {CATEGORY_KEYS.filter((k) => k !== "other").map((k) => (
          <button key={k} type="button" onClick={() => { setFilter(k); setSelected(null); }} className={`chip ${filter === k ? "chip-on" : ""}`}>
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: CATEGORIES[k].pin }} />{CATEGORIES[k].label}
          </button>
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div>
          <div className="relative h-[calc(100dvh-260px)] min-h-[420px] overflow-hidden rounded-xl border border-line md:h-[calc(100dvh-200px)]">
            <MapContainer center={CITY_CENTER} zoom={CITY_ZOOM} minZoom={10} maxZoom={19} className="h-full w-full" zoomControl={false} ref={setMap}>
              <TileLayer
                url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
              />
              <Tracker onChange={onChange} />
              <FlyTo target={fly} />
              {shown.map((e) => (
                <Marker key={`${e.id}-${view.zoom >= SHOW_SMALL_AT}-${view.zoom >= SHOW_LABELS_AT}-${selected === e.id}`}
                  position={[e.lat, e.lng]} icon={pinIcon(e, view.zoom, selected === e.id)}
                  zIndexOffset={isBig(e) ? 500 : selected === e.id ? 1000 : 0} title={e.title} keyboard
                  eventHandlers={{ click: () => { setSelected(e.id); if (!isBig(e) && view.zoom < SHOW_SMALL_AT) setFly([e.lat, e.lng, SHOW_SMALL_AT]); } }} />
              ))}
            </MapContainer>
            <div className="absolute right-3 top-3 z-[500] flex flex-col overflow-hidden rounded-lg border border-line bg-white shadow-lift">
              <button type="button" aria-label="Zoom in" onClick={() => map?.zoomIn()} className="grid h-9 w-9 place-items-center hover:bg-canvas"><Icon name="plus" size={16} /></button>
              <button type="button" aria-label="Zoom out" onClick={() => map?.zoomOut()} className="grid h-9 w-9 place-items-center border-t border-line hover:bg-canvas"><Icon name="minus" size={16} /></button>
            </div>
            {smallHidden > 0 && (
              <div className="pointer-events-none absolute left-3 top-3 z-[500] rounded-full bg-white px-3 py-1.5 text-xs font-medium text-ink-soft shadow-lift">
                Zoom in to see {plural(smallHidden, "smaller event")}
              </div>
            )}
            {sel && <Preview e={sel} onClose={() => setSelected(null)} />}
          </div>
          <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-ink-muted">
            <span className="flex items-center gap-1.5"><span className="h-4 w-4 rounded-full bg-ink-faint" /> Big public event, always shown</span>
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-ink-faint" /> Smaller event, zoom in to see it</span>
            <span className="flex items-center gap-1.5"><Icon name="lock" size={12} stroke={2.4} /> Private: approximate area until the host accepts you</span>
          </div>
        </div>
        <aside>
          <h2 className="mb-3 text-base font-bold">{events === null ? "Loading events…" : `${plural(inView.length, "event")} in this area`}</h2>
          {failed && <p className="mb-3 rounded-lg bg-live-50 px-3 py-2 text-sm text-live-700">Couldn&rsquo;t load events. Refresh to try again.</p>}
          <div className="card overflow-hidden lg:max-h-[calc(100dvh-240px)] lg:overflow-y-auto">
            {inView.length ? inView.map((e) => <EventRow key={e.id} e={e} />) : <p className="p-6 text-center text-sm text-ink-muted">Move or zoom the map to find events.</p>}
          </div>
        </aside>
      </div>
    </div>
  );
}

function Preview({ e, onClose }: { e: FeedEvent; onClose: () => void }) {
  const c = CATEGORIES[e.category];
  return (
    <div className="absolute inset-x-3 bottom-3 z-[600] max-w-md rounded-xl border border-line bg-white p-4 shadow-pop">
      <button type="button" onClick={onClose} aria-label="Close" className="absolute right-2 top-2 grid h-8 w-8 place-items-center rounded-full text-ink-muted hover:bg-canvas"><Icon name="close" size={16} /></button>
      <p className="eyebrow" style={{ color: c.fg }}>{c.label}{e.visibility === "private" ? " · Private" : ""}</p>
      <h3 className="mt-1 pr-8 text-lg font-bold">{e.title}</h3>
      <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-ink-muted"><StatusPill e={e} /> <TimeRange start={e.starts_at} end={e.ends_at} /> · {e.going_count.toLocaleString()} going</p>
      <p className="mt-1 flex items-center gap-1.5 text-sm text-ink-muted"><Icon name="video" size={14} />
        {e.video_count ? `${plural(e.video_count, "clip")} · latest ${timeAgo(e.latest_video_at!)}` : e.visibility === "private" ? "Videos visible after the host accepts you" : "No clips yet"}</p>
      <Link href={`/events/${e.id}`} className="btn-primary btn-sm mt-3">View event</Link>
    </div>
  );
}
