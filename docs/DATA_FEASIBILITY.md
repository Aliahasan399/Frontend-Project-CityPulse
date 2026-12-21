# CityPulse — Data Feasibility Report (Dhaka)

Verified on 2026-12-19 against live endpoints, public documentation, and provider terms. This report separates **usable real integrations** from **reference data** and **explicitly simulated demonstration data**.

## Summary

| Capability | Provider / source | Browser-accessible today? | CityPulse treatment |
| --- | --- | --- | --- |
| Weather + forecast | Open-Meteo (ECMWF/ICON/GFS model blend) | Yes — HTTPS, CORS `*`, no key | **Live integration** |
| Air quality | Open-Meteo Air Quality (CAMS European/Global ensemble) | Yes — HTTPS, CORS `*`, no key | **Live integration** (modeled grid point, not a physical station) |
| Nearby public services | OpenStreetMap via Overpass API (`overpass-api.de`), with bounded Nominatim structured search as a fallback | Overpass is CORS-enabled but can return 502/406 when busy; browser-side Nominatim returns CORS `*` on explicit requests | **On-demand live query** for the selected category around a point, with honest fallback attribution and error state |
| Basemap tiles | OpenFreeMap Liberty; CARTO Dark Matter / Voyager | Yes — style JSON with CORS `*` | **Live map tiles** with attribution |
| Geocoding | OpenStreetMap Nominatim; Photon (Komoot) | CORS is open, but public Nominatim forbids autocomplete and asks for heavy caching and low volume | **Not used as an autocomplete service.** The app ships a curated Dhaka gazetteer. External place links open OpenStreetMap. |
| Traffic conditions | No public documented API found from DTCA / RHD / BRTA | No | **Demonstration dataset**, labelled `simulated` |
| Public transport routes & schedules | DMTCL / BRTA / DTCA do not publish a documented public GTFS or GTFS-RT feed usable from a browser | No | **Demonstration dataset**, labelled `simulated` |
| Journey routing | No public multi-modal routing API for Dhaka | No | **Local demo routing engine** over a small curated network, labelled `simulated` |
| Incidents / alerts | No documented open incident feed | No | **Demonstration alerts**, labelled `simulated`; user reports stay on-device |
| Historical pollution observations | DoE Bangladesh does not expose a public machine-readable CORS-enabled API | No | Demo history in demo mode; Open-Meteo modeled history in live mode |

## 1. Open-Meteo Weather Forecast API

- **Status:** verified live on 2026-12-19 with a Dhaka query (`23.8103, 90.4125`). Returned HTTP 200, JSON, CORS `access-control-allow-origin: *`.
- **Endpoint:** `https://api.open-meteo.com/v1/forecast`
- **Auth:** none. No key is shipped.
- **Data requested:** current temperature, apparent temperature, humidity, precipitation, weather code, wind speed/direction, visibility; hourly temperature, precipitation probability, weather code; daily max/min, precipitation probability, sunrise/sunset for 7 days. Timezone `Asia/Dhaka`.
- **Terms:** free for non-commercial use with fair-use expectations; data under CC BY 4.0. Commercial or high-volume use needs a paid plan. This portfolio project is non-commercial and shows attribution in the UI and source directory.
- **Honest freshness:** observation/forecast timestamps come from the API response (`current.time`, hourly/daily times). We show retrieval time separately.

## 2. Open-Meteo Air Quality API

- **Status:** verified live. Returned HTTP 200, CORS `*`. Current Dhaka query returned `us_aqi`, `pm2_5`, `pm10`, `carbon_monoxide`, `nitrogen_dioxide`, `sulphur_dioxide`, `ozone`; hourly history + forecast available.
- **Endpoint:** `https://air-quality-api.open-meteo.com/v1/air-quality`
- **Data source:** CAMS global/European atmospheric composition forecasts, interpolated to the requested coordinate. This is a **modeled grid point**, not a reading from a physical monitor on a specific street. The UI labels it that way.
- **Units:** µg/m³ for pollutants; US AQI index for `us_aqi`.
- **Why no "nearest DoE station" claim:** the Department of Environment's air-quality displays are not published as a documented, CORS-enabled machine-readable API. Scraping them or reverse-engineering private endpoints is out of scope by project rule.
- **Category scale:** US EPA AQI breakpoints (Good, Moderate, Unhealthy for Sensitive Groups, Unhealthy, Very Unhealthy, Hazardous). Guidance text is general and non-medical.

## 3. OpenStreetMap Overpass API

