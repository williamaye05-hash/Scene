"use client";
import dynamic from "next/dynamic";

// Leaflet needs the browser, so the map only renders client-side.
export const MapLoader = dynamic(() => import("./EventMap").then((m) => m.EventMap), {
  ssr: false,
  loading: () => <div className="h-[calc(100dvh-220px)] min-h-[420px] animate-pulse rounded-xl bg-canvas" />,
});
