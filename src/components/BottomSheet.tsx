"use client";

import {
  List,
  Loader2,
  Map as MapIcon,
  Radar,
  Satellite,
  Volume2,
  VolumeX,
} from "lucide-react";
import type { View } from "@/components/App";

interface BottomSheetProps {
  view: View;
  onViewChange: (view: View) => void;
  muted: boolean;
  onMutedChange: (muted: boolean) => void;
  speedMph: number | null;
  accuracy: number | null;
  geoError: string | null;
  cameraCount: number;
  isScanning: boolean;
  isLoadingCameras: boolean;
  hasFix: boolean;
}

function accuracyTone(accuracy: number): string {
  if (accuracy <= 20) return "text-emerald-400";
  if (accuracy <= 60) return "text-amber-400";
  return "text-red-400";
}

export default function BottomSheet({
  view,
  onViewChange,
  muted,
  onMutedChange,
  speedMph,
  accuracy,
  geoError,
  cameraCount,
  isScanning,
  isLoadingCameras,
  hasFix,
}: BottomSheetProps) {
  return (
    <div className="absolute inset-x-0 bottom-0 z-[1050] px-3 pb-[max(env(safe-area-inset-bottom),0.75rem)]">
      <div className="mx-auto max-w-md rounded-3xl bg-gray-900/95 shadow-2xl ring-1 ring-white/10 backdrop-blur">
        {geoError ? (
          <p className="border-b border-white/10 px-5 py-2 text-xs text-red-400">
            {geoError}
          </p>
        ) : null}

        {isScanning ? (
          <p className="flex items-center gap-2 border-b border-white/10 px-5 py-2 text-xs text-blue-300">
            <Radar className="h-4 w-4 animate-pulse" />
            Scanning this area for new cameras with AI…
          </p>
        ) : null}

        <div className="flex items-center gap-4 px-5 py-4">
          {/* Speed */}
          <div className="text-center">
            <p className="text-3xl leading-none font-extrabold tabular-nums">
              {speedMph !== null ? Math.round(speedMph) : "--"}
            </p>
            <p className="mt-1 text-[10px] font-semibold tracking-widest text-gray-400 uppercase">
              mph
            </p>
          </div>

          <div className="h-10 w-px bg-white/10" />

          {/* Status */}
          <div className="min-w-0 flex-1 text-xs text-gray-300">
            <p className="flex items-center gap-1.5">
              <Satellite
                className={`h-3.5 w-3.5 ${
                  hasFix && accuracy !== null ? accuracyTone(accuracy) : "text-gray-500"
                }`}
              />
              {hasFix && accuracy !== null
                ? `GPS ±${Math.round(accuracy)} m`
                : "Acquiring GPS…"}
            </p>
            <p className="mt-1 flex items-center gap-1.5 text-gray-400">
              {isLoadingCameras ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : null}
              {cameraCount} camera{cameraCount === 1 ? "" : "s"} within 100 mi
            </p>
          </div>

          {/* Controls */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label={muted ? "Unmute alerts" : "Mute alerts"}
              onClick={() => onMutedChange(!muted)}
              className={`grid h-11 w-11 place-items-center rounded-full ring-1 ring-white/10 active:scale-95 ${
                muted ? "bg-gray-800 text-gray-500" : "bg-gray-800 text-emerald-400"
              }`}
            >
              {muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
            </button>
            <button
              type="button"
              aria-label={view === "map" ? "Show camera list" : "Show map"}
              onClick={() => onViewChange(view === "map" ? "list" : "map")}
              className="grid h-11 w-11 place-items-center rounded-full bg-blue-600 text-white ring-1 ring-white/10 active:scale-95"
            >
              {view === "map" ? <List className="h-5 w-5" /> : <MapIcon className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
