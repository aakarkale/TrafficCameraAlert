/**
 * Seeds the cameras table with the initial 37 verified US camera locations.
 * Usage: pnpm db:seed  (reads DATABASE_URL from .env.local / .env)
 */
for (const file of [".env.local", ".env"]) {
  try {
    process.loadEnvFile(file);
  } catch {
    // file not present — fine
  }
}

async function main() {
  const { getDb, cameras } = await import("@/lib/db");
  const { seedCameras } = await import("./seed-data");
  const { count } = await import("drizzle-orm");

  const db = getDb();
  const [{ value: existing }] = await db
    .select({ value: count() })
    .from(cameras);

  if (existing > 0) {
    console.log(`cameras table already has ${existing} rows — skipping seed`);
    process.exit(0);
  }

  await db.insert(cameras).values(seedCameras);
  console.log(`Seeded ${seedCameras.length} cameras`);
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