- **Endpoint used:** `https://overpass-api.de/api/interpreter` (GET with `data=` query parameter).
- **Status:** verified on 2026-12-19. Our first requests without a descriptive User-Agent or `Accept` header were rejected (403/406); a browser-like request with `Accept: application/json` works. CORS `*` is returned. `osm3s.timestamp_osm_base` was current (`2026-12-19T15:36:04Z`).
- **Usage:** only on explicit user action ("Find nearby"), one category at a time, capped result count, cached by TanStack Query. No background polling.
- **Data licence:** © OpenStreetMap contributors, ODbL 1.0. Name and category come from OSM tags; no phone numbers, opening hours, or emergency details are invented. Missing names are shown as "Unnamed place".
- **Limitations:** completeness varies by neighbourhood; results are a snapshot at the OSM base timestamp, shown in the UI. No live operational status.
- **Fallback when Overpass is unavailable:** during live browser verification on 2026-12-21 the public Overpass endpoint returned 502/406 while its mirrors returned OSM3S runtime errors. For that case, and only after an explicit "Find nearby" action, the provider retries the same structured category search through the public **Nominatim** search endpoint with a bounded `viewbox` (no autocomplete, no keystroke requests, one category at a time, results filtered again to the chosen radius). The response is validated with Zod, labelled `OpenStreetMap contributors via Nominatim (bounded fallback search)` in the source metadata, and the UI shows the fallback attribution. If both services fail, the page shows an error with retry — never demo data.
- **Nominatim policy:** public Nominatim asks for a valid identifying Referer (the browser sends its origin), at most one request per second, caching, and no autocomplete or bulk use. CityPulse satisfies those by sending one request per button press, caching for 5 minutes, and never using Nominatim for suggestions. Search suggestions use the curated gazetteer and Photon on explicit submit.

## 4. Map basemaps

- **OpenFreeMap Liberty:** `https://tiles.openfreemap.org/styles/liberty` — verified HTTP 200, JSON, CORS `*`, no key. Open source, self-hostable; attribution to OpenFreeMap and OpenStreetMap is retained by the style attribution.
- **CARTO Dark Matter / Voyager:** `https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json` and `.../voyager-gl-style/style.json` — verified HTTP 200, CORS `*`. Used with CARTO + OpenStreetMap attribution. Intended for non-commercial portfolio use.
- OSM tile servers are not used directly.

## 5. Sources investigated but not integrated as live feeds

### Bangladesh Department of Environment (DoE)

Public air-quality notices and a limited display exist, but we found no documented public JSON API with CORS, stable fields, and usage terms suitable for a browser-only client. A backend scraper would violate the "no hidden backend" rule and likely the site's terms.

### DMTCL (Dhaka Mass Transit Company Limited)

DMTCL publishes passenger information and MRT Line 6 updates, but no public GTFS/GTFS-Realtime or documented JSON feed accessible from a browser was found. Our demo dataset includes a curated Line 6 station sequence for navigation demonstrations and labels it as simulated; fares, timings, and intervals are not official.

### BRTA / DTCA / Roads and Highways Department

No publicly documented, CORS-enabled traffic-speed, incident, or bus-tracking API was identified. Public data portals list transport-related datasets, but not a real-time Dhaka traffic feed suitable for this app. Traffic, bus, and incident modules therefore use clearly labelled demonstration data.

### GTFS / GTFS-Realtime

The app does not claim GTFS support as a working integration. The transit provider interface is shaped so a GTFS adapter can be added later. No verified, maintained, officially licensed Dhaka GTFS feed was confirmed for production use during this review.

### Nominatim / Photon

Both responded. Public Nominatim policy explicitly prohibits autocomplete-style usage. Rather than ship a fragile or abusive geocoder integration, CityPulse uses a curated gazetteer for location search and planning, and links out to OpenStreetMap for external search. This keeps the live experience useful without hammering shared infrastructure.

## 6. Demonstration datasets

The following are authored fixtures in `src/data/demo/`, deterministically generated and labelled `simulated` everywhere they appear:

- Six traffic corridors with path geometry, free-flow speeds, and hourly congestion profiles.
- MRT Line 6 (16-station reference sequence), four bus routes, and one commuter rail route with stops, illustrative frequencies, and fare bands.
- Demonstration air-quality stations with pollutant readings and seven-day hourly history.
- Demonstration weather outlook (used only in demo mode; live mode always calls Open-Meteo).
- Ten city alerts across categories, anchored relative to the current time so the feed stays readable.
- A curated essential-services set for map/list demos, plus demo population of saved-place flows.
- A demo routing graph with explicit speeds, headways, fares, emissions factors, and accessibility flags.

No demo value is ever silently substituted for a failed live request. Live-mode failures render error states with retry; demo data appears only when Demonstration Mode is selected (the first-run default, because most modules have no live feed). A persistent banner states which mode is active.

## 7. Real-time strategy

- No SSE or WebSocket provider exists for Dhaka transport, so none is faked.
- Open-Meteo queries use TanStack Query with a 10-minute stale window, foreground-only adaptive refetch (no background polling), cancellation, one retry with backoff, and cached results keyed by coordinates.
- Overpass and external map data are fetched only on user action.
- Visibility changes pause polling (`refetchIntervalInBackground: false`).
- Demo "updates" are static deterministic fixtures, not animated fake vehicles.

## 8. Attribution obligations shown in the product

- Weather and air-quality data: Open-Meteo.com, data under CC BY 4.0; CAMS atmospheric composition.
- Map data: © OpenStreetMap contributors, ODbL.
- Basemap styles: OpenFreeMap (Liberty), CARTO (Dark Matter / Voyager).
- Nearby queries: OpenStreetMap via Overpass API.
