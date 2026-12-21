# CityPulse — Performance Report

Measurements collected on 2026-12-21 against the **production build** (`npm run build && npm run start`) in Google Chrome on Windows. Raw evidence:

- `docs/performance-metrics.json` — Playwright + Chrome Performance API measurements
- `docs/lighthouse-home.json` — Lighthouse, default simulated mobile profile, `/`
- `docs/lighthouse-home-desktop.json` — Lighthouse, desktop preset, `/`
- `docs/lighthouse-journeys.json` — Lighthouse, default simulated mobile profile, `/journeys`
- `docs/lighthouse-journeys-desktop.json` — Lighthouse, desktop preset, `/journeys`

No numbers below are estimated or copied from a template. Lighthouse results vary between runs with shared-host load; repeated mobile `/` runs in this session produced Performance 68–69 and TBT 4.1–4.6 s.

## 1. Desktop Chromium paint metrics (fresh context per route, 1440×900)

Each route was loaded in a new browser context after one warm-up navigation. PerformanceObserver captured LCP, CLS, and long tasks; resource timing captured transfer sizes.

| Route | TTFB | FCP | LCP | CLS | Load | Transfer | Script transfer | DOM nodes |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `/` (dashboard, map + widgets) | 8 ms | 392 ms | 392 ms | 0 | 352 ms | 612 KB | 348 KB | 976 |
| `/explore` (MapLibre + layers) | 8 ms | 212 ms | 812 ms | 0.0068 | 299 ms | 599 KB | 335 KB | 598 |
| `/journeys` | 8 ms | 192 ms | 620 ms | 0.0508 | 253 ms | 592 KB | 329 KB | 917 |
| `/environment` | 11 ms | 220 ms | 872 ms | 0.0478 | 293 ms | 594 KB | 330 KB | 807 |
| `/analytics` | 9 ms | 264 ms | 544 ms | 0.0134 | 351 ms | 599 KB | 335 KB | 719 |

On desktop Chromium all measured LCP values are below 0.9 s, TTFB is under 15 ms, and CLS is below 0.06 (well under the 0.1 "good" threshold). The largest desktop transfer is the map workspace (~600 KB including the MapLibre chunk and initial tiles).

## 2. Mobile-throttled paint metrics (390×844, DPR 2, CPU ×4, ~1.6 Mbps / 150 ms RTT)

| Route | TTFB | FCP | LCP | CLS | Load | Transfer |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| `/` | 153 ms | 2,112 ms | 3,124 ms | 0.0462 | 3,797 ms | 580 KB |
| `/explore` | 153 ms | 1,460 ms | 7,020 ms | 0 | 3,722 ms | 567 KB |

Interpretation: the dashboard's LCP (3.1 s) is "needs improvement" on a heavily throttled mobile profile, and the map workspace's largest paint arrives at 7.0 s because MapLibre's script, basemap sprites, glyphs, and tiles all load before the map canvas is complete. This is the main known performance limitation (see §5).

## 3. Lighthouse lab results

Run with Lighthouse CLI against the local production server and system Chrome. Default profile emulates a slow mobile device; desktop preset uses desktop throttling.

| URL / preset | Performance | Accessibility | Best Practices | SEO | FCP | LCP | TBT | CLS | Speed Index | Page weight |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `/` mobile (default) | 69 | 100 | 100 | 100 | 0.8 s | 0.8 s | 4,600 ms | 0 | 3.1 s | 1,344 KiB |
| `/` desktop | 70 | 100 | 100 | 100 | 0.2 s | 0.2 s | 1,170 ms | 0 | 1.3 s | 1,276 KiB |
| `/journeys` desktop | 98 | 100 | 100 | 100 | 0.2 s | 1.0 s | 20 ms | 0.072 | 0.5 s | 715 KiB |
| `/journeys` mobile (default) | 51 | 100 | 100 | 100 | 1.1 s | 5.6 s | 1,870 ms | 0 | 3.7 s | 671 KiB |

What this shows:

