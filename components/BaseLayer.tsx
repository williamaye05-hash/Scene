"use client";
import { useEffect } from "react";
import L from "leaflet";
import { useMap } from "react-leaflet";
import { maplibreGL } from "@maplibre/maplibre-gl-leaflet";
import { ATTRIBUTION, STYLE_URL, TILE_URL } from "@/lib/map";

// Draws the map background under the Leaflet markers.
export function BaseLayer() {
  const map = useMap();
  useEffect(() => {
    const layer = TILE_URL
      ? L.tileLayer(TILE_URL, { attribution: ATTRIBUTION, maxZoom: 19 })
      : maplibreGL({ style: STYLE_URL, attributionControl: { customAttribution: ATTRIBUTION } });
    layer.addTo(map);
    return () => { map.removeLayer(layer); };
  }, [map]);
  return null;
}
