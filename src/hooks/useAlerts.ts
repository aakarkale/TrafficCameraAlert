"use client";

import { useEffect, useRef, useState } from "react";
import { playDangerTone, playWarningTone } from "@/lib/audio";
import { haversineMeters } from "@/lib/geo";
import type { NearbyCamera } from "@/lib/schemas";

export const WARNING_RADIUS_M = 800;
export const DANGER_RADIUS_M = 300;
const ALERT_COOLDOWN_MS = 30_000;

export type AlertLevel = "warning" | "danger";

export interface ActiveAlert {
  camera: NearbyCamera;
  distanceM: number;
  level: AlertLevel;
}

/**
 * Proximity detection: watches the live GPS position against known cameras,
 * fires audio + vibration when entering the 800m (warning) and 300m (danger)
 * zones, with a 30s per-camera cooldown per zone to prevent alert spam.
 */
export function useAlerts(
  position: { lat: number; lng: number } | null,
  cameras: NearbyCamera[],
  muted: boolean,
): ActiveAlert | null {
  const [activeAlert, setActiveAlert] = useState<ActiveAlert | null>(null);
  const lastAlertAt = useRef<Map<string, number>>(new Map());

  useEffect(() => {
    if (!position || cameras.length === 0) {
      setActiveAlert(null);
      return;
    }

    let nearest: ActiveAlert | null = null;
    for (const camera of cameras) {
      const distanceM = haversineMeters(
        position.lat,
        position.lng,
        camera.lat,
        camera.lng,
      );
      if (distanceM > WARNING_RADIUS_M) continue;
      const level: AlertLevel = distanceM <= DANGER_RADIUS_M ? "danger" : "warning";
      if (
        !nearest ||
        distanceM < nearest.distanceM ||
        (level === "danger" && nearest.level === "warning")
      ) {
        nearest = { camera, distanceM, level };
      }
    }

    setActiveAlert(nearest);
    if (!nearest) return;

    // Cooldown is per camera per zone, so escalating from the warning zone
    // into the danger zone always re-alerts.
    const key = `${nearest.camera.id}:${nearest.level}`;
    const now = Date.now();
    const last = lastAlertAt.current.get(key) ?? 0;
    if (now - last < ALERT_COOLDOWN_MS) return;
    lastAlertAt.current.set(key, now);

    if (!muted) {
      if (nearest.level === "danger") {
        playDangerTone();
      } else {
        playWarningTone();
      }
    }
    if (typeof navigator !== "undefined" && "vibrate" in navigator) {
      navigator.vibrate(
        nearest.level === "danger" ? [200, 100, 200, 100, 200] : [250],
      );
    }
  }, [position, cameras, muted]);

  return activeAlert;
}
