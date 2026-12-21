# CityPulse — Testing Report

Verified on 2026-12-21 on Windows (PowerShell 5.1, Node 26.5.0, npm 11.17.0, Google Chrome via Playwright channel `chrome`) against the production build served by `next start`.

## Commands and results

| Gate | Command | Result |
| --- | --- | --- |
| TypeScript strict check | `npm run typecheck` | **Passed** — 0 errors |
| ESLint (Next core-web-vitals + TypeScript presets) | `npm run lint` | **Passed** — 0 errors, 0 warnings |
| Unit + component tests | `npm test` | **Passed** — 11 files, 69 tests (final run below) |
| Production build | `npm run build` | **Passed** — compiled, typechecked, 23 static/SSG routes generated |
| Playwright smoke + workflows + mobile | `npx playwright test e2e/smoke.spec.ts e2e/workflows.spec.ts e2e/mobile.spec.ts` | **31 passed** (2.9 min) |
| Playwright axe + keyboard | `npx playwright test e2e/accessibility.spec.ts --project=desktop-chrome` | **16 passed** (1.6 min) |
| Standalone axe script | `node scripts/axe-audit.mjs` | **15/15 pages clean** for WCAG 2 A/AA + 2.1 AA + 2.2 AA (map attribution/logo excluded, see report) |
| Real provider live smoke | `node scripts/live-smoke.mjs` | **Passed** — Open-Meteo weather, Open-Meteo air quality, and Overpass nearby responded in the browser with 0 console errors |

> Note: the full unit run was re-executed after adding three Nominatim fallback tests; the count is 11 files / 69 tests. Screenshot capture (`node scripts/capture-screens.mjs`) visited 15 desktop routes + 6 mobile routes: **0 console errors, 0 horizontal overflow, 0 non-200 responses**.

## Unit and component tests (`tests/`)

| File | Coverage |
| --- | --- |
| `tests/unit/traffic.test.ts` | Severity thresholds, speed/congestion math, clamped hours, reading travel-time penalties, citywide averages, peak windows, hour labels |
| `tests/unit/air-quality.test.ts` | US AQI band boundaries, null handling, gauge clamp, deterministic 168-hour demo series, pollutant availability |
| `tests/unit/routing.test.ts` | Clock rollover, multimodal options, M6 direct trip, arrival consistency, travel-mode filtering, preference ranking, bus-only path, step-free candidate, peak-hour penalties, invalid inputs |
| `tests/unit/providers.test.ts` | Open-Meteo weather & air-quality normalization, Overpass query builder/normalizer, Nominatim bounded URL/normalizer/radius filter, malformed payload validation errors |
| `tests/unit/export.test.ts` | CSV escaping/BOM/CRLF, summary stats, JSON/CSV/Markdown export content, slug safety |
| `tests/unit/format.test.ts` | Temperature/distance conversion, Dhaka timezone parsing, relative time, coordinate/currency formatting, haversine/interpolation/validation |
| `tests/unit/weather.test.ts` | WMO code mapping, wind sectors, deterministic 24 h + 7-day demo forecast, rain/visibility/heat travel considerations |
| `tests/unit/theme.test.ts` | Explicit/system theme resolution, document attributes, bootstrap script contents |
| `tests/unit/demo-data.test.ts` | Alert IDs/times, route/stop integrity, categories, source metadata completeness, gazetteer search, mode-aware search index |
| `tests/unit/store.test.ts` | Defaults, preference setters, layer toggling, dashboard reorder and "keep one visible" guard, recent item caps, commute config reset |
| `tests/components/ui.test.tsx` | DataModeSwitch, SegmentedControl radiogroup behavior, Switch semantics/labels, EmptyState, ErrorState retry alert, Panel landmark labels |

Run a single file with `npx vitest run tests/unit/routing.test.ts`.

## End-to-end tests (`e2e/`)

### Smoke (`smoke.spec.ts`, 17 desktop tests)

Every route (`/`, `/explore`, `/journeys`, `/transit`, `/transit/metro-m6`, `/traffic`, `/environment`, `/weather`, `/alerts`, `/nearby`, `/analytics`, `/my-city`, `/settings`, `/sources`, `/about`) returns 200, renders an `<h1>`, produces **no console errors / page errors**, and has **no horizontal overflow at 1440px**. Also verifies the 404 page links home, and that `/manifest.webmanifest` and `/offline.html` are served.

### Workflows (`workflows.spec.ts`, 11 desktop tests)

