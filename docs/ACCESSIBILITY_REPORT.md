# CityPulse — Accessibility Report

Target: **WCAG 2.2 Level AA** for the dark default theme and equivalent light-theme tokens. Tested on 2026-12-21 with axe-core via Playwright and scripted keyboard checks.

## Automated results

- `npx playwright test e2e/accessibility.spec.ts --project=desktop-chrome` → **16 passed**:
  - 15 routes with zero **serious** or **critical** axe violations using tags `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22aa`:
    `/`, `/explore`, `/journeys`, `/transit`, `/transit/metro-m6`, `/traffic`, `/environment`, `/weather`, `/alerts`, `/nearby`, `/analytics`, `/my-city`, `/settings`, `/sources`, `/about`.
  - Keyboard workflow test (skip link, search shortcut, dialog Escape, focus return).
- `node scripts/axe-audit.mjs` → **15/15 pages clean**, zero rule groups remaining. Raw output in `docs/accessibility-axe-raw.json`.
- Lighthouse Accessibility score **100** on all clean Lighthouse runs: `/` mobile simulated, `/` desktop, `/journeys` mobile simulated, `/journeys` desktop.

### Exclusions in axe scans

MapLibre's own attribution and logo controls (`.maplibregl-ctrl-attrib`, `.maplibregl-ctrl-logo`) are excluded because their DOM is injected and styled by the third-party map library. Our own surrounding styles for attribution were adapted for readable contrast, and attribution text is preserved.

### Issues found and fixed during auditing

The first full axe run flagged 251 contrast nodes and 5 visible-label mismatches. These were fixed rather than suppressed:

1. **Muted/faint text contrast** — dark-theme `--faint` was `#70857f` (4.45:1 on surface, failing 4.5:1 at small sizes). Raised to `#93a7a1` (6.9:1 on surface, 6.0:1 on blended panels); `--muted` raised to `#a8bab4`. Light theme tokens set to `--faint: #56635f`, `--muted: #4f5d59` (≥ 4.8:1 on light surfaces by calculation).
2. **Sidebar section labels** used 70–75% opacity muted text (4.08:1). Now full-opacity sidebar text (7.2:1 on the rail).
3. **Transit route code badges** used white on bright route colours (1.8–2.6:1). Switched to dark ink `#071213` on all route colour badges; severity badges for Critical/Severe changed from low-contrast solid fills to bordered surface chips with danger text.
4. **Label in Name mismatches** on the city selector, search trigger, and notification bell (aria-label text did not contain all visible text). Removed overriding aria-labels and added visually hidden prefixes inside the buttons so the accessible name is computed from content and includes the visible text.
5. **Invalid definition list** in the Traffic KPI strip (`<dl>` groups contained extra `<p>` notes). Converted the strip to plain semantic paragraphs.
6. **Scrollable region not focusable** — the horizontally scrollable hourly weather strip now has `role="region"`, an accessible label, and `tabIndex={0}` with a visible focus ring.
7. **Dialog focus return** — controlled Radix dialogs/sheets had no `Dialog.Trigger`, so focus was not reliably returned to the opener. A `useRestoreFocus` helper now records `document.activeElement` when a dialog opens and restores focus on close (verified by keyboard test).

## Manual / scripted keyboard checks

- First `Tab` from page load focuses **Skip to main content**; Enter moves focus to `#main-content`.
- `Control+K` (or `Meta+K`) opens global search; focus lands in the search field; `Escape` closes the dialog.
- Customize dialog: Escape closes and returns focus to the **Customize dashboard** button.
- Mobile sheets/dialogs use Radix Dialog focus trapping; Escape closes the explore detail sheet (mobile E2E).
- Segmented controls use native radio inputs stretched invisibly over each label, so native radio-group keyboard arrow navigation works; the label shows a visible `:focus-visible` outline.
- All primary actions, inputs, selects, and mobile bottom-nav items are ≥ 44 px high; carousel/scroll containers can be reached by keyboard.

## Semantics and inclusive content

- Landmarks: `aside` navigation, `header`, `main#main-content`, `footer`; one `h1` per page; section panels labelled by their headings.
- Forms: visible `<label>` elements via `Field`, errors/help wired with `aria-invalid` and `aria-describedby`/`id`; required errors use `role="alert"`.
- Maps: every map view has an accessible list/table equivalent (Explore Map/List switch, Nearby Map/List switch, low-data map fallback, WebGL failure message pointing to the list). Interactive features are buttons in the list; map click actions have equivalent list selection.
- Status is never colour-only: data status badges include icons + text, traffic severity badges include icons + labels ("Flowing", "Moderate", "Heavy", "Severe"), AQI bands include names + numeric ranges, and selected segments include "(selected)" in text.
- Toasts use `aria-live="polite"` and `role="status"`; error states use `role="alert"`.
- External links open with `rel="noopener noreferrer"` and are labelled; source URLs are validated to http/https before rendering.
- Bangla interface switches `<html lang>` dynamically and applies Noto Sans Bengali through `:lang(bn)` typography rules.
- `prefers-reduced-motion` and an in-app "Reduce motion" preference disable non-essential animation; the only continuous animation is a small live-status pulse dot.

## Limits and unverified items

- Automated scans were run in the default **dark** theme and at 1440×900. Light-theme tokens were chosen for contrast by calculation, not separately rescanned with axe; mobile axe scanning was not run separately (mobile workflows and overflow checks were).
- Firefox and WebKit were not executed; screen-reader testing with NVDA/VoiceOver was not performed. These remain recommended manual QA steps.
- Third-party map canvas content (tile labels, map feature interaction) has limited screen-reader semantics; the list view is the primary accessible alternative.
- Bangla translations cover interface copy and guidance; proper nouns and dataset metadata remain in English as documented.
