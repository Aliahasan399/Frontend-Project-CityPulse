# CityPulse — Architecture

## Rendering strategy

- **Next.js 16 App Router, prerendered static export on GitHub Pages.** Route files in `src/app/` are Server Components that export metadata and render one feature Client Component; at build time they are prerendered to HTML (`output: "export"`, `trailingSlash: true`, `basePath` from `GITHUB_PAGES=true` in `src/lib/deployment.ts`). There are **no Route Handlers, API routes, middleware proxies, databases, or auth services**. Locally, `npm run build` + `npm run start` still runs the regular Next.js server.
- Client Components are used where browser APIs are required: maps, charts, geolocation, IndexedDB, preferences, forms, dialogs, and data fetching. All interactive workspaces live in `src/features/<module>/`.
- `src/app/layout.tsx` loads three fonts through `next/font/google` (Bricolage Grotesque, Instrument Sans, Noto Sans Bengali), applies metadata/viewport settings, and mounts `AppProviders`.
- `next.config.ts` adds basic security headers (`nosniff`, frame denial, referrer policy, permissions policy) for the local Next.js server only; GitHub Pages does not apply custom response headers. No CSP is shipped because no CSP was verified against MapLibre workers, inline bootstrap script, and remote style/glyph hosts.
- `src/lib/deployment.ts` centralises the build-time hosting flag (`GITHUB_PAGES`), the `/Frontend-Project-CityPulse` base path, `SITE_ORIGIN`, and `withBasePath()`. `next.config.ts` inlines `GITHUB_PAGES` into client bundles so the service-worker registration uses the same prefix. `src/app/manifest.ts`, `robots.ts`, `sitemap.ts` and `layout.tsx` derive their URLs from it; the build-time flag is also set for the static export build in `.github/workflows/deploy.yml`.

## Request and data flow

```
Server shell (metadata, page chrome)
        │
        ▼
Feature Client Component (src/features/*)
        │  hooks: useWeather, useAirQuality, useNearby, useLocal..., useGeolocation
        ├──► TanStack Query ──► Provider adapter (src/lib/providers/*) ──► External HTTP API
        │                            │  Zod validation → normalized domain model + SourceMeta
        ├──► Demo fixtures (src/data/demo/*) → same domain models, status = "simulated"
        ├──► Zustand persisted store (small preferences)
        └──► Dexie / IndexedDB (structured local records) + localStorage preferences key
```

### Data modes

`dataMode` is a persisted preference: `"demo"` (first-run default) or `"live"`.

- **Demo:** every module reads deterministic fixtures from `src/data/demo/`. Every fixture carries `status: "simulated"` and a `SourceMeta` explaining its limits.
- **Live / available data:** weather and air quality call Open-Meteo directly from the browser; nearby services query Overpass on explicit user action; maps show geolocation, curated reference places, and saved places. Demo-only modules render an explicit unavailable state with a button to switch to demo mode. Failed live requests render an error state with retry; they are never replaced with demo values.
- Both modes share the same domain types and panels; only the providers/data source changes.

### Provider adapters

| File | Provider | Validation | Notes |
| --- | --- | --- | --- |
| `src/lib/providers/weather.ts` | Open-Meteo Forecast API | `forecastSchema` with Zod | Current, hourly (next 24 h), daily (7 days) normalized; timestamps without offset parsed as Dhaka local time and stored as UTC ISO. |
| `src/lib/providers/air-quality.ts` | Open-Meteo Air Quality API | `airQualitySchema` | Current pollutants + 168 hourly history values; nulls preserved; station marked as modeled grid point (`isDemo: false`). |
| `src/lib/providers/nearby.ts` | Overpass API (`overpass-api.de`) | `overpassSchema` | One category per explicit request, bounded radius, capped result count. Names/categories from OSM tags only. |
| `src/lib/providers/geocoding.ts` | Photon (Komoot, OSM data) | `photonResponseSchema` | Only called on explicit submit in global search; results constrained to a Greater Dhaka bounding box. |
| `src/lib/providers/errors.ts` | — | — | `ProviderError` with `kind` (`network`, `http`, `validation`, `timeout`, `unsupported`) and normalized messages. |

`SourceMeta` (in `src/types/domain.ts`) carries provider, dataset, original URL, observed/retrieved timestamps, cadence, status (`live | delayed | scheduled | historical | estimated | simulated | unavailable`), coverage, units, attribution, licence, and notes. The directory in `src/data/sources.ts` is rendered at `/sources`.

### Caching and polling

TanStack Query defaults: `staleTime` 5 minutes, `gcTime` 30 minutes, one retry, no refetch on window focus, and **no polling in background tabs** (`refetchIntervalInBackground: false`). Live weather/air queries override `staleTime` to 10 minutes and poll at 10 / 15 minutes only while visible. Nearby Overpass results are stale for 5 minutes; geocoding is only a manual submit. No WebSocket or SSE connection is simulated.

### Routing engine

`src/lib/routing.ts` is a pure client-side demonstration planner:

1. Builds a graph from a curated gazetteer, 35 demo stops, six routes, and walking transfers.
2. Adds access/egress walking edges within 1.6 km and transfer edges within 0.55 km.
3. Runs Dijkstra for several preference variants (fastest, cheapest, fewest transfers, least walking, lower emissions, step-free) and deduplicates candidate journeys.
4. Emits direct walk/cycle/car options and transit itineraries with per-leg waits, fares, distance, emissions, geometry, warnings, and assumptions.
5. Ranks by the selected preference and returns at most four options.