1. Dashboard: hide Weather widget, confirm it disappears, reload and confirm persistence, reset layout, widget returns.
2. Theme + language: switch to light + Bangla, confirm `data-theme`/`lang` and heading change, reload and confirm persistence, switch back.
3. Global search: `Ctrl+K` style trigger → type "Shahbagh" → open result in Explore → map canvas visible → list view → filter list.
4. Explore layers: toggle Bus routes on; switch to available data; demo layers disabled; traffic page shows unavailable state; CTA returns to demo and map loads.
5. Journey planner: shared URL with Uttara North → Motijheel; choose Car option; save journey; open My City; write and persist a private journey note across reload.
6. Alerts: bookmark an alert; submit a valid local incident report; confirm toast + list; reload and confirm IndexedDB persistence; delete.
7. Environment: switch station to Farmgate, URL updates, heading and chart metric switch, analytics link present.
8. Analytics: AQI 7-day view; download and parse CSV (168 rows + header), JSON (168 rows, demo provenance), Markdown summary; switch to traffic metric; table view.
9. Live mode + mocked provider: Open-Meteo mock renders live weather (21°C, Live badge, attribution); then an HTTP 500 air-quality mock surfaces an error with retry and no fake numbers.
10. Nearby: switch category to Pharmacies; select Apon Pharmacy; save place; directions link; Map/List toggle hides/shows map.
11. Commute + local data deletion: set 3 days/week, save commute, reload confirms active; dashboard shows commute; Settings delete-all clears preferences and commute state.

### Mobile (`mobile.spec.ts`, 3 tests on 390×844 Chrome with touch)

- Bottom navigation has 5 items; More sheet lists sections and navigates to Air & environment.
- Explore search suggestion opens details; list view selection opens a bottom sheet dialog; Escape closes.
- Alerts filter area has no horizontal overflow; View details opens the bottom sheet; local report privacy copy is visible.

### Accessibility (`accessibility.spec.ts`, 16 tests)

- AxeBuilder (`wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22aa`) on 15 routes: zero serious or critical violations. MapLibre's attribution/logo controls are excluded because their markup/styling is third-party; see `docs/ACCESSIBILITY_REPORT.md`.
- Keyboard test: skip link receives first Tab and focuses `#main-content`; `Control+K` opens search with focus in the searchbox; Escape closes; Customize dialog closes on Escape and returns focus to the trigger.

## Real-provider verification

`scripts/live-smoke.mjs` switched a fresh browser context to available data and loaded real pages with **no request mocking**:

- `/weather` → 19°C, Live badge, Open-Meteo attribution, no error.
- `/environment` → US AQI 160 on the "Dhaka" modeled grid point, no error, model-grid-point note visible.
- `/nearby` → Pharmacies within 3 km of Shahbagh, 30 places via Overpass (OSM snapshot 19:36, retrieved 19:39), no error.

Saved to `docs/live-smoke-result.json`. Values are point-in-time. Earlier on 2026-12-21, Overpass public endpoints returned 502/406 and OSM3S errors; the provider now retries via bounded Nominatim structured search and shows a fallback attribution. Unit tests cover the fallback normalizer; the live run happened to succeed on Overpass before the fallback was needed.

## Browser views tested

- Desktop Chrome, 1440×900 (Playwright E2E + screenshots)
- Mobile Chrome, 390×844, DPR 2, touch enabled (Playwright E2E + screenshots)
- Responsive screenshot sweep also checked 15 desktop routes and 6 mobile routes for overflow; max overflow measured = 0px.

## Not covered / limits

- Firefox and Safari/WebKit were not run in this environment (no installed WebKit/Firefox Playwright engines); index.css and APIs use standards supported by current Chromium, but cross-engine testing remains a gap.
- Lighthouse was run separately (see `PERFORMANCE_REPORT.md`); Lighthouse results vary with CPU and shared-server conditions and are not used as a pass/fail gate.
- Real API rate-limit and outage behavior is handled through error states and unit-tested adapters; not every provider outage mode can be reproduced on demand.
- Service-worker offline navigation across every route is not automated end-to-end; the static-export browser check (below) covers cached home, offline fallback, cache-version cleanup, and recovery when online.

## GitHub Pages static export verification (2026-12-22)

The production Pages build (`GITHUB_PAGES=true npm run build`) was verified before publishing, both as files and in a real browser:

