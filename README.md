# CityPulse

**Understand Your City. Move Smarter.**

CityPulse is a city dashboard for Dhaka, Bangladesh. I built it to answer a few ordinary questions in one place: what is the weather and air quality like right now, how do I get from A to B, what is happening nearby, and where did each of those answers come from?

It is a frontend-first Next.js application with no backend. Weather, air quality, nearby services, address search and map tiles come from public providers; anything that could not be verified is labelled as demonstration data.

**Live site:** https://aliahasan399.github.io/Frontend-Project-CityPulse/

![CityPulse command center in dark theme](docs/screenshots/desktop-dashboard.png)

## Why I built it

Getting a simple answer about Dhaka usually means checking a weather app, an air-quality site, a map, and a couple of transport pages. Each one shows data in a different shape, and some of them present outdated or unofficial numbers as if they were live. I wanted one interface where every reading carries a source label, and where a missing feed is shown as missing instead of being filled in with a guess.

I worked on this project with AI assistance, using it as a development tool while I planned the architecture, reviewed the code, and checked behaviour in a real browser. The decisions below are ones I can explain and defend, and the limitations are written down on purpose.

## What it does

| Area | Route | What you get |
| --- | --- | --- |
| Command center | `/` | City pulse strip, map widget, alerts, air quality, weather, travel comparison, transit snapshot, commute widget, nearby places. Widgets can be hidden, reordered, compacted and reset. |
| Explore map | `/explore` | MapLibre map with ten toggleable layers, clustering, selection, geolocation, basemap switching, and a list view that mirrors the map. |
| Journey planner | `/journeys` | Compares up to four demo multimodal options (walk, cycle, car, bus, metro, train) by time, cost, walking, transfers, emissions and step-free access. Shareable URLs, saved routes, private notes. |
| Public transport | `/transit`, `/transit/[id]` | Six demo routes with stop sequences, stop details, fare bands and timetables. Clearly marked as demonstration data. |
| Traffic | `/traffic` | Six demo corridors with an hour selector, hourly congestion chart and peak windows. Live mode shows an unavailable state. |
| Air & environment | `/environment` | Live Open-Meteo air quality or six demo stations, with gauge, pollutant details, 7-day history and a scale legend. |
| Weather | `/weather` | Live Open-Meteo forecast or a demo outlook: current conditions, 24-hour strip, seven-day view and travel considerations. |
| Alerts | `/alerts` | Ten demo alerts with filters, bookmarks and dismiss/restore, plus private incident reports stored on the device. |
| Nearby services | `/nearby` | Hospitals, pharmacies, police, fire, metro/rail, bus stops, parking and parks. Live OpenStreetMap queries with a radius and map/list views. |
| Analytics lab | `/analytics` | Metric, area, range and chart controls, a table view, provenance, and CSV, JSON and Markdown exports. |
| My City | `/my-city` | Saved places, saved journeys with notes, favourites, recent activity, commute comparison, JSON export and delete-all. |
| Settings | `/settings` | Theme, English/Bangla, units, default city, basemap, reduced motion, low-data mode, data mode and local data controls. |
| Data sources | `/sources` | A 15-dataset directory with provider, licence, cadence, coverage, status and limitations. |
| About | `/about` | What the project is, how it is built and what it does not do. |

Around those pages there is a global search (`Ctrl/⌘+K`), a notification center, an offline banner, a mobile bottom navigation bar and an installable PWA manifest.

## Tech stack

| Layer | Choice |
| --- | --- |
| Framework | Next.js 16.5.3 (App Router), React 19.3.1 |
| Language | TypeScript 5.9.3, strict mode |
| Styling | Tailwind CSS 4.3.5 over CSS custom-property tokens, Radix Dialog/Tabs/Tooltip/Popover, Lucide icons |
| Maps | MapLibre GL JS 6.23.0, OpenFreeMap Liberty and CARTO Dark Matter/Voyager basemaps |
| Data and state | TanStack Query 5, Zustand 5, Dexie 4 over IndexedDB, Zod 4, React Hook Form 7 |
| Charts | Recharts 3.11.3, loaded lazily |
| Quality | Vitest 5, Testing Library, Playwright 1.66, axe-core, ESLint 9, Lighthouse CLI |

