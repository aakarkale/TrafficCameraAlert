"use client";

import { useEffect, useState } from "react";

const MPS_TO_MPH = 2.23694;

export interface GeolocationState {
  position: { lat: number; lng: number } | null;
  /** GPS accuracy radius in meters. */
  accuracy: number | null;
  /** Current speed in mph, when the device reports one. */
  speedMph: number | null;
  heading: number | null;
  error: string | null;
}

const INITIAL_STATE: GeolocationState = {
  position: null,
  accuracy: null,
  speedMph: null,
  heading: null,
  error: null,
};

/** High-accuracy GPS tracking via the browser Geolocation API. */
export function useGeolocation(): GeolocationState {
  const [state, setState] = useState<GeolocationState>(INITIAL_STATE);

  useEffect(() => {
    if (!("geolocation" in navigator)) {
      setState((s) => ({ ...s, error: "Geolocation is not supported by this browser" }));
      return;
    }

    const watchId = navigator.geolocation.watchPosition(
      ({ coords }) => {
        setState({
          position: { lat: coords.latitude, lng: coords.longitude },
          accuracy: coords.accuracy,
          speedMph:
            coords.speed !== null && Number.isFinite(coords.speed)
              ? Math.max(0, coords.speed * MPS_TO_MPH)
              : null,
          heading: coords.heading,
          error: null,
        });
      },
      (err) => {
        const message =
          err.code === err.PERMISSION_DENIED
            ? "Location permission denied — enable it to get camera alerts"
            : err.code === err.POSITION_UNAVAILABLE
              ? "Location unavailable"
              : "Location request timed out";
        setState((s) => ({ ...s, error: message }));
      },
      { enableHighAccuracy: true, maximumAge: 1000, timeout: 15000 },
    );

    return () => navigator.geolocation.clearWatch(watchId);
  }, []);

  return state;
}
