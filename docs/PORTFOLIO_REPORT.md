# CityPulse — Final Engineering Report

Date: 2026-12-21 · Repository: [Aliahasan399/Frontend-Project-CityPulse](https://github.com/Aliahasan399/Frontend-Project-CityPulse) · Local path: `F:\FrontendProject(CityPulse)`

## A. Project summary

**CityPulse** is a frontend-first urban mobility and public-intelligence platform for Dhaka, built around the tagline *Understand Your City. Move Smarter.* It combines a city command center, interactive MapLibre map, multimodal journey comparison, public-transport reference, traffic analysis, air quality, weather, alerts with private local reports, nearby services, an analytics/export lab, a local-first commuter workspace, settings, and a data-source directory.

It solves the everyday problem of checking several disconnected sources for "what is Dhaka like right now, and how should I move?" — without inventing live data. Weather and air quality use verified live Open-Meteo APIs, nearby services use on-demand OpenStreetMap queries (Overpass with bounded Nominatim fallback), and every unavailable feed is either clearly labelled demonstration data or explicitly marked unavailable. There is **no backend, no database server, no auth service, and no tracking**.

## B. Implemented features

### Completed

- **Command center (`/`)**: time-aware greeting, city pulse strip, interactive map widget, demo alerts rail, air quality, weather, travel-time comparison, transit snapshot, commute widget, nearby essentials; widget show/hide, reorder (up/down), compact density, reset; persisted locally.
- **Explore (`/explore`)**: MapLibre GL JS 6 map with 3 basemap styles, 10 toggleable layers (traffic, metro, bus stops, bus routes, air stations, incidents, roadworks, services, saved, reference places), clustering, selection, zoom-to-fit, geolocation, gazetteer search, details panel, mobile layer/details sheets, and full Map/List parity with text filter. Live mode disables demo layers and keeps reference/saved layers.
- **Journey planner (`/journeys`)**: six location/mode inputs, all six modes, six preferences, demo graph router (Dijkstra variants), up to four alternatives, leg-by-leg timeline, warnings, assumptions disclosure, comparison table, shareable URL with URL-encoded state, recent planner searches, saved journeys with private notes.
- **Public transport (`/transit`, `/transit/[id]`)**: six demo routes (MRT Line 6 reference sequence, four bus routes, commuter rail), search/filter, favorite routes, detailed stop sequence, per-stop details, route facts, source/verification panel, step-free flags labelled as demo. No fake live vehicles.
- **Traffic intelligence (`/traffic`)**: six demo corridors, congestion map, severity labels + colours, corridor list, demo hour filter, saved corridors, hourly profile, peak windows, citywide comparison, seven-day demo comparison. Honest unavailable state in live mode.
- **Air & environment (`/environment`)**: live Open-Meteo CAMS grid-point AQI or six demo stations, gauge with US AQI category/guidance, station map/list, 7-day hourly AQI/PM2.5 chart, pollutant bars, full scale legend, timestamps and source notes.
- **Weather (`/weather`)**: live Open-Meteo forecast or demo scenario, current details, 24-hour strip, seven-day ranges, sunrise/sunset, forecast-derived travel considerations, saved-place forecast selector, provider metadata.
- **Alerts (`/alerts`)**: 10 demo alerts with search, category/location filters, sort, bookmark, local dismiss/restore, detail panel/sheet, map link; plus private local incident report form (React Hook Form + Zod, optional image) stored in IndexedDB, with the required "not submitted" notice.
- **Nearby essential services (`/nearby`)**: eight categories, center selection (Shahbagh, URL coordinates, geolocation, saved places), radius 1–5 km, Map/List parity, sorted distances, details, save place, OSM directions/element links, attribution and disclaimer. Live provider is on-demand Overpass with validated Nominatim fallback; demo fixtures otherwise.
- **Analytics lab (`/analytics`)**: metric/area/range/chart-type controls, URL-encoded state, lazy Recharts area/line/bar chart, table view, summary stats, provenance, CSV/JSON/Markdown summary downloads.
- **My City (`/my-city`)**: add/remove saved places, home/work designation, favorite routes/corridors/alerts, saved journeys with editable local notes, regular commute comparison (weekly/monthly time & cost, savings, explicit assumptions), recent searches/locations, JSON data export, delete-all confirmation.
- **Settings (`/settings`)**: dark/light/system theme, English/Bangla, km/mi, °C/°F, default city (Dhaka; others disabled), map basemap, reduced motion, low-data mode, dashboard reset, data mode, notification/offline explanations, export/delete.
- **Data sources (`/sources`)**: 15-dataset directory with provider, dataset, source URL, update cadence, coverage, units, licence, attribution, observed/retrieved timestamps/notes, status filter + search, deep-link anchors, limitations.
- **About (`/about`)**: product principles, module status, data truths, architecture, stack, quality commitments, honest limitations.
- **Platform**: 404/error/loading boundaries, PWA manifest + icons, service worker offline shell, offline banner, command search (`Ctrl/⌘+K` + Photon explicit submit), notification center, city selector, tooltip system, toasts, mobile bottom navigation, more sheet.
- **Documentation & QA**: README, architecture/testing/performance/accessibility reports, data feasibility/tech/design docs, screenshots, Lighthouse/axe/performance artifacts, unit/component tests, E2E tests, QA scripts.

### Not implemented (intentionally out of scope or unavailable)

- Official Dhaka live traffic, bus/metro vehicle tracking, incident feeds, or GTFS/GTFS-RT adapters (no verified public browser-accessible feed).
- Real arrival-by journey planning, real fares/timetables, official accessibility audits.
- User accounts/cloud sync, browser push notifications (no backend/push infrastructure).
- Additional cities beyond Dhaka (architecture and selector are ready; data is not configured).
- Public hosting: deployed to GitHub Pages as a static export at https://aliahasan399.github.io/Frontend-Project-CityPulse/ by `.github/workflows/deploy.yml`; local production builds are also verified (see section L).

## C. Architecture

- **Rendering:** Next.js 16 App Router Server Components for route metadata/shells; focused Client Components in `src/features/` for maps, charts, forms, storage, and queries. No API routes or Route Handlers.
- **Data layer:** typed provider adapters under `src/lib/providers/` validate external JSON with Zod and return normalized domain models + `SourceMeta`; TanStack Query owns caching/retry/cancellation/foreground-only polling. Demo fixtures share the same domain types with `status: "simulated"`.
- **State ownership:** Zustand persisted store for small preferences only; Dexie/IndexedDB for places, journeys, reports, favorites, dismissed alerts; URL search params for shareable views; local component state for transient UI.
- **Map:** MapLibre GL JS 6 loaded lazily with `next/dynamic(ssr:false)` and bundler worker URL; one map instance; active-layer-only clustered sources; in-place `setData`/visibility updates; style switch re-attachment; list fallback + WebGL/low-data fallback.
- **Charts:** one lazy Recharts primitive; lightweight SVG/CSS for small indicators.
- **PWA/offline:** manifest route + hand-written service worker caching shell/static assets only, never API responses.
- **i18n:** flat typed dictionaries (`en` + complete `bn`) and `useTranslation` hook; Noto Sans Bengali support.

See `docs/ARCHITECTURE.md` and `docs/TECH_STACK_DECISIONS.md`.

## D. Technology (actual installed versions)

Next.js 16.5.3, React 19.3.1, TypeScript 5.9.3 (strict), Tailwind CSS 4.3.5, MapLibre GL JS 6.23.0, Recharts 3.11.3, TanStack Query 5.108.9, Zustand 5.1.0, Dexie 4.4.7 + dexie-react-hooks 4.4.0, Zod 4.6.7, React Hook Form 7.94.0 + @hookform/resolvers 7.0.22, Radix Dialog/Tabs/Tooltip/Popover, Lucide React 1.94.0, clsx 2.1.1, Vitest 5.1.2, Testing Library, jsdom 31.3.0, Playwright 1.66.1, @axe-core/playwright 4.14.1, ESLint 9.39.5 + eslint-config-next 16.5.3. Node 26.5.0 / npm 11.17.0 locally. No paid dependencies or API keys.

## E. Data integrations

| Provider / source | Supplies | Status in app | Auth | Limitations / attribution |
| --- | --- | --- | --- | --- |
| Open-Meteo Forecast API | Current weather, hourly 24 h, daily 7 days | **Live** (`/weather`, dashboard) | None | Free non-commercial, CC BY 4.0; model output; direct browser calls; attribution "Weather data by Open-Meteo.com" |
| Open-Meteo Air Quality API (CAMS) | Current pollutants + 168 h hourly history | **Live** (`/environment`, dashboard, analytics) | None | Modeled grid point at ~23.81°N, 90.41°E, not a physical station; CC BY 4.0; attribution Open-Meteo/CAMS |
| OpenStreetMap via Overpass API | Nearby places for selected category/radius | **Live on demand** (`/nearby` live mode) | None | CORS enabled; shared public service can be busy (502/406 seen); ODbL; attribution © OpenStreetMap contributors |
| OpenStreetMap via Nominatim (bounded fallback) | Same nearby category search when Overpass fails | **Live fallback, explicit action only** | None | Structured query + bounded viewbox + radius filter; ODbL + Nominatim policy; labelled fallback attribution |
| Photon (Komoot) over OSM | Explicit-submit address search in global search | **Live, explicit submit** | None | No keystroke autocomplete; constrained to Greater Dhaka bounds; OSM attribution |
| OpenFreeMap Liberty / CARTO Dark Matter & Voyager | Basemap vector styles | **Live basemap** | None | Attribution retained in map; non-commercial portfolio usage |
| CityPulse demo datasets | Traffic, transit routes/timetables, demo air stations, demo weather, demo nearby set, demo alerts, demo routing, demo stations | **Demo only** — `simulated` | N/A | Authored fixtures; never shown as live; detailed in `/sources` |
| Curated Dhaka gazetteer | Search locations and planner endpoints | **Static reference** (`historical`) | N/A | Approximate coordinates; MIT project data |

Demo-only modules: journey planner, public transport (including live vehicle tracking), traffic, and city alerts in live mode. Analytics and dashboard are mixed by explicit mode.

## F. Testing (actual final results)

- `npm run typecheck` → passed, 0 errors.
- `npm run lint` → passed, 0 errors/warnings.
- `npm test` → **11 files, 69 tests passed** (Unit + component).
- `npm run build` → passed; 23 routes generated (static + 6 SSG transit detail pages).
- `npx playwright test` (full) → **47 passed** in 5.9 min:
  - 17 smoke tests (all routes, 404, manifest/offline, no console errors/overflow)
  - 11 workflow tests (dashboard customization, theme/language persistence, search→Explore, layers/live restrictions, planner save/note, alerts/local report, environment station, analytics exports, live provider mock + failure, nearby, commute + delete all data)
  - 16 accessibility tests (axe on 15 pages + keyboard flow)
  - 3 mobile Chrome tests (390×844)
- Standalone axe audit: 15/15 pages clean.
- Live browser smoke (no mocks): Open-Meteo weather 19°C / live badge, air quality AQI 160 / grid-point note, Overpass nearby 30 pharmacies, 0 console errors — `docs/live-smoke-result.json`.
- Screenshot sweep: 15 desktop + 6 mobile routes, 0 console errors, 0 overflow, all 200.

Full details: `docs/TESTING.md`.

## G. Performance (actual measurements)

- Desktop Chromium (new context per route): TTFB 8–11 ms; FCP 192–392 ms; LCP 392–872 ms; CLS 0–0.0508; initial transfer 592–612 KB.
- Mobile-throttled (4× CPU, ~1.6 Mbps/150 ms): dashboard FCP 2.1 s / LCP 3.1 s / CLS 0.046; Explore LCP 7.0 s (MapLibre style/tiles/worker boot).
- Lighthouse: `/` mobile simulated **69 / 100 / 100 / 100** (Perf/A11y/BP/SEO), `/` desktop **70 / 100 / 100 / 100**, `/journeys` desktop **98 / 100 / 100 / 100**, `/journeys` mobile simulated **51 / 100 / 100 / 100**.
- Active-layer-only map sources reduced simulated-mobile home TBT from 7.13 s to ~4.1–4.6 s. Remaining bottleneck is MapLibre initial boot on CPU-throttled devices. Details and raw artifacts: `docs/PERFORMANCE_REPORT.md`, `docs/lighthouse-*.json`, `docs/performance-metrics.json`.

## H. Security and privacy

- No accounts, cookies, analytics scripts, or server storage. External calls go directly from browser to Open-Meteo, Overpass, Nominatim, Photon, and basemap providers.
- Local data: IndexedDB (`citypulse-local`: saved places, journeys + notes, reports + optional photo data URL ≤1.5 MB before read, favorites, dismissed alerts) and localStorage key `citypulse-preferences`. Export JSON or delete all from My City/Settings.
- No secrets in client bundle; `.env.example` documents optional public variables only. External URLs are validated with `safeExternalUrl` (http/https) and opened with `noopener noreferrer`. React escapes rendered text; no `dangerouslySetInnerHTML` except the static theme bootstrap script constant. Security headers configured in `next.config.ts` apply to the local `next start` server only — GitHub Pages does not serve custom response headers, so production relies on HTTPS, static files, and client-side validation. Zod validates all external JSON.
- Dependency audit at install: 0 vulnerabilities (`npm install` output reported `found 0 vulnerabilities` on 2026-12-19); final `npm audit` not re-run in this session.

## I. Remaining limitations

1. Traffic, transit, journey routing, and city alerts are demonstration-only because no documented public Dhaka feeds were available.
2. Journey planner uses a small curated network and fixed assumptions; not navigation.
3. Open-Meteo free tier is non-commercial; air quality is modeled CAMS data at a grid point, not a street monitor.
4. Overpass/Nominatim/Photon are shared public services; availability varies (Overpass outage observed and fallback added).
5. Bengali translation covers interface copy/guidance; proper nouns and dataset metadata stay English.
6. Only dark-theme default, Chromium desktop + mobile were axe/E2E-scanned; Firefox/Safari, separate light-theme axe scan, and screen-reader testing were not run.
7. MapLibre boot cost on heavily throttled mobile remains high on map pages.
8. GitHub Pages is static hosting: no Next.js runtime, no request-time SSR, no `headers()`/redirects, and no custom domain or real-user monitoring. Lighthouse and paint metrics were measured on the local production build, not on the public URL.
9. Offline E2E navigation across every route is not automated; the static-export browser check verifies cached home, the offline fallback for an uncached route, cache-version cleanup, and recovery when back online.
10. Single city (Dhaka) configured.

## J. Run instructions

```powershell
cd "F:\FrontendProject(CityPulse)"
npm install
npm run dev        # development on http://localhost:3000
npm run build      # production build
npm run start      # serve production build
npm run typecheck
npm run lint
npm test           # Vitest: 69 tests
npm run test:e2e   # Playwright; starts/reuses http://localhost:3000 (Chrome channel required)
npm run qa:screens # screenshot sweep (server must be running)
npm run qa:perf    # paint/resource metrics
npm run qa:axe     # standalone axe audit
npm run qa:live    # real provider smoke on localhost:3000
```

Optional env vars: see `.env.example` (`NEXT_PUBLIC_MAP_STYLE_URL`, `NEXT_PUBLIC_REPOSITORY_URL`). Nothing is required to run in demo mode.

## K. Portfolio readiness

This project demonstrates: product thinking and information architecture; distinctive responsive design with tokenized dark/light themes; strict TypeScript domain modeling; provider-adapter architecture with runtime validation and honest data status handling; MapLibre GL JS 6 integration with clustering, layers, geolocation, map/list parity and performance-aware source updates; Recharts visualization with data tables and export; TanStack Query caching/error handling; IndexedDB local-first workflows; URL-shareable state; PWA/offline fundamentals; English/Bangla i18n; WCAG 2.2 AA-targeted accessibility with automated proof; unit/component/E2E testing; and disciplined documentation of limitations and measured performance.

It is a credible senior-frontend portfolio piece specifically because it does **not** pretend to have live Dhaka traffic or transit data, and because every claim in this report maps to a file, test, or measured artifact in the repository.

## L. Deployment (GitHub Pages)

- **Public URL:** https://aliahasan399.github.io/Frontend-Project-CityPulse/ · **Repository:** https://github.com/Aliahasan399/Frontend-Project-CityPulse · **Provider:** GitHub Pages · **Method:** GitHub Actions workflow `.github/workflows/deploy.yml` with a Next.js static export.
- **Base path:** `GITHUB_PAGES=true` (set in the workflow's build step) enables `output: "export"`, `trailingSlash: true`, `basePath: "/Frontend-Project-CityPulse"`, `images: { unoptimized: true }`, and inlines the flag into client bundles via `next.config.ts` `env`. Local dev/build keep the domain root. Central helper: `src/lib/deployment.ts` (`withBasePath`, `SITE_ORIGIN`).
- **PWA:** `manifest.webmanifest` start_url/scope/icons/shortcuts use the base path; the worker registers at `/Frontend-Project-CityPulse/sw.js` with scope `/Frontend-Project-CityPulse/`; `public/sw.js` derives its scope from `self.registration.scope`, precaches scoped URLs, removes old `citypulse-shell-*` caches on activation, and `offline.html` links home relatively.
- **SEO:** `src/app/robots.ts` and `src/app/sitemap.ts` emit production URLs under the project path; layout metadata uses `metadataBase` and `./` canonical/OG URLs so each route gets its own canonical.
- **Workflow:** checkout → Node 22 → `npm ci` → `npm run typecheck` → `npm run lint` → `npm test` → `npm run build` (`GITHUB_PAGES=true`) → `node scripts/verify-static-export.mjs` → `actions/configure-pages` → `actions/upload-pages-artifact` (`path: out`) → `actions/deploy-pages` in the `github-pages` environment. Permissions: `contents: read` at workflow level; `pages: write` + `id-token: write` only on the deploy job; concurrency group `pages`.
- **Static verification:** `scripts/verify-static-export.mjs` checks 22 HTML files, 1,067 local references, prefixed assets, manifest, worker scope logic, robots and sitemap. `scripts/verify-static-browser.mjs` (against `scripts/serve-static.mjs` mounting `out/` at the project path) confirmed all 15 routes return 200 with correct headings, no console errors and no horizontal overflow; MapLibre canvas + OpenFreeMap tiles; live Open-Meteo weather (17°C) and AQI (160), Overpass nearby pharmacies and Photon search; service worker active at the project scope, stale cache removed on re-registration, offline fallback, 404 page, theme/Bangla persistence, saved-alert IndexedDB persistence, and mobile overflow checks. Raw evidence: `docs/static-export-verification.json`.
- **GitHub configuration:** Pages publishing source was not enabled before the first workflow run; it was enabled through the GitHub API (`POST /repos/.../pages` with `build_type=workflow`), and the run was re-executed. Pages API now reports `build_type: workflow`, `https_enforced: true`, `html_url: https://aliahasan399.github.io/Frontend-Project-CityPulse/`.
- **Workflow runs:** https://github.com/Aliahasan399/Frontend-Project-CityPulse/actions/runs/50869578016 (deployment commit `7ed5d41`) and https://github.com/Aliahasan399/Frontend-Project-CityPulse/actions/runs/50870917018 (documentation commit `c2ca41d`, redeployed automatically on push to `main`) — both runs: `Verify and export` (checkout, Node 22, `npm ci`, typecheck, lint, 69 unit tests, Pages build, static output verification, configure-pages, upload-pages-artifact) and `Deploy to GitHub Pages` **success**. Only annotation: GitHub's notice that Node.js 20-based actions are deprecated and run on Node 24; no failure.
- **Public-site verification:** `scripts/verify-static-browser.mjs` was run against `https://aliahasan399.github.io/Frontend-Project-CityPulse/` after deployment; raw evidence in `docs/public-site-verification.json`. All 15 routes returned HTTP 200 with expected headings, 0 console errors and 0px overflow; MapLibre rendered with OpenFreeMap tiles; Open-Meteo weather 17°C and AQI 160, Overpass nearby pharmacies (30) and Photon search (5 results for "Dhanmondi") worked in the browser; manifest + icons 200, worker active at the project scope, old cache removed on re-registration, offline home + offline fallback + online recovery worked; Bangla + theme persisted across reload, bookmarked alert persisted in IndexedDB; custom 404 returned HTTP 404; 390×844 mobile routes had 0px overflow. Direct fetches: `robots.txt`, `sitemap.xml`, `manifest.webmanifest` 200; `/explore/` canonical is `https://aliahasan399.github.io/Frontend-Project-CityPulse/explore/`.
- **Public paint sample (desktop Chromium, one cold visit):** TTFB ~118 ms, DOMContentLoaded ~239 ms, load ~677 ms, LCP ~1.34 s, CLS 0, ~572 KB transferred. GitHub Pages responded with `cache-control: max-age=600` and no `X-Frame-Options` / `X-Content-Type-Options` headers (confirming the `headers()` limitation).
- **Limits:** GitHub Pages has no runtime Next.js server — no Route Handlers, Server Actions, request-time SSR, middleware, redirects, or `headers()`; external providers are reached directly from the browser and may be slow or unavailable; public-site Lighthouse has not been measured separately from the local build.
