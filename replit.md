# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)
- **AI Integration**: OpenAI via Replit AI Integrations (auto-provisioned)

## Structure

```text
artifacts-monorepo/
├── artifacts/              # Deployable applications
│   ├── api-server/         # Express API server (cameras API + AI scanning)
│   └── camera-alert/       # Traffic Camera Alert web app (React + Vite)
├── lib/                    # Shared libraries
│   ├── api-spec/           # OpenAPI spec + Orval codegen config
│   ├── api-client-react/   # Generated React Query hooks
│   ├── api-zod/            # Generated Zod schemas from OpenAPI
│   ├── db/                 # Drizzle ORM schema + DB connection
│   └── integrations-openai-ai-server/  # OpenAI client (Replit AI Integration)
├── scripts/                # Utility scripts
│   └── seed-cameras.ts     # Seeds 37 verified US camera locations
├── pnpm-workspace.yaml     # pnpm workspace
├── tsconfig.base.json      # Shared TS options
├── tsconfig.json           # Root TS project references
└── package.json            # Root package with hoisted devDeps
```

## Traffic Camera Alert App

Full-stack React + Vite web app with Express API backend. Alerts drivers when approaching traffic cameras.

### Features
- Dark-themed interactive map (Leaflet + CartoDB dark tiles) showing camera locations from PostgreSQL
- Red light cameras (red markers) and speed cameras (amber markers) with distinct icons
- Real-time GPS tracking using browser Geolocation API with high accuracy
- Audio alerts (Web Audio API beep tones) when within 800m (warning) or 300m (danger)
- Vibration feedback on mobile devices
- Visual alert banner at top of screen with camera type and distance
- Blue radius circle around user showing detection zone
- Camera list view with filtering by type and city, sorted by distance
- Speed display (mph) and GPS accuracy indicators
- Mobile-first responsive design (Google/Apple Maps style)
- Dynamic camera discovery: automatically scans and populates cameras within 100 miles when entering new US locations using AI
- 37 seed cameras across LA, SF, San Diego, NYC, Chicago, DC, and Miami

### Architecture
- Frontend (`artifacts/camera-alert/`) fetches cameras from API via `/api/cameras/nearby`
- API server (`artifacts/api-server/`) serves camera data from PostgreSQL
- AI scan endpoint (`POST /api/cameras/scan`) uses OpenAI to discover cameras in new regions
- Region tracking prevents duplicate AI scans
- Vite proxy forwards `/api` requests to API server in development

### Database Tables
- `cameras` — id, city, state, type, location, notes, lat, lng, source, timestamps
- `scanned_regions` — id, lat, lng, radius_miles, region_key (unique), timestamp

### API Endpoints
- `GET /api/cameras/nearby?lat=&lng=&radiusMiles=` — Get cameras near a location
- `GET /api/cameras` — List all cameras
- `POST /api/cameras/scan` — AI-powered camera discovery for new regions
- `GET /api/healthz` — Health check

### Key Files
- `artifacts/camera-alert/src/hooks/useCameras.ts` — API-backed camera fetching with auto-scan
- `artifacts/camera-alert/src/hooks/useGeolocation.ts` — GPS tracking hook
- `artifacts/camera-alert/src/hooks/useAlerts.ts` — Proximity detection and alert logic
- `artifacts/camera-alert/src/components/CameraMap.tsx` — Leaflet map with markers
- `artifacts/camera-alert/src/components/AlertBanner.tsx` — Top alert notification
- `artifacts/camera-alert/src/components/BottomSheet.tsx` — Bottom control sheet
- `artifacts/camera-alert/src/components/CameraList.tsx` — Filterable camera list
- `artifacts/api-server/src/routes/cameras/index.ts` — Camera API routes

### Alert Thresholds
- Warning zone: 800m (amber alert, single tone)
- Danger zone: 300m (red pulsing alert, double tone)
- Alert cooldown: 30 seconds per camera to prevent spam

### Dependencies
- `leaflet` + `react-leaflet` — Interactive map
- `tailwindcss` — Styling
- `openai` — AI-powered camera discovery
- Express 5 + PostgreSQL + Drizzle ORM — Backend

## TypeScript & Composite Projects

Every package extends `tsconfig.base.json` which sets `composite: true`. The root `tsconfig.json` lists all packages as project references. This means:

- **Always typecheck from the root** — run `pnpm run typecheck` (which runs `tsc --build --emitDeclarationOnly`). This builds the full dependency graph so that cross-package imports resolve correctly. Running `tsc` inside a single package will fail if its dependencies haven't been built yet.
- **`emitDeclarationOnly`** — we only emit `.d.ts` files during typecheck; actual JS bundling is handled by esbuild/tsx/vite...etc, not `tsc`.
- **Project references** — when package A depends on package B, A's `tsconfig.json` must list B in its `references` array. `tsc --build` uses this to determine build order and skip up-to-date packages.

## Root Scripts

- `pnpm run build` — runs `typecheck` first, then recursively runs `build` in all packages that define it
- `pnpm run typecheck` — runs `tsc --build --emitDeclarationOnly` using project references

## Packages

### `artifacts/api-server` (`@workspace/api-server`)

Express 5 API server. Routes live in `src/routes/` and use `@workspace/api-zod` for request and response validation and `@workspace/db` for persistence.

- Entry: `src/index.ts` — reads `PORT`, starts Express
- App setup: `src/app.ts` — mounts CORS, JSON/urlencoded parsing, routes at `/api`
- Routes: `src/routes/index.ts` mounts sub-routers; cameras routes at `/cameras/*`
- Depends on: `@workspace/db`, `@workspace/api-zod`, `@workspace/integrations-openai-ai-server`
- `pnpm --filter @workspace/api-server run dev` — run the dev server
- `pnpm --filter @workspace/api-server run build` — production esbuild bundle

### `lib/db` (`@workspace/db`)

Database layer using Drizzle ORM with PostgreSQL. Exports a Drizzle client instance and schema models.

- `src/index.ts` — creates a `Pool` + Drizzle instance, exports schema
- `src/schema/index.ts` — barrel re-export of all models
- `src/schema/cameras.ts` — cameras table
- `src/schema/regions.ts` — scanned_regions table
- `drizzle.config.ts` — Drizzle Kit config (requires `DATABASE_URL`, automatically provided by Replit)

Production migrations are handled by Replit when publishing. In development, we just use `pnpm --filter @workspace/db run push`, and we fallback to `pnpm --filter @workspace/db run push-force`.

### `lib/api-spec` (`@workspace/api-spec`)

Owns the OpenAPI 3.1 spec (`openapi.yaml`) and the Orval config (`orval.config.ts`). Running codegen produces output into two sibling packages:

1. `lib/api-client-react/src/generated/` — React Query hooks + fetch client
2. `lib/api-zod/src/generated/` — Zod schemas

Run codegen: `pnpm --filter @workspace/api-spec run codegen`

### `lib/api-zod` (`@workspace/api-zod`)

Generated Zod schemas from the OpenAPI spec. Used by `api-server` for response validation.

### `lib/api-client-react` (`@workspace/api-client-react`)

Generated React Query hooks and fetch client from the OpenAPI spec.

### `lib/integrations-openai-ai-server` (`@workspace/integrations-openai-ai-server`)

OpenAI client using Replit AI Integrations. Auto-provisioned, no user API keys needed.
Uses `AI_INTEGRATIONS_OPENAI_BASE_URL` and `AI_INTEGRATIONS_OPENAI_API_KEY` env vars.

### `scripts`

Utility scripts. `seed-cameras.ts` populates initial 37 verified US camera locations.
