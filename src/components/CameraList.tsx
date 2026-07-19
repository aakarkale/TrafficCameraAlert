"use client";

import { useMemo, useState } from "react";
import { Cctv, Gauge } from "lucide-react";
import { haversineMeters, metersToMiles } from "@/lib/geo";
import type { CameraType, NearbyCamera } from "@/lib/schemas";

type TypeFilter = "all" | CameraType;

interface CameraListProps {
  cameras: NearbyCamera[];
  position: { lat: number; lng: number } | null;
}

const TYPE_FILTERS: { value: TypeFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "red_light", label: "Red light" },
  { value: "speed", label: "Speed" },
];

export default function CameraList({ cameras, position }: CameraListProps) {
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("all");
  const [cityFilter, setCityFilter] = useState<string>("all");

  const cities = useMemo(
    () => [...new Set(cameras.map((c) => `${c.city}, ${c.state}`))].sort(),
    [cameras],
  );

  const rows = useMemo(() => {
    return cameras
      .map((camera) => ({
        ...camera,
        liveDistanceMiles: position
          ? metersToMiles(
              haversineMeters(position.lat, position.lng, camera.lat, camera.lng),
            )
          : camera.distanceMiles,
      }))
      .filter((c) => typeFilter === "all" || c.type === typeFilter)
      .filter(
        (c) => cityFilter === "all" || `${c.city}, ${c.state}` === cityFilter,
      )
      .sort((a, b) => a.liveDistanceMiles - b.liveDistanceMiles);
  }, [cameras, position, typeFilter, cityFilter]);

  return (
    <div className="flex h-full flex-col bg-[#0b1220] pt-[env(safe-area-inset-top)]">
      <div className="px-4 pt-4 pb-2">
        <h1 className="text-lg font-bold">Nearby cameras</h1>
        <div className="mt-3 flex items-center gap-2">
          {TYPE_FILTERS.map((f) => (
            <button
              key={f.value}
              type="button"
              onClick={() => setTypeFilter(f.value)}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold ring-1 transition ${
                typeFilter === f.value
                  ? "bg-blue-600 text-white ring-blue-500"
                  : "bg-gray-900 text-gray-300 ring-white/10"
              }`}
            >
              {f.label}
            </button>
          ))}
          <select
            aria-label="Filter by city"
            value={cityFilter}
            onChange={(e) => setCityFilter(e.target.value)}
            className="ml-auto max-w-[45%] rounded-full bg-gray-900 px-3 py-1.5 text-xs font-semibold text-gray-300 ring-1 ring-white/10"
          >
            <option value="all">All cities</option>
            {cities.map((city) => (
              <option key={city} value={city}>
                {city}
              </option>
            ))}
          </select>
        </div>
      </div>

      <ul className="flex-1 space-y-2 overflow-y-auto px-4 pt-2 pb-44">
        {rows.length === 0 ? (
          <li className="pt-10 text-center text-sm text-gray-500">
            No cameras match — drive on, or try clearing the filters.
          </li>
        ) : (
          rows.map((camera) => (
            <li
              key={camera.id}
              className="flex items-center gap-3 rounded-2xl bg-gray-900/80 p-3 ring-1 ring-white/10"
            >
              <span
                className={`grid h-10 w-10 shrink-0 place-items-center rounded-full ${
                  camera.type === "red_light"
                    ? "bg-red-600/20 text-red-400"
                    : "bg-amber-600/20 text-amber-400"
                }`}
              >
                {camera.type === "red_light" ? (
                  <Cctv className="h-5 w-5" />
                ) : (
                  <Gauge className="h-5 w-5" />
                )}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{camera.location}</p>
                <p className="truncate text-xs text-gray-400">
                  {camera.city}, {camera.state}
                  {camera.notes ? ` · ${camera.notes}` : ""}
                </p>
              </div>
              <div className="text-right">
                <p className="text-sm font-bold tabular-nums">
                  {camera.liveDistanceMiles < 10
                    ? camera.liveDistanceMiles.toFixed(1)
                    : Math.round(camera.liveDistanceMiles)}
                </p>
                <p className="text-[10px] tracking-wide text-gray-500 uppercase">mi</p>
              </div>
            </li>
          ))
        )}
      </ul>
    </div>
  );
}
