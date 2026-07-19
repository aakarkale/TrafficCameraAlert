import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

let _db: ReturnType<typeof createDb> | null = null;

function createDb() {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL environment variable is not set");
  }
  // Supabase's transaction pooler (port 6543) does not support prepared
  // statements, so they must stay disabled for serverless deployments.
  const client = postgres(process.env.DATABASE_URL, {
    prepare: false,
    max: 1,
    idle_timeout: 20,
    connect_timeout: 10,
  });
  return drizzle(client, { schema });
}

/** Lazily-initialized Drizzle client — env is only required at request time. */
export function getDb() {
  _db ??= createDb();
  return _db;
}

export * from "./schema";
