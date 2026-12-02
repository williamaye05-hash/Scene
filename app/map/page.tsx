import type { Metadata } from "next";
import { MapLoader } from "@/components/MapLoader";

export const metadata: Metadata = { title: "Map" };

export default function MapPage() {
  return <MapLoader />;
}
