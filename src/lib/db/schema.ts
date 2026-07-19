import {
  doublePrecision,
  index,
  pgTable,
  serial,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

export const cameras = pgTable(
  "cameras",
  {
    id: serial("id").primaryKey(),
    city: text("city").notNull(),
    state: text("state").notNull(),
    type: text("type", { enum: ["red_light", "speed"] }).notNull(),
    location: text("location").notNull(),
    notes: text("notes"),
    lat: doublePrecision("lat").notNull(),
    lng: doublePrecision("lng").notNull(),
    source: text("source").notNull().default("seed"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index("cameras_lat_lng_idx").on(table.lat, table.lng)],
);

export const scannedRegions = pgTable("scanned_regions", {
  id: serial("id").primaryKey(),
  lat: doublePrecision("lat").notNull(),
  lng: doublePrecision("lng").notNull(),
  radiusMiles: doublePrecision("radius_miles").notNull(),
  regionKey: text("region_key").notNull().unique(),
  scannedAt: timestamp("scanned_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type Camera = typeof cameras.$inferSelect;
export type NewCamera = typeof cameras.$inferInsert;
export type ScannedRegion = typeof scannedRegions.$inferSelect;
