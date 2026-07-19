# Traffic Camera Alert

Mobile-first web app that alerts drivers when they approach red-light and speed
cameras. Re-architected from the original Replit build onto a lean personal
stack: **Next.js 16 · Supabase Postgres · Vercel · Anthropic Claude**.

## Features

- Dark-themed live map (Leaflet + CartoDB dark tiles) with camera markers —
  red for red-light cameras, amber for speed cameras
- Real-time high-accuracy GPS tracking with speed (mph) and accuracy readouts
- Proximity alerts: audio tones (Web Audio API), vibration, and a visual
  banner at 800 m (warning) and 300 m (danger), with a 30-second per-camera
  cooldown
- Blue detection-radius circle around your position
- Filterable camera list (by type and city), sorted by live distance
- **AI camera discovery**: entering a region that has never been scanned
  triggers `POST /api/cameras/scan`, which asks Claude for documented
  enforcement cameras within 100 miles and stores validated, deduplicated
  results; scanned regions are tracked so each area is only scanned once
- 37 seed cameras across LA, SF, San Diego, NYC, Chicago, DC, and Miami

## Stack

| Layer     | Choice                                                    |
| --------- | --------------------------------------------------------- |
| Framework | Next.js 16 (App Router, route handlers) + React 19        |
| Styling   | Tailwind CSS 4                                            |
| Map       | Leaflet + react-leaflet (CartoDB dark tiles, no API key)  |
| Data      | Supabase Postgres via Drizzle ORM (`postgres-js` driver)  |
| Client    | TanStack React Query 5, Zod 4 shared schemas              |
| AI        | Anthropic Claude (`claude-opus-4-8`, structured outputs)  |
| Hosting   | Vercel                                                    |

The previous architecture (pnpm monorepo, Express 5, Orval codegen, Replit AI
integration) is documented in [`docs/legacy-replit-architecture.md`](docs/legacy-replit-architecture.md).

## API

| Endpoint                                          | Description                            |
| ------------------------------------------------- | -------------------------------------- |
| `GET /api/cameras`                                | All cameras                            |
| `GET /api/cameras/nearby?lat=&lng=&radiusMiles=`  | Cameras near a point, sorted by distance |
| `POST /api/cameras/scan` `{lat, lng}`             | AI camera discovery for a new region   |
| `GET /api/healthz`                                | Health/DB check                        |

## Database

Two tables (Drizzle schema in `src/lib/db/schema.ts`, SQL in `drizzle/`):

- `cameras` — id, city, state, type (`red_light` \| `speed`), location, notes,
  lat, lng, source (`seed` \| `ai_scan`), timestamps
- `scanned_regions` — id, lat, lng, radius_miles, region_key (unique 0.5°
  grid cell), scanned_at

## Local development

```bash
pnpm install
cp .env.example .env.local   # fill in DATABASE_URL + ANTHROPIC_API_KEY
pnpm db:migrate              # apply SQL migrations in drizzle/
pnpm db:seed                 # load the 37 seed cameras (skips if not empty)
pnpm dev
```

Note: geolocation requires HTTPS (or localhost), so test GPS features on
`http://localhost:3000` or a deployed URL.

## Deployment (Vercel + Supabase)

1. Create a Supabase project; run the migration (`pnpm db:migrate` or paste
   `drizzle/*.sql` into the SQL editor) and seed (`pnpm db:seed`).
2. Import this repo into Vercel and set environment variables:
   - `DATABASE_URL` — Supabase **transaction pooler** connection string
     (port 6543; the app disables prepared statements accordingly)
   - `ANTHROPIC_API_KEY` — for `/api/cameras/scan`
3. Deploy — no other configuration needed.

## Disclaimer

Camera data (seed + AI-discovered) is approximate and provided for
informational purposes only. Always obey traffic laws and local regulations
regarding driver-assistance apps.
