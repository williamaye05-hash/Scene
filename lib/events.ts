import type { FeedEvent } from "./types";

// An event counts as "big" (always shown large on the map) once this many people are going.
export const BIG_EVENT_MIN_GOING = Number(process.env.NEXT_PUBLIC_BIG_EVENT_MIN_GOING ?? 25);
export const CITY_NAME = process.env.NEXT_PUBLIC_CITY_NAME ?? "San Antonio";
export const CITY_CENTER: [number, number] = [
  Number(process.env.NEXT_PUBLIC_CITY_LAT ?? 29.4400),
  Number(process.env.NEXT_PUBLIC_CITY_LNG ?? -98.4900),
];

export const CITY_ZOOM = Number(process.env.NEXT_PUBLIC_CITY_ZOOM ?? 12);

export type Status = "live" | "soon" | "ended";

export function statusOf(e: Pick<FeedEvent, "starts_at" | "ends_at">, now = Date.now()): Status {
  if (new Date(e.ends_at).getTime() <= now) return "ended";
  if (new Date(e.starts_at).getTime() <= now) return "live";
  return "soon";
}

export function isBig(e: FeedEvent) {
  return e.visibility === "public" && e.going_count >= BIG_EVENT_MIN_GOING;
}

// Ranking for "Top public events": crowd, video activity, and whether it's on now.
export function score(e: FeedEvent, now = Date.now()) {
  const s = statusOf(e, now);
  return e.going_count + e.video_count * 8 + (s === "live" ? 40 : 0) - (s === "ended" ? 10000 : 0);
}

export function timeAgo(iso: string, now = Date.now()) {
  const m = Math.max(0, Math.round((now - new Date(iso).getTime()) / 60000));
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ${m % 60 ? `${m % 60}m ` : ""}ago`;
  return `${Math.floor(h / 24)}d ago`;
}

export function plural(n: number, one: string, many = one + "s") {
  return `${n.toLocaleString()} ${n === 1 ? one : many}`;
}
