# CityPulse

### Understand Your City. Move Smarter.

**CityPulse** is a frontend-first urban mobility and public-intelligence platform for **Dhaka, Bangladesh** — built as a production-quality portfolio project with React, Next.js, TypeScript, MapLibre GL JS, accessible data visualization, and a local-first personal workspace.

It brings weather, air quality, public-transport reference, traffic analysis, journey comparison, alerts, nearby services, analytics, and private saved data into one coherent city companion. Every number tells you where it came from and whether it is **live**, **delayed**, **historical**, or **simulated**.

> **Live site:** [https://aliahasan399.github.io/Frontend-Project-CityPulse/](https://aliahasan399.github.io/Frontend-Project-CityPulse/) — deployed to GitHub Pages by GitHub Actions (static export of the Next.js app under the project base path `/Frontend-Project-CityPulse/`). See [Deployment](#deployment-github-pages) for how it is built and what Pages does not support.

![CityPulse command center — dark theme](docs/screenshots/desktop-dashboard.png)

## Why this project stands out

- **Honest data architecture, not fake live feeds.** Weather and air quality use live Open-Meteo APIs; nearby services query OpenStreetMap on demand; traffic, transit, routing, and city alerts are clearly labelled demonstration datasets because no verified public Dhaka feeds are available. Live failures show error/retry states — never silently swapped demo values.
- **A real map workspace.** MapLibre GL JS 6 with pan/zoom, three basemap styles, 10 independently toggleable layers, marker clustering, selection, zoom-to-fit, geolocation, mobile sheets, and a full accessible list view.
- **A working multimodal journey comparator.** An in-browser graph router (direct walks, cycles, cars + bus/metro/train combinations, transfers, step-free and lower-emission variants) with explained assumptions, comparison table, shareable URL, save/notes.
- **Local-first personal data.** Saved places, journeys with notes, favorites, commute comparison, and private incident reports (with optional photo) live in IndexedDB. Export as JSON or delete everything from Settings.
- **Bilingual interface.** English and Bangla navigation, labels, guidance, and settings through a typed dictionary (`Record<TranslationKey, string>`), with Noto Sans Bengali.
- **Evidence-backed quality.** 69 Vitest tests, 47 Playwright tests (Chromium desktop + mobile), axe scans on 15 routes with zero serious/critical violations, Lighthouse Accessibility 100, PWA shell, and documented performance measurements.

## Features

| Module | Route | What it does |
| --- | --- | --- |
| Command center | `/` | City pulse strip, interactive map, alerts, air quality, weather, travel comparison, transit snapshot, commute widget, nearby places; hide/reorder/compact widgets, reset layout. |
| Explore map | `/explore` | Interactive city map with layers (traffic, metro, bus stops/routes, air stations, incidents, roadworks, services, saved, reference places), clustering, geolocation, gazetteer search, map/list parity, mobile sheets. |
| Journey planner | `/journeys` | Compare demo multimodal routes by time, cost, walking, transfers, stops, distance, emissions; preference selector; assumptions; shareable URLs; save with notes. |
| Public transport | `/transit`, `/transit/[id]` | Metro/bus/train demo routes, search + mode filters, favorites, stop sequence, stop details, route facts, source status. No fictional live vehicles. |
| Traffic | `/traffic` | Demo corridor map + list, saved corridors, demo hour selector, hourly congestion chart, peak windows, weekly rhythm; honest unavailable state in live mode. |
| Air & environment | `/environment` | Live Open-Meteo (CAMS) grid-point AQI or six demo stations; gauge, category guidance, station map/list, 7-day hourly chart, pollutant details, scale legend. |
| Weather | `/weather` | Live forecast or demo outlook; current conditions, 24-hour strip, 7-day forecast, travel considerations, saved-place weather, source metadata. |
| Alerts | `/alerts` | Demo alerts with search, category/location filters, sort, bookmarks, dismiss/restore, details; private local incident reports stored on-device. |
| Nearby services | `/nearby` | Hospitals, pharmacies, police, fire, metro/rail, bus stops, parking, parks. Live Overpass queries (with bounded Nominatim fallback) or demo set; radius, map/list, distances, save, directions. |
| Analytics lab | `/analytics` | Metric/area/range/chart-type controls, lazy Recharts chart, table view, summary stats, provenance, CSV/JSON/Markdown export, shareable URL. |
| My City | `/my-city` | Saved places (home/work/favorite), saved journeys + notes, favorites, recent activity, regular commute comparison with explicit calculations, JSON export, delete-all. |
| Settings | `/settings` | Theme, language, units, default city, basemap, reduced motion, low-data mode, dashboard reset, data mode, local data management. |
| Data sources | `/sources` | 15-dataset directory with provider, URL, cadence, coverage, units, licence, attribution, status, filter/search, and limitations. |
| About | `/about` | Product principles, module status, data truths, architecture, stack, quality practices, limitations. |

Global features: command search (`Ctrl/⌘+K`) with gazetteer results and explicit Photon address search; notification center; data-mode banner/switch; mobile bottom nav + More sheet; installable PWA manifest; offline shell; skip link; reduced motion; light/dark themes; English/Bangla.

## Screenshots

All screenshots were captured from the production build with `scripts/capture-screens.mjs` (1440×900 desktop, 390×844 mobile DPR 2). More in [`docs/screenshots/`](docs/screenshots).

| Explore map | Journey planner |
| --- | --- |
| ![Explore map](docs/screenshots/desktop-explore.png) | ![Journey planner](docs/screenshots/desktop-journeys.png) |

| Air & environment | Analytics lab |
| --- | --- |
| ![Air and environment](docs/screenshots/desktop-environment.png) | ![Analytics lab](docs/screenshots/desktop-analytics.png) |

| Traffic | Alerts & local reports |
| --- | --- |
| ![Traffic](docs/screenshots/desktop-traffic.png) | ![Alerts](docs/screenshots/desktop-alerts.png) |

| Nearby services | Data sources |
| --- | --- |
| ![Nearby services](docs/screenshots/desktop-nearby.png) | ![Data sources](docs/screenshots/desktop-sources.png) |

| Mobile dashboard | Mobile explore |
| --- | --- |
| <img src="docs/screenshots/mobile-dashboard.png" alt="Mobile dashboard" width="300" /> | <img src="docs/screenshots/mobile-explore.png" alt="Mobile explore" width="300" /> |

## Technology stack

- **Core:** Next.js 16.5.3 (App Router), React 19.3.1, TypeScript 5.9.3 (strict), Node ≥ 20.9
- **Styling:** Tailwind CSS 4.3.5, CSS custom-property design tokens, light/dark themes, Radix Dialog/Tabs/Tooltip/Popover primitives, Lucide icons
- **Mapping:** MapLibre GL JS 6.23.0 (WebGL2, ESM worker URL for Turbopack), OpenFreeMap Liberty + CARTO Dark Matter/Voyager basemaps
- **Data & state:** TanStack Query 5, Zustand 5 (persisted preferences), Dexie 4/IndexedDB, Zod 4, React Hook Form 7
- **Charts:** Recharts 3.11.3, lazy loaded; custom SVG/HTML indicators
- **Quality:** Vitest 5, Testing Library, Playwright 1.66 (Chrome channel), axe-core, ESLint 9 + eslint-config-next, Lighthouse CLI

Rationale and version checks: [`docs/TECH_STACK_DECISIONS.md`](docs/TECH_STACK_DECISIONS.md).

## Architecture

```
src/app/                 Route shells, metadata, manifest, error/loading/404
src/components/          Layout shell, UI primitives, map core, lazy chart, providers
src/features/            dashboard, explore, journeys, transit, traffic, environment,
                         weather, alerts, nearby, analytics, my-city, settings, sources, about
src/data/                Cities, Dhaka gazetteer, source directory, demo fixtures
src/hooks/               Weather/air/nearby queries, geolocation, online, hydration, local data
src/lib/                 Format, geo, routing, export, traffic/air/weather rules, db, theme,
                         provider adapters (Open-Meteo, Overpass, Nominatim, Photon)
src/store/               Zustand app preferences
src/i18n/                English/Bangla dictionaries + translation hook
tests/                   Vitest unit & component tests
e2e/                     Playwright smoke, workflow, mobile, accessibility specs
scripts/                 Screenshot, performance, axe, live-smoke, icon generation scripts
docs/                    Architecture, data, design, testing, performance, accessibility, report
```

**Rendering:** Server Components render metadata and static shells; focused Client Components handle browser APIs. There are **no Route Handlers or API routes** and no backend server.

**Data flow:** UI → query hooks → provider adapters → external API; Zod validates payloads; normalized domain objects + `SourceMeta` reach components. Demo fixtures implement the same domain models with `status: "simulated"`.

**Mode rules:** Demonstration Mode is the first-run default so every module is explorable; the persistent banner states that all demo readings/routes/alerts are simulated. Live / Available Data uses Open-Meteo for weather and air quality, on-demand OpenStreetMap for nearby, and marks every demo-only module unavailable. Errors are shown with retry; no silent fallback.

**Performance:** Map and charts load via `next/dynamic(..., { ssr: false })`; map sources are built only for active layers and updated in place via `setData`; polling pauses in background tabs; service worker caches static shell assets only, never API responses.

Full details: [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

## Getting started

Requirements: Node.js ≥ 20.9 (tested on 26.5.0), npm, Google Chrome (for Playwright channel `chrome`).

```powershell
cd "F:\FrontendProject(CityPulse)"
npm install
npm run dev          # http://localhost:3000
```

Production:

```powershell
npm run build
npm run start
```

Optional environment variables (none required) are documented in [`.env.example`](.env.example). Never place secret keys in `NEXT_PUBLIC_*` variables.

## Deployment (GitHub Pages)

CityPulse is a static export on GitHub Pages. No Next.js server runs there.

- **Workflow:** `.github/workflows/deploy.yml` runs on every push to `main` and on manual dispatch: `npm ci` → `npm run typecheck` → `npm run lint` → `npm test` → `npm run build` (with `GITHUB_PAGES=true`) → `node scripts/verify-static-export.mjs` → upload `out/` → deploy to the `github-pages` environment.
- **Base path:** `GITHUB_PAGES=true` turns on `output: "export"`, `trailingSlash: true`, `basePath: "/Frontend-Project-CityPulse"`, `images.unoptimized`, and inlines the flag into client bundles. Local `npm run dev` / `npm run build` keep the site at the domain root.
- **Routes:** every route is exported as `<route>/index.html`; the six transit detail pages are generated from `generateStaticParams`. Unknown paths return the exported `404.html`.
- **PWA:** `manifest.webmanifest`, icons, `sw.js` registration and `offline.html` all use the base path. The service worker derives its scope from its own registration URL, caches only shell/static assets (never API responses), and drops old `citypulse-shell-*` caches on activation.
- **SEO:** `robots.txt`, `sitemap.xml`, canonical and Open Graph URLs are generated with the production origin + base path.
- **Hosting limits:** GitHub Pages cannot run Route Handlers, Server Actions, request-time SSR, middleware, redirects, or the `headers()` block in `next.config.ts`; those security headers apply only to the local `next start` server. Client-side providers (Open-Meteo, Overpass/Nominatim, Photon, basemaps) work as on any static host when the providers are reachable.
- **Verified deployment:** workflow run [50869578016](https://github.com/Aliahasan399/Frontend-Project-CityPulse/actions/runs/50869578016) — build and deploy jobs succeeded; Pages source `build_type: workflow`, HTTPS enforced. Post-deploy browser check of the live site (15 routes, MapLibre, live providers, PWA/offline, IndexedDB, 404, mobile) is recorded in [`docs/public-site-verification.json`](docs/public-site-verification.json).

Reproduce the Pages build locally:

```powershell
$env:GITHUB_PAGES = "true"
npm run build
node scripts/verify-static-export.mjs      # checks routes, prefixed assets, manifest, service worker, SEO
node scripts/serve-static.mjs 4321         # mounts out/ at http://localhost:4321/Frontend-Project-CityPulse/
node scripts/verify-static-browser.mjs http://localhost:4321/Frontend-Project-CityPulse/
```

Verification evidence: [`docs/static-export-verification.json`](docs/static-export-verification.json).

## Testing

```powershell
npm run typecheck    # tsc --noEmit — passed
npm run lint         # ESLint — passed (0 errors, 0 warnings)
npm test             # Vitest — 11 files, 69 tests passed
npm run build        # production build — 23 routes generated
npm run test:e2e     # Playwright — 47 tests passed (Chrome channel; starts/reuses server on :3000)
```

QA helper scripts (run while production server is running on `http://localhost:3000`):

```powershell
npm run qa:screens   # 15 desktop + 6 mobile screenshots and console/overflow sweep
npm run qa:perf      # desktop + throttled mobile paint/resource metrics
npm run qa:axe       # standalone axe audit over 15 routes
npm run qa:live      # real provider smoke: weather, air quality, Overpass nearby
```

Test evidence: [`docs/TESTING.md`](docs/TESTING.md). Latest full run: **69 unit/component tests**, **47 Playwright tests** (smoke/workflows/mobile/accessibility), 15-page axe scan clean.

## Data providers and transparency

| Dataset | Provider | Status | Notes |
| --- | --- | --- | --- |
| Weather | Open-Meteo Forecast API | **Live** | CC BY 4.0, free non-commercial; model output; no key. |
| Air quality | Open-Meteo Air Quality API (CAMS) | **Live** | Modeled grid point interpolated to a coordinate — not a physical roadside station. |
| Nearby services | OpenStreetMap via Overpass API; bounded Nominatim fallback | **Live on demand** | One category per explicit search, cached 5 min; ODbL. Fallback appears only if Overpass fails and keeps its own attribution. |
| Address search | Photon (Komoot/OSM) | **Live on explicit submit** | No autocomplete keystroke requests; constrained to Greater Dhaka. |
| Basemaps | OpenFreeMap Liberty; CARTO Dark Matter/Voyager | **Live tiles** | Attribution always visible; no OSM tile hot-linking. |
| Traffic, transit, journey routing, demo air stations, demo weather scenario, demo nearby set, demo alerts | CityPulse demo fixtures | **Simulated** | Authored datasets; only shown in Demonstration Mode and marked `simulated`. |
| Dhaka gazetteer | CityPulse curated | **Historical/static** | Approximate reference coordinates. |

Why some feeds are missing: no documented, browser-accessible, CORS-enabled public APIs were verified for Dhaka traffic speed, bus/metro vehicle tracking, incident alerts, or real-time routing; DMTCL/BRTA/DTCA/DoE do not publish usable open JSON/GTFS feeds as of 2026-12-19. Instead of scraping, reverse-engineering private endpoints, or faking live data, CityPulse provides labelled demo data and explicit unavailable states. Full research: [`docs/DATA_FEASIBILITY.md`](docs/DATA_FEASIBILITY.md). In-app directory: [`/sources`](src/app/sources/page.tsx).

## Privacy and security

- **No accounts, no cookies, no analytics/tracking, no backend.**
- On-device only: IndexedDB database `citypulse-local` (saved places, saved journeys + notes, favorites, dismissed alerts, private incident reports + optional photo ≤1.5 MB) and a single localStorage preferences key `citypulse-preferences`.
- Export all local data as JSON, or delete everything from Settings / My City.
- External JSON is validated with Zod; external links validated to http/https; `rel="noopener noreferrer"`; React escaping by default; security headers set in `next.config.ts` apply to the local Next.js server — GitHub Pages does not apply custom response headers.
- Privacy notes and data-mode labels are shown in the UI; demo data is never merged silently into live readings.

## Performance and accessibility (summary)

- **Playwright paint metrics (desktop Chromium, fresh context):** TTFB 8–11 ms, FCP 192–392 ms, LCP 392–872 ms, CLS 0–0.051 across dashboard, explore, journeys, environment, analytics.
- **Mobile-throttled (4× CPU, ~1.6 Mbps):** dashboard LCP 3.1 s; Explore LCP 7.0 s due to MapLibre/style/tiles boot — documented limitation.
- **Lighthouse:** `/` mobile simulated 69 Performance / 100 Accessibility / 100 Best Practices / 100 SEO; `/journeys` desktop 98 / 100 / 100 / 100. Accessibility, Best Practices, and SEO are 100 on all clean runs.
- **Axe:** 15/15 routes clean for WCAG 2 A/AA + 2.1 AA + 2.2 AA (serious/critical), with map attribution/logo controls excluded; keyboard test passes for skip link, `Ctrl+K`, Escape, and focus return.
- Reports: [`docs/PERFORMANCE_REPORT.md`](docs/PERFORMANCE_REPORT.md), [`docs/ACCESSIBILITY_REPORT.md`](docs/ACCESSIBILITY_REPORT.md), raw files in `docs/lighthouse-*.json`, `docs/performance-metrics.json`, `docs/accessibility-axe-raw.json`.

## Known limitations

- Traffic, transit, journey planner, and city alerts are demonstration-only; timetables/fares/headways are illustrative, not official.
- Journey planner uses a small curated network, fixed speeds/fares/emission factors, and forward departure-time planning only (no arrive-by).
- Open-Meteo free tier is for non-commercial use; commercial deployment needs a paid plan and terms review. Air quality is modeled grid data.
- Overpass/Nominatim/Photon are shared public services; rate limits/outages happen. Nearby live queries were observed failing earlier on 2026-12-21 and working later the same day; both success and failure states are handled.
- Interface is English/Bangla; dataset names, proper nouns, and provenance metadata remain in English.
- Automated accessibility scans ran on default dark theme at desktop width; mobile workflows and 390px screenshots/overflow checks were separate. Firefox, Safari, and screen-reader testing were not executed.
- Offline shell caching is implemented and the offline fallback was browser-verified on the static export (cached home works offline, uncached nested routes show `offline.html`, reloading online restores the page); full offline navigation across every route is not automated end-to-end.
- GitHub Pages serves static files only: no Next.js runtime, no request-time SSR, and no `headers()`/redirects. Lighthouse numbers in the performance report were measured on the local production build, not on the public site.
- Only Dhaka is configured; other cities are shown disabled in the city picker.

## Future development

- Run Lighthouse CI against the public GitHub Pages URL; move to a server host only if runtime SSR, redirects, or custom headers become a requirement.
- Integrate official GTFS/GTFS-Realtime if DMTCL/BRTA publish documented feeds; add a GTFS adapter behind the existing `TransitProvider` shape.
- Add light-theme and mobile axe scans, Firefox/WebKit Playwright projects, and screen-reader scripts.
- Defer or static-preview the dashboard map on slow devices to improve Lighthouse Performance on map-heavy routes.
- Expand Bangla copy for dataset proper nouns if official Bangla names are published; add additional cities once datasets are configured.

## Documentation

- [`docs/PORTFOLIO_REPORT.md`](docs/PORTFOLIO_REPORT.md) — final A–K engineering report
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — rendering, data, state, map, PWA, i18n
- [`docs/TESTING.md`](docs/TESTING.md) — test strategy and exact results
- [`docs/PERFORMANCE_REPORT.md`](docs/PERFORMANCE_REPORT.md) — measurements and optimizations
- [`docs/ACCESSIBILITY_REPORT.md`](docs/ACCESSIBILITY_REPORT.md) — axe/keyboard results, fixes, limits
- [`docs/DATA_FEASIBILITY.md`](docs/DATA_FEASIBILITY.md) — provider research, terms, honest boundaries
- [`docs/TECH_STACK_DECISIONS.md`](docs/TECH_STACK_DECISIONS.md) — versions and rationale
- [`docs/DESIGN_DIRECTION.md`](docs/DESIGN_DIRECTION.md) — visual identity, tokens, layout, motion
- [`docs/live-smoke-result.json`](docs/live-smoke-result.json) — real provider browser check
- [`docs/static-export-verification.json`](docs/static-export-verification.json) — GitHub Pages static export browser verification

## License

Code and authored fixtures: [MIT](LICENSE). Third-party data, tiles, fonts, and libraries retain their own licences and attribution (Open-Meteo data CC BY 4.0; © OpenStreetMap contributors ODbL 1.0; OpenFreeMap; CARTO; Noto Sans Bengali; Lucide ISC; etc.).
