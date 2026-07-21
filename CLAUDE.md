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

## Database — IMPORTANT (shared project, isolated schema + role)

This app does **not** have its own Supabase project yet (the account was at its
free-project limit). To avoid mixing data, its tables live in a **dedicated
Postgres schema, not `public`**, and it connects with its **own database role**:

- **Supabase project:** `been` (ref `mjkimkaggayvovwscrqi`, org AlignMoney, `us-east-1`) — shared with an unrelated app whose tables are in `public`.
- **Schema:** `traffic_camera_alert` — contains `cameras` and `scanned_regions`.
- **Role:** `tca_app` — a least-privilege login role that can only touch the
  `traffic_camera_alert` schema (it has no access to `been`'s `public` tables).
  Its password lives only in the Vercel `DATABASE_URL` env var, never in the repo.
- The app code uses **unqualified** table names (`cameras`, `scanned_regions`).
  Resolution is handled **server-side** by a role default, so no code is coupled
  to the schema name:

  ```sql
  ALTER ROLE tca_app SET search_path = traffic_camera_alert;
  ```

  Postgres applies this at connection start, so it survives the transaction
  pooler (port 6543). Do **not** rely on a client-side
  `?options=-c search_path=...` on the transaction pooler — session settings are
  not reliably preserved there, so queries can silently hit `public` instead.

- `DATABASE_URL` is the **Transaction pooler** string (Supabase dashboard ->
  Project `been` -> Connect), but with the `tca_app` role instead of `postgres`:

  ```
  DATABASE_URL=postgresql://tca_app.<ref>:<password>@<pooler-host>:6543/postgres
  ```

  `been`'s own `postgres` role and data are left untouched.

### When Supabase is upgraded — split into its own project

Because the code is schema-agnostic, separation needs **no code change**:

1. Create a dedicated `traffic-camera-alert` Supabase project.
2. Move the data: `pg_dump -n traffic_camera_alert` from `been`, then restore
   into the new project's `public` schema (strip the schema qualifier), or
   re-run `pnpm db:migrate` + `pnpm db:seed` against the new project.
3. Point `DATABASE_URL` at the new project's pooler URL (tables now live in
   `public`, so the default search path resolves them; use the new project's
   `postgres` user, or create a scoped role again).
4. On `been`, clean up once verified: `DROP ROLE tca_app;` and
   `DROP SCHEMA traffic_camera_alert CASCADE;`.

Do **not** add this app's tables to `been`'s `public` schema.

## Deployment

- Vercel project: `traffic-camera-alert` (`prj_Qo2ZJZZHLXwyKrEeFcsgvQ4KdxVf`),
  live at https://traffic-camera-alert.vercel.app.
- `GET /api/healthz` reports DB connectivity (`{"status":"ok"}` when wired up).
