"use client";

import { useEffect, useRef } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { regionKeyFor } from "@/lib/geo";
import type { NearbyCamera, ScanResponse } from "@/lib/schemas";

const NEARBY_RADIUS_MILES = 100;
/** Snap the query origin to ~3.5mi cells so GPS jitter doesn't refetch constantly. */
const QUERY_SNAP_DEGREES = 0.05;

function snap(value: number): number {
  return Math.round(value / QUERY_SNAP_DEGREES) * QUERY_SNAP_DEGREES;
}

async function fetchNearby(lat: number, lng: number): Promise<NearbyCamera[]> {
  const params = new URLSearchParams({
    lat: String(lat),
    lng: String(lng),
    radiusMiles: String(NEARBY_RADIUS_MILES),
  });
  const res = await fetch(`/api/cameras/nearby?${params}`);
  if (!res.ok) {
    throw new Error(`Failed to load cameras (${res.status})`);
  }
  const data = (await res.json()) as { cameras: NearbyCamera[] };
  return data.cameras;
}

async function requestScan(lat: number, lng: number): Promise<ScanResponse> {
  const res = await fetch("/api/cameras/scan", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ lat, lng }),
  });
  if (!res.ok) {
    throw new Error(`Scan failed (${res.status})`);
  }
  return (await res.json()) as ScanResponse;
}

export interface UseCamerasResult {
  cameras: NearbyCamera[];
  isLoading: boolean;
  error: Error | null;
  /** True while an AI scan of a newly-entered region is in flight. */
  isScanning: boolean;
}

/**
 * Loads cameras near the user and automatically triggers an AI discovery
 * scan the first time the user enters a region we haven't scanned before.
 */
export function useCameras(
  position: { lat: number; lng: number } | null,
): UseCamerasResult {
  const queryClient = useQueryClient();
  const attemptedRegions = useRef<Set<string>>(new Set());

  const snapped = position
    ? { lat: snap(position.lat), lng: snap(position.lng) }
    : null;

  const query = useQuery({
    queryKey: ["cameras", "nearby", snapped?.lat, snapped?.lng],
    queryFn: () => fetchNearby(snapped!.lat, snapped!.lng),
    enabled: snapped !== null,
    staleTime: 60_000,
    refetchOnWindowFocus: false,
    // Crossing into a new snap cell starts a fresh cache entry — keep showing
    // the previous cameras while it loads so active alerts never flicker off.
    placeholderData: (previousData: NearbyCamera[] | undefined) => previousData,
  });

  const scanMutation = useMutation({
    mutationFn: ({ lat, lng }: { lat: number; lng: number }) =>
      requestScan(lat, lng),
    onSuccess: (result) => {
      if (result.inserted > 0) {
        void queryClient.invalidateQueries({ queryKey: ["cameras", "nearby"] });
      }
    },
  });

  const regionKey = position ? regionKeyFor(position.lat, position.lng) : null;
  const { mutate: scan } = scanMutation;

  useEffect(() => {
    if (!position || !regionKey) return;
    if (attemptedRegions.current.has(regionKey)) return;
    attemptedRegions.current.add(regionKey);
    scan({ lat: position.lat, lng: position.lng });
    // Scan once per region entry — position updates within the region are no-ops.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [regionKey, scan]);

  return {
    cameras: query.data ?? [],
    isLoading: query.isLoading,
    error: query.error,
    isScanning: scanMutation.isPending,
  };
}
