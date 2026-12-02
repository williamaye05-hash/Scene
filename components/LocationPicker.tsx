"use client";
import L from "leaflet";
import { MapContainer, Marker, TileLayer, useMapEvents } from "react-leaflet";
import { CITY_CENTER } from "@/lib/events";

const icon = L.divIcon({
  className: "scene-pin",
  html: '<div style="transform:translate(-50%,-100%)"><svg width="30" height="38" viewBox="0 0 24 30"><path d="M12 29s-10-9.2-10-17a10 10 0 0 1 20 0c0 7.8-10 17-10 17z" fill="#2E5BDB" stroke="#fff" stroke-width="2"/><circle cx="12" cy="12" r="3.5" fill="#fff"/></svg></div>',
  iconSize: [0, 0],
});

function Clicks({ onPick }: { onPick: (p: [number, number]) => void }) {
  useMapEvents({ click: (e) => onPick([e.latlng.lat, e.latlng.lng]) });
  return null;
}

export default function LocationPicker({ value, onPick }: { value: [number, number] | null; onPick: (p: [number, number]) => void }) {
  return (
    <MapContainer center={value ?? CITY_CENTER} zoom={13} className="h-64 w-full">
      <TileLayer url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>' />
      <Clicks onPick={onPick} />
      {value && <Marker position={value} icon={icon} draggable eventHandlers={{ dragend: (e) => { const p = e.target.getLatLng(); onPick([p.lat, p.lng]); } }} />}
    </MapContainer>
  );
}