Versions and reasoning are in [`docs/TECH_STACK_DECISIONS.md`](docs/TECH_STACK_DECISIONS.md).

## How it is put together

```
src/app/          Route files, metadata, manifest, robots, sitemap, error and loading states
src/components/   App shell, layout, UI primitives, map core, lazy chart, providers
src/features/     One folder per product area (dashboard, explore, journeys, transit, ...)
src/data/         Dhaka gazetteer, source directory, demo fixtures
src/hooks/        Weather, air-quality, nearby, geolocation, online and local-data hooks
src/lib/          Provider adapters, routing, formatting, export, storage, theme, deployment
src/store/        Zustand preferences store
src/i18n/         English and Bangla dictionaries with a translation hook
tests/ e2e/       Vitest unit/component tests and Playwright browser tests
scripts/          Screenshots, performance, axe, live smoke and static-export checks
docs/             Architecture, data feasibility, testing, performance, accessibility reports
```

A few rules hold the data layer together:

- **One adapter per provider.** `src/lib/providers/*` calls the external API, validates the JSON with Zod, and returns a normalised object plus a `SourceMeta` record. Components never touch raw API shapes.
- **Two data modes.** Demonstration mode is the first-run default and uses fixtures from `src/data/demo/`. Live mode calls Open-Meteo for weather and air quality, OpenStreetMap for nearby places, and shows an unavailable state for modules that have no verified live source.
- **Three kinds of state.** TanStack Query holds fetched data, Zustand holds small user preferences, and Dexie/IndexedDB holds saved places, journeys, favourites and private reports. Shareable view state (filters, selected place, planner inputs) lives in the URL.
- **Heavy things load late.** The map and charts use `next/dynamic` with `ssr: false`. Map sources are created only for active layers and updated in place.

