// Map background.
// Default: OpenFreeMap "Positron", a light gray vector style. Free, no key, allowed for production use.
// Override with NEXT_PUBLIC_MAP_STYLE_URL (another MapLibre style) or NEXT_PUBLIC_MAP_TILE_URL (raster tiles).
export const STYLE_URL = process.env.NEXT_PUBLIC_MAP_STYLE_URL || "https://tiles.openfreemap.org/styles/positron";
export const TILE_URL = process.env.NEXT_PUBLIC_MAP_TILE_URL || "";
export const ATTRIBUTION =
  process.env.NEXT_PUBLIC_MAP_ATTRIBUTION ||
  '<a href="https://openfreemap.org" target="_blank" rel="noreferrer">OpenFreeMap</a> &copy; <a href="https://www.openmaptiles.org/" target="_blank" rel="noreferrer">OpenMapTiles</a> Data from <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a>';
