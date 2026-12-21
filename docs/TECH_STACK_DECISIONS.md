# CityPulse — Technology Stack Decisions

Recorded: 2026-12-19. Versions were checked against the npm registry on that date rather than copied from older tutorials.

## Runtime and framework

| Choice | Version | Why |
| --- | --- | --- |
| Next.js (App Router) | 16.5.3 | Server-rendered application shell, file-system routing, metadata routes, and a clean split between Server Components for static page chrome and Client Components for maps, charts, and local data. |
| React / React DOM | 19.3.1 | Required by Next 16; current stable. |
| TypeScript | 5.9.3 | `eslint-config-next@16.5.3` declares `typescript >=4.8.4 <6.1.0`, so TypeScript 7 would break the lint toolchain. Strict mode is enabled. |
| Node.js | 26.5.0 (local) / `>=20.9.0` engine | Satisfies Next 16's minimum. |

The app has **no Route Handlers, API routes, database server, or auth service**. Pages that need browser APIs are Client Components. `next.config.ts` sets security headers for the local Next.js server. GitHub Pages hosting uses the same App Router code as a **static export** (`output: "export"` with `GITHUB_PAGES=true`, `trailingSlash: true`, and `basePath: "/Frontend-Project-CityPulse"`), so route metadata and shells are prerendered at build time; local `npm run dev` / `npm run build` + `npm run start` still use the standard Next.js server.

## Styling and components

- **Tailwind CSS 4.3.5** with `@tailwindcss/postcss`. Tokens are CSS custom properties in `src/app/globals.css`, mapped into Tailwind through `@theme inline`. Theme switching happens through `data-theme` on `<html>`, so semantic utilities such as `bg-surface` and `text-ink` work in both themes without duplicated dark-mode class chains.
- **Radix primitives** for the pieces where behavior is hard to get right: Dialog/Sheet, Tabs, Tooltip. Buttons, inputs, selects, cards, status pills, tables, and empty states are custom components; the design is not generated from a component kit.
- **Lucide React** is the only icon family.

## Mapping

- **MapLibre GL JS 6.23.0** with named ESM imports (`import { Map } from "maplibre-gl"`). v6 requires WebGL2 and `setWorkerUrl(new URL("maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url).toString())` under Turbopack.
- The map component is loaded with `next/dynamic(..., { ssr: false })` from a Client Component.
- Sources and layers are created once per distinct logical layer, then updated through `GeoJSONSource.setData()` and visibility changes. Filtering layers never constructs a new map. Switching basemap styles re-attaches layers after `style.load`.
- Basemaps: **OpenFreeMap Liberty** (OpenStreetMap data, free, no API key) and **CARTO Dark Matter / Voyager** for dark and light alternatives, each with attribution. Raster OSM tiles are not hot-linked.
- If WebGL2 initialization fails or the context is lost, the map renders a useful fallback and the surrounding page keeps its accessible list view.

## Data and state

- **TanStack Query 5** for external requests: stale times, retry policy, cancellation through `AbortSignal`, foreground-only polling, and error states.
- **Zod 4** validates every external JSON payload before it reaches domain models. Provider adapters return normalized domain objects plus `SourceMeta`.
- **Zustand 5** (persisted) holds only small preferences: theme, language, units, data mode, map preferences, dashboard layout, recent searches, and commute settings. Hydration is explicit (`skipHydration`) to avoid SSR mismatches.
- **Dexie 4 / IndexedDB** stores structured local records: saved places, saved journeys, favorites, local incident reports (including optional image data URLs), dismissed alerts, and commute notes. Clearing local data wipes both IndexedDB and the preferences key.
- **React Hook Form + Zod** validate the journey form and the local incident report form.
- No global state is used for server data or transient UI.

## Data visualization

- **Recharts 3.11.3** for charts, loaded lazily on the client. Every chart has a title, unit, summary or description, and a table alternative where analysis depends on precise values.
- Small indicators (AQI dial, route schematic, sparklines in cards) are hand-built SVG to avoid pulling a chart runtime into the initial bundle.

## Motion

No animation library is installed. CSS transitions and keyframes cover page entrance, drawers, and state feedback. `prefers-reduced-motion` and the in-app reduced-motion preference disable non-essential motion. This keeps JavaScript smaller than adding Motion for a handful of fades.

## PWA and offline

- `app/manifest.ts` produces the web app manifest; PNG icons are committed under `public/icons/`.
- A small hand-written service worker (`public/sw.js`) caches the app shell, static assets, and a dedicated offline page. It does not cache API responses, so stale live data is never presented as current.
- Push notifications are intentionally absent: there is no push infrastructure.

## Testing and quality

- **Vitest 5 + React Testing Library + jsdom** for unit and component tests.
- **Playwright 1.66 + axe-core** for browser workflows, responsive checks, and accessibility scans.
- ESLint 9 flat config using `eslint-config-next` core-web-vitals and TypeScript presets.
- Lighthouse (or an equivalent local run) for real performance measurements, recorded in `docs/PERFORMANCE_REPORT.md` without invented numbers.

## Deliberately not chosen

- **Mapbox GL / Google Maps** — require private tokens that cannot be safely shipped in a frontend-only app.
- **Next.js Route Handlers as a proxy** — would quietly introduce a backend and hide rate-limit/terms problems.
- **Redux / a large global store** — unnecessary for this state surface.
- **A chart-per-card dashboard** — charts are added where a trend or comparison genuinely helps a decision.