The full walkthrough is in [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

## Where the data comes from

| Data | Source | Status |
| --- | --- | --- |
| Weather | Open-Meteo Forecast API | Live. CC BY 4.0, free tier is non-commercial. |
| Air quality | Open-Meteo Air Quality API (CAMS) | Live. Modelled grid data for a coordinate, not a roadside monitor. |
| Nearby services | OpenStreetMap via Overpass API | Live on demand. One category per explicit search, cached five minutes. |
| Nearby fallback | Nominatim, bounded to the chosen radius | Used only when Overpass fails, with its own attribution. |
| Address search | Photon (Komoot, OpenStreetMap data) | Live, only when the user submits a search, limited to Greater Dhaka. |
| Basemaps | OpenFreeMap Liberty, CARTO Dark Matter/Voyager | Live tiles, attribution always shown. |
| Traffic, transit, journey routing, demo stations, demo alerts | CityPulse fixtures | Simulated. Shown only in demonstration mode and labelled as such. |

Traffic conditions, public transport routes, schedules and tracking, journey routing and city alerts are demonstration-only. I did not find documented, browser-accessible feeds for those in Dhaka, so the app shows clearly labelled sample data instead of pretending. The research is in [`docs/DATA_FEASIBILITY.md`](docs/DATA_FEASIBILITY.md), and the same information is available inside the app at `/sources`.

## Screenshots

Captured from the production build with `scripts/capture-screens.mjs` (1440×900 desktop, 390×844 mobile at DPR 2). The rest are in [`docs/screenshots/`](docs/screenshots).

| Explore map | Journey planner |
| --- | --- |
| ![Explore map](docs/screenshots/desktop-explore.png) | ![Journey planner](docs/screenshots/desktop-journeys.png) |

| Air & environment | Analytics lab |
| --- | --- |
| ![Air and environment](docs/screenshots/desktop-environment.png) | ![Analytics lab](docs/screenshots/desktop-analytics.png) |

| Nearby services | Data sources |
| --- | --- |
| ![Nearby services](docs/screenshots/desktop-nearby.png) | ![Data sources](docs/screenshots/desktop-sources.png) |

| Mobile dashboard | Mobile explore |
| --- | --- |
| <img src="docs/screenshots/mobile-dashboard.png" alt="Mobile dashboard" width="300" /> | <img src="docs/screenshots/mobile-explore.png" alt="Mobile explore" width="300" /> |

## Run it locally

You need Node.js 20.9 or newer, npm, and Google Chrome if you want to run the Playwright tests (they use the installed Chrome channel).

```powershell
git clone https://github.com/Aliahasan399/Frontend-Project-CityPulse.git
cd Frontend-Project-CityPulse
npm install
npm run dev          # http://localhost:3000
```

For a local production build:

```powershell
npm run build
npm run start
```

No environment variables are required. The two optional ones are in [`.env.example`](.env.example), and neither is a secret. Never put a private key in a `NEXT_PUBLIC_*` variable; those values end up in the browser bundle.

### Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server on port 3000 |
| `npm run build` / `npm run start` | Production build and local server |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | ESLint |
| `npm test` | Vitest unit and component tests |
| `npm run test:e2e` | Playwright suite (starts or reuses `localhost:3000`) |
| `npm run check` | Typecheck, lint and unit tests together |
| `npm run qa:axe` | Standalone axe audit over 15 routes (server running) |
| `npm run qa:screens` | Desktop and mobile screenshot sweep |
| `npm run qa:perf` | Paint and resource metrics |
| `npm run qa:live` | Live provider smoke check |

## Testing

The last full local run on the production build passed:

- TypeScript: 0 errors.
- ESLint: 0 errors, 0 warnings.
- Vitest: 11 files, 69 tests.
- Playwright: 47 tests (smoke, workflows, mobile at 390×844, accessibility and keyboard). The suite runs in Chromium via the Chrome channel.
- Standalone axe audit: 15 of 15 routes clean for the WCAG 2.0 A/AA, 2.1 AA and 2.2 AA tags, with MapLibre's third-party attribution and logo controls excluded.

The GitHub Pages build is checked by `scripts/verify-static-export.mjs` in CI: it confirms every route HTML file exists, all local asset references carry the project base path, and the manifest, service worker, robots file and sitemap point at the right place. After deploying, I ran `scripts/verify-static-browser.mjs` against the live URL. All 15 routes returned 200 with no console errors and no horizontal overflow; MapLibre rendered with OpenFreeMap tiles; weather, air quality, nearby pharmacies and Photon search returned data; the service worker registered at the project scope; and the offline fallback, IndexedDB persistence, custom 404 and mobile layout checks passed. The raw output is in [`docs/public-site-verification.json`](docs/public-site-verification.json).

Details and limits: [`docs/TESTING.md`](docs/TESTING.md).

## Performance and accessibility

On the local production build in desktop Chromium, across the dashboard, explore, journeys, environment and analytics pages, paint metrics were TTFB 8 to 11 ms, FCP 192 to 392 ms, LCP 392 to 872 ms and CLS 0 to 0.051. Under Lighthouse's simulated mobile throttling the dashboard scored 69 for Performance, and the journey planner scored 98 on desktop. Accessibility, Best Practices and SEO scored 100 on the reported runs. These are local lab measurements, not a public Lighthouse audit of the GitHub Pages site.

One cold desktop visit to the live site measured TTFB around 118 ms, load around 677 ms, LCP around 1.34 s and CLS 0, transferring about 572 KB. That is a single sample and is recorded only as such.

The main performance cost is MapLibre starting up on a throttled phone, especially on the Explore map. On desktop the pages paint quickly; on slow mobile the map's style, tiles and worker take several seconds. Deferring the map behind a tap on low-end devices is the next thing I would try.

Accessibility work included fixing low-contrast muted text, definition-list markup, scrollable regions and dialog focus return. Automated scans ran in the dark theme at desktop width; light-theme and mobile axe runs, Firefox/Safari and screen-reader testing have not been done. Reports: [`docs/PERFORMANCE_REPORT.md`](docs/PERFORMANCE_REPORT.md), [`docs/ACCESSIBILITY_REPORT.md`](docs/ACCESSIBILITY_REPORT.md).

## Privacy and security

There are no accounts, cookies, analytics scripts or server-side storage. Saved places, journeys, favourites, dismissed alerts and private incident reports (with an optional photo up to 1.5 MB) stay in IndexedDB in your browser; preferences are a single localStorage key. Everything can be exported as JSON or deleted from Settings or My City.

External JSON is validated with Zod before it reaches the UI, external links are checked and opened with `noopener noreferrer`, and React's default escaping is relied on. The security headers in `next.config.ts` apply to the local Next.js server; GitHub Pages does not send custom response headers. A private incident report is a note on your device. It is not sent to the city or to anyone else.

## Deployment

The live site is a static export of the Next.js app, deployed to GitHub Pages by `.github/workflows/deploy.yml`. Every push to `main` runs typecheck, lint, the 69 unit tests, the Pages build and the export verification, then uploads `out/` and deploys it to the `github-pages` environment. The deploy job is the only one with `pages: write` and `id-token: write`.

Two things were tricky here. GitHub Pages serves a project site under `/Frontend-Project-CityPulse/`, so the production build enables `basePath` and `trailingSlash` from a single flag in `src/lib/deployment.ts`, while local development stays at the site root. The service worker registers under that same project scope, deriving its cache paths from `self.registration.scope`, so the offline shell works in the subfolder without hard-coding it. The base path is needed for every route to load; the service-worker scope only affects offline behaviour.

GitHub Pages cannot run a Next.js server: no Route Handlers, Server Actions, request-time SSR, middleware or redirects. Client-side provider calls work because the browser talks to the providers directly. The workflow run and post-deploy checks are linked from [`docs/PORTFOLIO_REPORT.md`](docs/PORTFOLIO_REPORT.md).

To reproduce the Pages build locally:

```powershell
$env:GITHUB_PAGES = "true"
npm run build
node scripts/verify-static-export.mjs
node scripts/serve-static.mjs 4321      # serves out/ at /Frontend-Project-CityPulse/
node scripts/verify-static-browser.mjs http://localhost:4321/Frontend-Project-CityPulse/
```

## Limitations

- Traffic, public transport routes, schedules and tracking, journey routing and city alerts are demonstration data. Timetables, fares and headways are illustrative.
- The journey planner uses a small curated network and fixed speeds, fares and emission factors, and plans forward from a departure time only.
- Air quality is modelled grid data, not a physical monitoring station.
- Open-Meteo's free tier is non-commercial. Overpass, Nominatim and Photon are shared public services that can be slow or unavailable; the app handles that with error states and retry.
- The interface is in English and Bangla, but dataset names, proper nouns and provenance metadata remain in English.
- Only Dhaka is configured; other cities in the picker are disabled.
- Offline caching was verified for the cached home page, the offline fallback and recovery when back online. Full offline navigation across every route is not automated end to end.

## What I would do next

- Run Lighthouse CI against the public URL, and defer the dashboard map on slow devices.
- Add official GTFS/GTFS-Realtime adapters if DMTCL or BRTA publish documented feeds.
- Extend axe scans to the light theme and mobile widths, and add Firefox and WebKit to the Playwright projects.
- Add more cities once their datasets are configured.

## Documentation

- [`docs/PORTFOLIO_REPORT.md`](docs/PORTFOLIO_REPORT.md): full engineering report, including the deployment record
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md): rendering, data flow, state ownership, map and PWA
- [`docs/TESTING.md`](docs/TESTING.md): test approach and exact results
- [`docs/PERFORMANCE_REPORT.md`](docs/PERFORMANCE_REPORT.md): measurements and optimisations
- [`docs/ACCESSIBILITY_REPORT.md`](docs/ACCESSIBILITY_REPORT.md): axe and keyboard results, fixes and limits
- [`docs/DATA_FEASIBILITY.md`](docs/DATA_FEASIBILITY.md): provider research and usage terms
- [`docs/TECH_STACK_DECISIONS.md`](docs/TECH_STACK_DECISIONS.md): versions and rationale
- [`docs/DESIGN_DIRECTION.md`](docs/DESIGN_DIRECTION.md): visual identity, tokens, layout, motion

## License

Code and authored fixtures are under the [MIT license](LICENSE). Third-party data, tiles, fonts and libraries keep their own licences and attribution: Open-Meteo data is CC BY 4.0, OpenStreetMap data is © OpenStreetMap contributors under ODbL 1.0, and OpenFreeMap, CARTO, Noto Sans Bengali and Lucide each have their own terms.
