import { NextRequest, NextResponse } from "next/server";
import { and, gte, lte } from "drizzle-orm";
import { cameras, getDb } from "@/lib/db";
import { boundingBox, haversineMeters, metersToMiles, milesToMeters } from "@/lib/geo";
import { nearbyQuerySchema, type NearbyCamera } from "@/lib/schemas";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const parsed = nearbyQuerySchema.safeParse(
    Object.fromEntries(request.nextUrl.searchParams),
  );
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid query", details: parsed.error.issues },
      { status: 400 },
    );
  }

  const { lat, lng, radiusMiles } = parsed.data;
  const radiusMeters = milesToMeters(radiusMiles);
  const box = boundingBox(lat, lng, radiusMeters);

  try {
    const rows = await getDb()
      .select()
      .from(cameras)
      .where(
        and(
          gte(cameras.lat, box.minLat),
          lte(cameras.lat, box.maxLat),
          gte(cameras.lng, box.minLng),
          lte(cameras.lng, box.maxLng),
        ),
      );

    const result: NearbyCamera[] = rows
      .map((row) => ({
        id: row.id,
        city: row.city,
        state: row.state,
        type: row.type,
        location: row.location,
        notes: row.notes,
        lat: row.lat,
        lng: row.lng,
        source: row.source,
        distanceMiles:
          Math.round(
            metersToMiles(haversineMeters(lat, lng, row.lat, row.lng)) * 100,
          ) / 100,
      }))
      .filter((camera) => camera.distanceMiles <= radiusMiles)
      .sort((a, b) => a.distanceMiles - b.distanceMiles);

    return NextResponse.json({ cameras: result });
  } catch (err) {
    console.error("GET /api/cameras/nearby failed:", err);
    return NextResponse.json({ error: "Failed to load cameras" }, { status: 500 });
  }
}
