// Map background tiles. The default (OpenStreetMap) needs no key but is meant for light use.
// For real traffic, set NEXT_PUBLIC_MAP_TILE_URL to a provider such as MapTiler, e.g.
// https://api.maptiler.com/maps/dataviz/{z}/{x}/{y}.png?key=YOUR_KEY
export const TILE_URL = process.env.NEXT_PUBLIC_MAP_TILE_URL || "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
export const TILE_ATTRIBUTION =
  process.env.NEXT_PUBLIC_MAP_TILE_ATTRIBUTION ||
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';
// Soften the default OpenStreetMap colors so the event pins stand out.
export const TILE_CLASS = process.env.NEXT_PUBLIC_MAP_TILE_URL ? "" : "tiles-soft";
