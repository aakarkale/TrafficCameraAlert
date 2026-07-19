"use client";

import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Circle,
  MapContainer,
  Marker,
  Popup,
  TileLayer,
  useMap,
  useMapEvents,
} from "react-leaflet";
import { LocateFixed } from "lucide-react";
import { WARNING_RADIUS_M, type ActiveAlert } from "@/hooks/useAlerts";
import type { NearbyCamera } from "@/lib/schemas";

const DARK_TILES = "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png";
const ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>';

const US_CENTER: [number, number] = [39.8283, -98.5795];
const FOLLOW_ZOOM = 15;

const RED_LIGHT_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="8" y="2" width="8" height="20" rx="2"/><circle cx="12" cy="7" r="1.6" fill="white"/><circle cx="12" cy="12" r="1.6"/><circle cx="12" cy="17" r="1.6"/></svg>`;
const SPEED_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m12 14 4-4"/><path d="M3.34 19a10 10 0 1 1 17.32 0"/></svg>`;

function cameraIcon(type: NearbyCamera["type"]): L.DivIcon {
  return L.divIcon({
    className: "",
    html: `<div class="camera-marker camera-marker--${type}">${
      type === "red_light" ? RED_LIGHT_SVG : SPEED_SVG
    }</div>`,
    iconSize: [30, 30],
    iconAnchor: [15, 15],
    popupAnchor: [0, -16],
  });
}

const USER_ICON = L.divIcon({
  className: "",
  html: `<div class="user-marker"><div class="user-marker__ring"></div><div class="user-marker__dot"></div></div>`,
  iconSize: [18, 18],
  iconAnchor: [9, 9],
});

interface CameraMapProps {
  cameras: NearbyCamera[];
  position: { lat: number; lng: number } | null;
  accuracy: number | null;
  activeAlert: ActiveAlert | null;
}

/** Keeps the map glued to the user until they drag, then offers a recenter button. */
function FollowUser({
  position,
}: {
  position: { lat: number; lng: number } | null;
}) {
  const map = useMap();
  const [following, setFollowing] = useState(true);
  const hasCentered = useRef(false);

  useMapEvents({
    dragstart: () => setFollowing(false),
  });

  useEffect(() => {
    if (!position) return;
    if (!hasCentered.current) {
      hasCentered.current = true;
      map.setView([position.lat, position.lng], FOLLOW_ZOOM);
      return;
    }
    if (following) {
      map.panTo([position.lat, position.lng], { animate: true });
    }
  }, [position, following, map]);

  if (following || !position) return null;

  return (
    <button
      type="button"
      aria-label="Recenter on my location"
      onClick={() => {
        setFollowing(true);
        map.setView([position.lat, position.lng], FOLLOW_ZOOM, { animate: true });
      }}
      className="absolute right-4 bottom-40 z-[1000] grid h-12 w-12 place-items-center rounded-full bg-gray-900/90 text-blue-400 shadow-xl ring-1 ring-white/15 active:scale-95"
    >
      <LocateFixed className="h-6 w-6" />
    </button>
  );
}

export default function CameraMap({
  cameras,
  position,
  accuracy,
  activeAlert,
}: CameraMapProps) {
  const icons = useMemo(
    () => ({
      red_light: cameraIcon("red_light"),
      speed: cameraIcon("speed"),
    }),
    [],
  );

  return (
    <MapContainer
      center={position ? [position.lat, position.lng] : US_CENTER}
      zoom={position ? FOLLOW_ZOOM : 5}
      zoomControl={false}
      attributionControl={true}
      className="h-full w-full"
    >
      <TileLayer url={DARK_TILES} attribution={ATTRIBUTION} maxZoom={20} />

      {cameras.map((camera) => (
        <Marker
          key={camera.id}
          position={[camera.lat, camera.lng]}
          icon={icons[camera.type]}
          opacity={activeAlert?.camera.id === camera.id ? 1 : 0.92}
        >
          <Popup>
            <div className="text-sm">
              <p className="font-semibold">
                {camera.type === "red_light" ? "Red-light camera" : "Speed camera"}
              </p>
              <p>{camera.location}</p>
              <p className="text-gray-500">
                {camera.city}, {camera.state} · {camera.distanceMiles.toFixed(1)} mi
              </p>
              {camera.notes ? <p className="text-gray-500">{camera.notes}</p> : null}
            </div>
          </Popup>
        </Marker>
      ))}

      {position ? (
        <>
          {/* Detection zone (alert radius) */}
          <Circle
            center={[position.lat, position.lng]}
            radius={WARNING_RADIUS_M}
            pathOptions={{
              color: "#3b82f6",
              weight: 1.5,
              opacity: 0.7,
              fillColor: "#3b82f6",
              fillOpacity: 0.08,
            }}
          />
          {/* GPS accuracy */}
          {accuracy && accuracy > 15 ? (
            <Circle
              center={[position.lat, position.lng]}
              radius={accuracy}
              pathOptions={{
                color: "#60a5fa",
                weight: 1,
                opacity: 0.35,
                fillColor: "#60a5fa",
                fillOpacity: 0.1,
              }}
            />
          ) : null}
          <Marker
            position={[position.lat, position.lng]}
            icon={USER_ICON}
            zIndexOffset={1000}
          />
        </>
      ) : null}

      <FollowUser position={position} />
    </MapContainer>
  );
}