- **Non-map pages can score 98 Performance / 100 in every other category** (`/journeys`, desktop).
- **The dashboard map dominates Total Blocking Time on the home route.** Lighthouse's boot-up attribution shows the MapLibre chunk and its shaders/style/clustering work as the main long-task sources; paint is fast (FCP/LCP 0.8 s on mobile, 0.2 s on desktop) but main-thread bootup is heavy under Lighthouse's CPU slowdown.
- The mobile `/journeys` run was noisy across runs (LCP 5.6 s despite a desktop LCP of 1.0 s and a 51 score); the desktop artifact is kept as the more representative view of that page's code cost. Both raw files are committed for transparency.
- Accessibility, Best Practices, and SEO are 100 on every clean Lighthouse run after adding `public/robots.txt`.
- An earlier Lighthouse desktop run of `/` was contaminated by a server process timing out mid-audit (connection-refused console errors); that invalid run was discarded and replaced by the artifacts above.

## 4. Optimizations actually implemented

- **Map loaded on demand only:** MapLibre GL JS lives behind `next/dynamic(..., { ssr: false })`; it is not in the initial route bundle for pages without maps (journeys, alerts, analytics, etc.).
- **Active-layer sources only:** `CityMap` originally created clustered GeoJSON sources and Web Workers for every populated layer even when hidden. It now builds sources/layers only for active layers and lazily builds a layer when it is first switched on. On the dashboard this cut default workers from eight point layers + two line layers to three point layers + one line layer and reduced simulated-mobile home TBT from 7.13 s to 4.1–4.6 s across runs.
- **In-place map updates:** data, selection, and visibility changes call `setData()` and `setLayoutProperty()`; the map is not recreated. Style switches re-attach overlays after `style.load`.
- **One map instance per page**, clustered markers, no per-marker DOM nodes, and only point/line datasets used by the current mode are passed in.
- **Charts lazy-loaded:** Recharts sits in a single dynamically imported chart primitive used by environment, traffic and analytics. Small visuals (AQI gauge, weekly bars, sparklines) are custom HTML/SVG with no chart runtime.
- **Single icon family, tree-shaken imports** (Lucide named imports only).
- **No background polling:** TanStack Query sets `refetchIntervalInBackground: false`; live weather/air use 10–15 minute intervals while visible; Overpass runs only on explicit request; geocoding only on explicit search.
- **Server-rendered route shells** with static generation (23 routes) and small client components; no API routes or server compute.
- **Fonts:** three `next/font/google` families with `display: swap`; self-hosted by Next at build time.
- **PWA caching:** service worker caches only the app shell/static assets and offline page; it does not cache API JSON or RSC payloads.
- **Low-data mode:** pauses map loading entirely and leaves list views available; reduced-motion support removes non-essential animation.

## 5. Remaining performance limitations

1. **MapLibre initial boot on throttled mobile is expensive** (~4+ s main-thread work on the dashboard in Lighthouse; 7 s LCP on the Explore map workspace). Further gains would require deferring the dashboard map behind an explicit user action or rendering a lightweight static preview until interaction, trading away first-view map impact.
2. **Explore's default layers fetch and cluster data on first load.** Only active layers are built now, but toggling several layers on triggers a rebuild of active overlay layers (still one map instance).
3. **Client components for interactive pages** mean hydration is required before the page becomes interactive; the static shells are fast to paint but map/chart pages pay JavaScript hydration cost.
4. **No image optimisation audit applies** — the app uses SVG icons, CSS, and no content raster images beyond icons; map tiles are remote.
5. Lighthouse results are environment-sensitive; treat them as lab evidence, not as guarantees for every device/network.
6. **Most numbers in this report were measured on the local production build (`next start`), not on GitHub Pages.** A single public desktop sample (Chrome, cold visit to `https://aliahasan399.github.io/Frontend-Project-CityPulse/`) measured TTFB ~118 ms, DOMContentLoaded ~239 ms, load ~677 ms, LCP ~1.34 s, CLS 0 and ~572 KB transferred; GitHub Pages returned `cache-control: max-age=600` and no custom security headers. No public Lighthouse or throttled-mobile run has been done yet, so the Lighthouse table above remains local-build evidence only.
