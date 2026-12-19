# CityPulse — Design Direction

## Audience and job

CityPulse is for Dhaka residents deciding when to leave, which route to take, whether the air is safe for a walk, and where the nearest essential service is. Reviewers are the secondary audience: the interface should make the engineering underneath legible through clarity and restraint rather than decoration.

## Concept: the city desk

Imagine a nighttime newsroom map desk crossed with a transit control board: deep ink-green surfaces, a bright cartographic canvas, marigold signals, and type that feels published rather than templated. The visual language borrows from Dhaka's street signage, rickshaw enamel colours, and the city's wet winter light — not from generic SaaS gradients.

The map and live readings are the heroes. Chrome recedes so data, geography, and plain-language guidance stay in front.

## Tokens

### Colour roles

- **Ink canvas (dark):** `#071213`; **surface:** `#0D1C1D`; **raised:** `#132829`; **ink text:** `#EEF2EC`.
- **Paper canvas (light):** `#F2EFE7`; **surface:** `#FBFAF5`; **raised:** `#FFFFFF`; **ink text:** `#102022`.
- **Marigold accent:** `#F5B544` dark / `#B9610A` light — primary actions, focus, selected states.
- **Teal:** `#4CC9B5` dark / `#087D71` light — healthy, transit, reference data.
- **Signal colours:** danger `#FF7B7B` / `#C33B44`, warning amber, info sky, good green. Every severity also carries a label and icon/pattern, never colour alone.
- **Lines:** translucent ink at 10–22% so surfaces feel drawn, not boxed.

### Typography

- **Display:** Bricolage Grotesque — slightly condensed, characterful headlines and big readings.
- **Body/UI:** Instrument Sans — compact, legible, tabular numerals for data.
- **Bangla:** Noto Sans Bengali, loaded alongside Latin faces.
- Scale: 12 / 13 / 14 / 16 / 18 / 22 / 28 / 36 / 48 / 60 with fluid `clamp()` for page titles. Body line length capped near 70ch.

### Shape and spacing

- Base spacing unit 4px; page gutters 16px mobile, 24px tablet, 32px desktop.
- Large workspace panels use radius 22px; controls 12px; status chips 999px; data rows stay square-ish or 12px. Radius hierarchy is deliberate.
- Borders are 1px `--line`; elevation comes from surface shifts plus a single soft shadow token, never glow.

## Layout concept

```
Desktop (≥1200px)
┌────────────┬──────────────────────────────────────────────────────┐
│ wordmark   │ city ▾    [search…⌘K]     mode pill  bell  theme    │
│ nav rail   ├──────────────────────────────────────────────────────┤
│  (236px)   │ page header + contextual reading                     │
│            │ ┌───────────────────────────────┐ ┌────────────────┐ │
│ workspace  │ │  primary map / workspace      │ │  pulse rail    │ │
│ city card  │ │  (8 cols)                     │ │  alerts (4)    │ │
│ data mode  │ └───────────────────────────────┘ └────────────────┘ │
│            │ ┌──────────────┐ ┌──────────────┐ ┌────────────────┐ │
│            │ │ AQI panel    │ │ weather      │ │ travel compare │ │
│            │ └──────────────┘ └──────────────┘ └────────────────┘ │
└────────────┴──────────────────────────────────────────────────────┘

Mobile (<768px)
┌─────────────────────────────┐
│ top bar: city · search · ☰  │
│ mode ribbon                 │
│ content (single column)     │
│ map with bottom sheet       │
├─────────────────────────────┤
│ Home  Explore  Plan  Alerts │
└─────────────────────────────┘
```

Asymmetry is intentional: the map spans more columns than the alert rail, readings use oversized numerals while metadata stays quiet, and modules do not repeat the same three-card row.

## Motion

- One short page-enter rise/fade (280ms, 6px) for main content.
- Interactive feedback: 150ms colour/border transitions; drawers 220ms.
- Pulse dot only on live or selected indicators; disabled under reduced motion.
- No scroll-triggered animation, parallax, or decorative continuous motion.

## Voice

Plain verbs, specific places, short sentences. "Plan a journey", "Find nearby services", "Saved on this device" — no "Unlock the power of your city". Empty states say what is missing, why, and what to do next.

## Non-negotiables

Visible focus rings on every control, 44px touch targets for primary mobile actions, semantic landmarks, labelled forms with inline errors, map/list parity, 4.5:1 body contrast, and a persistent mode banner so simulated data can never be mistaken for live data.
