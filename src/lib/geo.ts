const EARTH_RADIUS_M = 6371000;

export const METERS_PER_MILE = 1609.344;

/** Great-circle distance between two points, in meters. */
export function haversineMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(a)));
}

export function metersToMiles(meters: number): number {
  return meters / METERS_PER_MILE;
}

export function milesToMeters(miles: number): number {
  return miles * METERS_PER_MILE;
}

/**
 * Bounding box (in degrees) around a point for a given radius. Used as a
 * cheap SQL prefilter before the exact haversine check.
 */
export function boundingBox(lat: number, lng: number, radiusMeters: number) {
  const latDelta = (radiusMeters / EARTH_RADIUS_M) * (180 / Math.PI);
  const cosLat = Math.max(0.01, Math.cos((lat * Math.PI) / 180));
  const lngDelta = latDelta / cosLat;
  return {
    minLat: lat - latDelta,
    maxLat: lat + latDelta,
    minLng: lng - lngDelta,
    maxLng: lng + lngDelta,
  };
}

/**
 * Grid cell key for AI-scan dedup. Each cell is 0.5 degrees (~35mi) square,
 * so a 100-mile scan comfortably covers neighboring cells and repeat visits
 * to the same area never trigger a second scan.
 */
export const REGION_GRID_DEGREES = 0.5;

export function regionKeyFor(lat: number, lng: number): string {
  const cell = (v: number) =>
    (Math.floor(v / REGION_GRID_DEGREES) * REGION_GRID_DEGREES).toFixed(1);
  return `${cell(lat)}:${cell(lng)}`;
}
