import { NextRequest, NextResponse } from "next/server";
import { and, eq, gte, lte, sql } from "drizzle-orm";
import { discoverCameras } from "@/lib/ai/discover";
import { cameras, getDb, scannedRegions } from "@/lib/db";
import { boundingBox, haversineMeters, milesToMeters, regionKeyFor } from "@/lib/geo";
import { scanRequestSchema, type ScanResponse } from "@/lib/schemas";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

const SCAN_RADIUS_MILES = 100;
/** Two cameras of the same type within this distance are treated as duplicates. */
const DUPLICATE_RADIUS_M = 150;
/** Soft global cap on AI scans per rolling 24h — bounds Anthropic spend if abused. */
const MAX_SCANS_PER_DAY = 25;

/** The app (and its camera data) is US-only; don't burn AI scans elsewhere. */
const US_BOUNDS = { minLat: 17.5, maxLat: 72, minLng: -180, maxLng: -64.5 };

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = scanRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid request", details: parsed.error.issues },
      { status: 400 },
    );
  }

  const { lat, lng } = parsed.data;
  const regionKey = regionKeyFor(lat, lng);
  const db = getDb();

  if (
    lat < US_BOUNDS.minLat ||
    lat > US_BOUNDS.maxLat ||
    lng < US_BOUNDS.minLng ||
    lng > US_BOUNDS.maxLng
  ) {
    return NextResponse.json(
      { error: "Camera scanning is only available in the United States" },
      { status: 422 },
    );
  }

  const [{ recent }] = await db
    .select({ recent: sql<number>`count(*)::int` })
    .from(scannedRegions)
    .where(sql`${scannedRegions.scannedAt} > now() - interval '24 hours'`);
  if (recent >= MAX_SCANS_PER_DAY) {
    return NextResponse.json(
      { error: "Daily scan limit reached — try again later" },
      { status: 429 },
    );
  }

  // Claim the region up front so concurrent requests (or rapid re-entries)
  // never trigger duplicate AI scans. The unique region_key makes this atomic.
  const claimed = await db
    .insert(scannedRegions)
    .values({ lat, lng, radiusMiles: SCAN_RADIUS_MILES, regionKey })
    .onConflictDoNothing({ target: scannedRegions.regionKey })
    .returning({ id: scannedRegions.id });

  if (claimed.length === 0) {
    const response: ScanResponse = {
      scanned: false,
      alreadyScanned: true,
      regionKey,
      discovered: 0,
      inserted: 0,
    };
    return NextResponse.json(response);
  }

  try {
    const discovered = await discoverCameras(lat, lng, SCAN_RADIUS_MILES);

    // Keep only results plausibly inside the scan area.
    const inArea = discovered.filter(
      (cam) =>
        haversineMeters(lat, lng, cam.lat, cam.lng) <=
        milesToMeters(SCAN_RADIUS_MILES * 1.5),
    );

    const box = boundingBox(lat, lng, milesToMeters(SCAN_RADIUS_MILES * 1.5));
    const existing = await db
      .select({ lat: cameras.lat, lng: cameras.lng, type: cameras.type })
      .from(cameras)
      .where(
        and(
          gte(cameras.lat, box.minLat),
          lte(cameras.lat, box.maxLat),
          gte(cameras.lng, box.minLng),
          lte(cameras.lng, box.maxLng),
        ),
      );

    const accepted: typeof inArea = [];
    for (const cam of inArea) {
      const isDuplicate = [...existing, ...accepted].some(
        (other) =>
          other.type === cam.type &&
          haversineMeters(cam.lat, cam.lng, other.lat, other.lng) <
            DUPLICATE_RADIUS_M,
      );
      if (!isDuplicate) {
        accepted.push(cam);
      }
    }

    if (accepted.length > 0) {
      await db.insert(cameras).values(
        accepted.map((cam) => ({
          city: cam.city,
          state: cam.state.toUpperCase(),
          type: cam.type,
          location: cam.location,
          notes: cam.notes,
          lat: cam.lat,
          lng: cam.lng,
          source: "ai_scan",
        })),
      );
    }

    const response: ScanResponse = {
      scanned: true,
      alreadyScanned: false,
      regionKey,
      discovered: discovered.length,
      inserted: accepted.length,
    };
    return NextResponse.json(response);
  } catch (err) {
    // Release the claim so a later visit to this region can retry the scan.
    await db
      .delete(scannedRegions)
      .where(eq(scannedRegions.regionKey, regionKey))
      .catch(() => {});
    console.error("POST /api/cameras/scan failed:", err);
    return NextResponse.json({ error: "Camera scan failed" }, { status: 502 });
  }
}
