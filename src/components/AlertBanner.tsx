"use client";

import { TriangleAlert } from "lucide-react";
import type { ActiveAlert } from "@/hooks/useAlerts";

const TYPE_LABEL = {
  red_light: "Red-light camera",
  speed: "Speed camera",
} as const;

export default function AlertBanner({ alert }: { alert: ActiveAlert | null }) {
  if (!alert) return null;

  const danger = alert.level === "danger";
  const distance =
    alert.distanceM >= 1000
      ? `${(alert.distanceM / 1000).toFixed(1)} km`
      : `${Math.round(alert.distanceM)} m`;

  return (
    <div
      role="alert"
      className={`absolute inset-x-0 top-0 z-[1100] px-3 pt-[env(safe-area-inset-top)] ${
        danger ? "animate-alert-pulse" : ""
      }`}
    >
      <div
        className={`mx-auto mt-3 flex max-w-md items-center gap-3 rounded-2xl px-4 py-3 shadow-2xl ${
          danger ? "bg-red-600 text-white" : "bg-amber-500 text-black"
        }`}
      >
        <TriangleAlert className="h-8 w-8 shrink-0" strokeWidth={2.4} />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold tracking-wide uppercase">
            {TYPE_LABEL[alert.camera.type]} {danger ? "imminent" : "ahead"}
          </p>
          <p className="truncate text-xs opacity-90">{alert.camera.location}</p>
        </div>
        <p className="text-xl font-extrabold tabular-nums">{distance}</p>
      </div>
    </div>
  );
}
