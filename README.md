# CityPulse

**Understand Your City. Move Smarter.**

CityPulse is a frontend-first urban mobility and public-intelligence platform, initially configured for **Dhaka, Bangladesh**. It brings weather, air quality, public transport reference information, traffic analysis, alerts, nearby services, journey planning, analytics, and a private local commuter workspace into one coherent product.

> **Status:** under active construction. This README is expanded with screenshots, measurements, and run evidence as each phase lands. See `docs/` for decisions made so far.

## What is real, and what is not

CityPulse never labels simulated data as live.

- **Live / available data:** weather and air-quality readings from Open-Meteo; on-demand nearby places from OpenStreetMap via Overpass; map tiles from OpenFreeMap/CARTO.
- **Demonstration data:** traffic, transit routes and schedules, journey estimates, demo air-quality stations, demo weather, and city alerts. Everything simulated is labelled `simulated` and only appears in Demonstration Mode (the default first-run mode, because most Dhaka urban feeds are not publicly available as browser-accessible APIs).
- **On-device only:** saved places, journeys, favorites, local incident reports, preferences, and commute notes. There is no backend, no account system, and no analytics tracking.

The full provider review is in [`docs/DATA_FEASIBILITY.md`](docs/DATA_FEASIBILITY.md).

## Planned stack

Next.js 16 App Router · React 19 · TypeScript (strict) · Tailwind CSS 4 · MapLibre GL JS 6 · Recharts · TanStack Query · Zustand · Dexie (IndexedDB) · Zod · React Hook Form · Vitest · Playwright · axe-core.

See [`docs/TECH_STACK_DECISIONS.md`](docs/TECH_STACK_DECISIONS.md) and [`docs/DESIGN_DIRECTION.md`](docs/DESIGN_DIRECTION.md).

## Documentation map

- [`docs/TECH_STACK_DECISIONS.md`](docs/TECH_STACK_DECISIONS.md) — framework, map, state, styling, and testing choices
- [`docs/DATA_FEASIBILITY.md`](docs/DATA_FEASIBILITY.md) — verified providers, terms, and unavailable feeds
- [`docs/DESIGN_DIRECTION.md`](docs/DESIGN_DIRECTION.md) — visual identity, tokens, layout, and motion rules
- `docs/ARCHITECTURE.md`, `docs/TESTING.md`, `docs/PERFORMANCE_REPORT.md`, `docs/ACCESSIBILITY_REPORT.md` — added with the phases that produce their evidence

## Licence

[MIT](LICENSE). Third-party data and basemaps retain their own licences; attribution is shown in the application.