The calculation is deterministic for a given date/time and is always labelled `simulated`. Full assumptions are exported in `ROUTING_ASSUMPTIONS`.

## State ownership

| Concern | Owner | Persistence |
| --- | --- | --- |
| Theme, language, units, data mode, map style/layers, dashboard layout, recent searches/locations, commute config | `useAppStore` (Zustand `persist`) | `localStorage` key `citypulse-preferences`, versioned, hydrated after mount |
| Remote/demo query results | TanStack Query cache | In-memory only |
| Saved places, saved journeys + notes, local reports + photos, favorites, dismissed alerts | Dexie database `citypulse-local` | IndexedDB |
| Selected map feature, filters, view mode, dialogs | Local component state / URL search params | URL for shareable planner, analytics, explore focus, alert deep links, environment station, traffic corridor |
| Derived/display-only computations | `useMemo` in feature components or pure functions in `src/lib` | None |

No global store holds remote data. No context is used for data fetching.

## Feature layout

```
src/
  app/                    route shells, metadata, manifest, error/loading/not-found
  components/
    charts/               Recharts wrapper (dynamic, ssr:false)
    layout/               sidebar, topbar, mobile nav/menu, global search, notifications
    map/                  CityMap (MapLibre), MapPanel dynamic wrapper, types, layers
    providers/            QueryClient + tooltip + toast + preference sync + SW registration
    shared/               brand mark, page header, data mode controls, weather glyph
    ui/                   button, badge, panel, dialog/sheet, tabs, tooltip, inputs, switch, segmented, toast, states
  data/                   cities, gazetteer, sources, demo fixtures
  features/               dashboard, explore, journeys, transit, traffic, environment, weather,
                          alerts, nearby, analytics, my-city, settings, sources, about
  hooks/                  weather, air quality, nearby, geolocation, online, system theme, local data, hydration
  i18n/                   en/bn dictionaries + translation hook
  lib/                    format, geo, air-quality, traffic, weather, routing, export, db, theme, search-index,
                          providers/*, maps/styles
  store/                  Zustand app store
  types/                  domain models
```

## Map architecture (`src/components/map/city-map.tsx`)

- MapLibre GL JS 6 is loaded only in the browser via `next/dynamic(..., { ssr: false })` behind `MapPanel`. Low-data mode or WebGL failure renders a useful fallback; list views remain available.
- The worker URL is set once at module load: `setWorkerUrl(new URL("maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url).toString())` (required by v6/Turbopack).
- Map instance is created **once** in an effect. Data and layer changes call `GeoJSONSource.setData()` and `setLayoutProperty("visibility", …)`; only missing sources trigger a layer rebuild. Style changes call `map.setStyle()` and re-attach overlays on `style.load`.
- Point layers use clustered GeoJSON sources with circle/count layers, selected halos, and hidden-cluster filters. Line layers use casing, main, and selected-highlight layers. Colours are data-driven; severity is always also labelled in adjacent UI.
- Click handling is registered once on the map and uses `queryRenderedFeatures` across overlay layers. Clusters expand via `getClusterExpansionZoom`.
- Map controls (zoom in/out, fit visible data) are accessible HTML buttons. Coordinate-location marks use a DOM marker.
- Basemap styles: OpenFreeMap Liberty, CARTO Dark Matter, CARTO Voyager. Attribution is kept visible and styled for contrast.

## Local data and privacy

Dexie schema (`src/lib/db.ts`):

- `savedPlaces`: id, category, createdAt
- `savedJourneys`: id, savedAt
- `reports`: id, createdAt (optional image stored as data URL, limited to 1.5 MB before reading)
- `favorites`: key (`kind:entityId`), kind, entityId
- `dismissedAlerts`: id

`exportLocalData()` bundles preferences and all tables as JSON. `clearAllLocalData()` clears every table, removes the preferences key, and resets in-memory preferences. No analytics, telemetry, cookies, or external storage calls exist.

## PWA and offline

- `src/app/manifest.ts` serves a standalone manifest with PNG icons (any + maskable) and three shortcuts.
- `public/sw.js` caches `/`, `/offline.html`, favicon, and icons at install; runtime caches only same-origin `/_next/static/*`, `/icons/*`, and `/favicon.svg`. Navigation requests are network-first with cached fallback. **External API responses and RSC payloads are never cached by the service worker.**
- `ServiceWorkerRegister` registers `/sw.js` only in production builds.
- `useOnlineStatus` shows an offline banner; cached local data and already-loaded pages continue to work.

## Internationalization

`src/i18n/dictionaries.ts` contains a flat English dictionary and a complete Bangla counterpart typed as `Record<TranslationKey, string>`, so missing Bangla keys fail TypeScript. `useTranslation()` provides `t(key, vars)` with `{var}` interpolation. Navigation, headings, controls, status labels, guidance, empty/error states, settings, and page descriptions are translated. Dataset names, station/route proper nouns, and technical provenance values remain in their published form; the About page states this limitation. Bangla uses Noto Sans Bengali and `:lang(bn)` typography overrides.

## Error handling

- `src/app/error.tsx` is the route-level error boundary; `src/app/not-found.tsx` handles unknown routes inside the shell.
- Async UI states use `LoadingBlock`/`Skeleton`, `ErrorState` with retry, and `EmptyState` with next action.
- Query adapters normalize errors to `ProviderError`; UI shows provider messages without silent fallbacks.
- Provider failures are isolated per query so one failing module does not break unrelated widgets (Dashboard widgets render their own error states).