| Check | Command / script | Result |
| --- | --- | --- |
| TypeScript, ESLint, unit tests | `npm run typecheck`, `npm run lint`, `npm test` | Passed — 0 errors, 11 files / 69 tests |
| Pages build | `GITHUB_PAGES=true npm run build` | Passed — static export, 22 HTML files in `out/` (15 routes, 6 transit details, 404) plus `offline.html` |
| Export integrity | `node scripts/verify-static-export.mjs` | Passed — prefixed `_next` assets, 1,067 local refs resolved, manifest start/scope/icons, client bundle registers the worker under `/Frontend-Project-CityPulse/`, robots + sitemap use the production URL, per-route canonicals |
| Browser on the static export | `node scripts/serve-static.mjs 4321` + `node scripts/verify-static-browser.mjs http://localhost:4321/Frontend-Project-CityPulse/` | Passed — see below; raw result in `docs/static-export-verification.json` |
| Local Next server after changes | `npm run build` + `next start` (root path) | Passed — 15 routes HTTP 200, 0 console errors, 0 overflow, security headers present, assets at `/` (no prefix) |

Browser results on the static export mounted at the project sub-path:

- **Routes:** 15/15 returned 200 with the expected `<h1>`, zero console/page errors, and 0px horizontal overflow.
- **MapLibre:** `.maplibregl-canvas` present with OpenFreeMap attribution; style and tile requests to `tiles.openfreemap.org` succeeded.
- **Live providers:** Open-Meteo weather 17°C; Open-Meteo air quality US AQI 160 (modeled grid point); Photon search for "Dhanmondi" returned 5 results; nearby pharmacies returned 30 via Overpass on one run and 12 via the bounded Nominatim fallback on another when Overpass returned 502 (handled, no app console errors).
- **PWA:** manifest 200 with `start_url`/`scope` `/Frontend-Project-CityPulse/`, icons 200; worker active at `http://localhost:4321/Frontend-Project-CityPulse/` scope; an old `citypulse-shell-v1` cache was removed when the worker re-registered; offline home still rendered, an uncached nested route showed `Offline · CityPulse`, and the real page returned when back online.
- **Local-first:** light/dark + Bangla preference persisted across reload (`html[lang=bn]`, `citypulse-preferences`); a bookmarked alert remained bookmarked after reload in IndexedDB (`citypulse-local`).
- **404:** unknown path returned HTTP 404 with the custom heading and a home link to `/Frontend-Project-CityPulse/`.
- **Mobile:** 390×844 home, explore, journeys, alerts — 0px overflow.

Note on `scripts/serve-static.mjs`: GitHub Pages flattens RSC prefetch payload paths such as `/explore/__next.explore.__PAGE__.txt` while Next writes them as nested folders; the local static server resolves both shapes so prefetch behaviour can be observed without 404 noise.

## Public GitHub Pages verification (after deployment)

The same browser script was run against the live site `https://aliahasan399.github.io/Frontend-Project-CityPulse/` after workflow run `50869578016` succeeded; the follow-up documentation commit then triggered workflow run `50870917018`, which also succeeded and left the site serving HTTP 200. Raw result: `docs/public-site-verification.json`.

- **Routes:** 15/15 HTTP 200, expected `<h1>`, 0 console errors, 0px overflow.
- **MapLibre:** canvas present, OpenFreeMap attribution, 11 style/tile requests.
- **Live providers:** weather 17°C, US AQI 160, Overpass pharmacies 30, Photon "Dhanmondi" 5 results, no app console errors.
- **PWA:** manifest 200 (`start_url`/`scope` `/Frontend-Project-CityPulse/`), icons 200, worker active at `https://aliahasan399.github.io/Frontend-Project-CityPulse/`, old `citypulse-shell-v1` cache removed on re-registration, offline home renders, uncached route shows `Offline · CityPulse`, back online shows the real page.
- **Local-first:** Bangla + theme persisted after reload; bookmarked alert persisted after reload in `citypulse-local`.
- **404:** HTTP 404 with custom heading; home link `/Frontend-Project-CityPulse/`.
- **Mobile 390×844:** 0px overflow on home, explore, journeys, alerts.
- **Direct HTTP:** `/explore/` canonical `https://aliahasan399.github.io/Frontend-Project-CityPulse/explore/`; `robots.txt`, `sitemap.xml`, `manifest.webmanifest` 200. Response headers include `cache-control: max-age=600` and no `X-Frame-Options`/`X-Content-Type-Options` (GitHub Pages does not apply `headers()`).
- **Public paint sample (desktop Chromium, one visit):** TTFB ~118 ms, load ~677 ms, LCP ~1.34 s, CLS 0, ~572 KB transferred.
