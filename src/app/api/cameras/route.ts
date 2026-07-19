import { NextResponse } from "next/server";
import { asc } from "drizzle-orm";
import { cameras, getDb } from "@/lib/db";
import type { CameraDTO } from "@/lib/schemas";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const rows = await getDb()
      .select()
      .from(cameras)
      .orderBy(asc(cameras.state), asc(cameras.city), asc(cameras.location));

    const result: CameraDTO[] = rows.map((row) => ({
      id: row.id,
      city: row.city,
      state: row.state,
      type: row.type,
      location: row.location,
      notes: row.notes,
      lat: row.lat,
      lng: row.lng,
      source: row.source,
    }));

    return NextResponse.json({ cameras: result });
  } catch (err) {
    console.error("GET /api/cameras failed:", err);
    return NextResponse.json({ error: "Failed to load cameras" }, { status: 500 });
  }
}
