# Traffic Camera Alert

Next.js 16 (App Router) app that warns drivers as they approach red-light and
speed cameras: dark Leaflet map, high-accuracy GPS, proximity alerts (800 m
warning / 300 m danger), a filterable camera list, and AI-powered camera
discovery for regions not yet in the database.

## Stack

- **Next.js 16** App Router, React 19, Tailwind v4
- **Drizzle ORM** over `postgres-js` (transaction-pooler compatible: `prepare: false`)
- **Anthropic API** (`@anthropic-ai/sdk`, structured outputs) for camera discovery
- **Vercel** hosting, **Supabase** Postgres

## Commands

- `pnpm dev` — local dev server
- `pnpm build` / `pnpm typecheck` — build needs no env vars (DB client is lazy)
- `pnpm db:generate` / `pnpm db:migrate` / `pnpm db:push` — Drizzle schema/migrations
- `pnpm db:seed` — seed the 37 starter cameras (skips if the table is non-empty)

## Environment variables

- `DATABASE_URL` — Postgres connection string (see database note below)
- `ANTHROPIC_API_KEY` — required for `POST /api/cameras/scan` (AI discovery)

## Database — IMPORTANT (shared project, isolated schema)

This app does **not** have its own Supabase project yet (the account was at its
free-project limit). To avoid mixing data, its tables live in a **dedicated
Postgres schema, not `public`**:

- **Supabase project:** `been` (ref `mjkimkaggayvovwscrqi`, org AlignMoney, `us-east-1`) — shared with an unrelated app whose tables are in `public`.
- **Schema:** `traffic_camera_alert` — contains `cameras` and `scanned_regions`.
- The app code uses **unqualified** table names (`cameras`, `scanned_regions`).
  The deployment points them at the schema by setting the search path in the
  connection string, so no code is coupled to the schema name:

  ```
  DATABASE_URL=postgresql://postgres.<ref>:<password>@<pooler-host>:6543/postgres?options=-c%20search_path%3Dtraffic_camera_alert
  ```

  Use the **Transaction pooler** string from the Supabase dashboard
  (Project `been` → Connect) and append the `?options=...search_path...` suffix.

### When Supabase is upgraded — split into its own project

Because the code is schema-agnostic, separation needs **no code change**:

1. Create a dedicated `traffic-camera-alert` Supabase project.
2. Move the data: `pg_dump -n traffic_camera_alert` from `been`, then restore
   into the new project's `public` schema (strip the schema qualifier), or
   re-run `pnpm db:migrate` + `pnpm db:seed` against the new project.
3. Point `DATABASE_URL` at the new project's pooler URL and **drop the
   `?options=...search_path...` suffix** (tables now live in `public`).
4. Drop `traffic_camera_alert` from `been` once verified.

Do **not** add this app's tables to `been`'s `public` schema.

## Deployment

- Vercel project: `traffic-camera-alert` (`prj_Qo2ZJZZHLXwyKrEeFcsgvQ4KdxVf`),
  live at https://traffic-camera-alert.vercel.app.
- `GET /api/healthz` reports DB connectivity (`{"status":"ok"}` when wired up).
