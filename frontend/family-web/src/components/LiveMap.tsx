import { useEffect } from 'react';
import { MapContainer, Marker, TileLayer, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

/**
 * OpenStreetMap tiles via react-leaflet — no API key, no billing account.
 *
 * Leaflet's default marker icons are resolved as relative asset URLs, which
 * breaks under Vite's bundler. Using an inline SVG divIcon sidesteps the whole
 * problem and lets the marker match the app's palette.
 */

const caretakerIcon = L.divIcon({
  className: '',
  html: `
    <div style="position:relative;width:34px;height:34px;">
      <span style="position:absolute;inset:0;border-radius:50%;background:rgba(15,100,102,0.22);animation:ping 2s cubic-bezier(0,0,0.2,1) infinite;"></span>
      <span style="position:absolute;inset:6px;border-radius:50%;background:#0f6466;border:3px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,0.3);"></span>
    </div>
    <style>@keyframes ping{75%,100%{transform:scale(1.9);opacity:0}}</style>
  `,
  iconSize: [34, 34],
  iconAnchor: [17, 17],
});

const homeIcon = L.divIcon({
  className: '',
  html: `
    <div style="width:26px;height:26px;border-radius:50%;background:#c2673f;border:3px solid #fff;
                box-shadow:0 2px 8px rgba(0,0,0,0.3);display:grid;place-items:center;">
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#fff"
           stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
        <path d="m3 10 9-7 9 7v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
      </svg>
    </div>
  `,
  iconSize: [26, 26],
  iconAnchor: [13, 13],
});

/** Keeps the caretaker marker in view as pings arrive, without re-mounting. */
function Recenter({ lat, lng }: { lat: number; lng: number }) {
  const map = useMap();
  useEffect(() => {
    map.setView([lat, lng], map.getZoom(), { animate: true });
  }, [lat, lng, map]);
  return null;
}

interface LiveMapProps {
  caretaker: { latitude: number; longitude: number } | null;
  home?: { latitude: number; longitude: number } | null;
  height?: number;
}

export function LiveMap({ caretaker, home, height = 280 }: LiveMapProps) {
  const centre = caretaker ?? home;
  if (!centre) return null;

  return (
    <div
      style={{
        height,
        borderRadius: 'var(--radius)',
        overflow: 'hidden',
        border: '1px solid var(--border)',
      }}
    >
      <MapContainer
        center={[centre.latitude, centre.longitude]}
        zoom={15}
        style={{ height: '100%', width: '100%' }}
        scrollWheelZoom={false}
        attributionControl={false}
      >
        <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />

        {home && <Marker position={[home.latitude, home.longitude]} icon={homeIcon} />}

        {caretaker && (
          <>
            <Marker position={[caretaker.latitude, caretaker.longitude]} icon={caretakerIcon} />
            <Recenter lat={caretaker.latitude} lng={caretaker.longitude} />
          </>
        )}
      </MapContainer>
    </div>
  );
}
