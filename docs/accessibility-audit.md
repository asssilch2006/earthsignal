# EarthSignal Accessibility & Responsive Audit

- **Audit date:** 2026-12-05
- **Target standard:** WCAG 2.2 Level AA (`wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22aa`)
- **Application scope:** Overview (`/`), Investigation Workspace — Trend Explorer (`/workspace/trend`), Atmospheric Investigator (`/workspace/atmosphere`), Regional Comparison (`/workspace/regional`), and Evidence Report (`/report`)
- **Analysis period:** 1998–2025 (JJAS seasonal window)
- **Breakpoints verified:**
  - Desktop: `>= 1280px` (verified at `1440×900`, `1280×720`) — full `240px` sidebar, multi-column cards
  - Tablet: `768px–1279px` (verified at `1024×768` and `768×1024`) — `56px` icon rail expanding to `240px` focus-trapped Sheet overlay, 2-column cards where space allows
  - Mobile: `< 768px` (verified at `390×844` and `320×568`) — `44×44px` menu button opening fullscreen `role="dialog" aria-modal="true"` with 3 nav items + dataset status block, single-column cards

---

## Audit Checklist (10 Items)

| # | Requirement | Status | Verification Evidence |
| --- | --- | --- | --- |
| 1 | Zero axe serious/critical violations on all screens and all seven states | **PASS** | Automated `@axe-core/playwright` audit (`e2e/accessibility.spec.ts`) executed across all 4 viewport projects (`desktop-1440`, `tablet-1024`, `tablet-768`, `mobile-390`) on Overview, Trend Explorer, Atmospheric Investigator (`moisture`, `convection`, `dust`), Regional Comparison (`initial` and `computed`), Evidence Report (`empty` and `populated`), and all 7 Trend states (`success`, `loading`, `no_data`, `not_verified`, `insufficient`, `non_significant`, `error`). **0 serious, 0 critical, and 0 total WCAG 2.2 AA violations.** |
| 2 | Keyboard-only walkthrough completes without a mouse | **PASS** | Automated keyboard-only spec (`e2e/keyboard-walkthrough.spec.ts`) verified skip link (`Skip to main content` → `#main-content`), `Overview → Start Investigation → Trend Explorer` (region change via `Enter`/`ArrowDown`/`Enter` + `Apply Analysis`), `Atmospheric Investigator` (`ArrowRight`/`Home`/`End` across `Moisture`, `Convection`, `Dust`), and `Evidence Report`. Verified route-change focus moves to page `h1` with live-region announcement (`Navigated to …`), and tablet/mobile Sheet dialogs trap focus, close on `Escape`, and restore focus to invoking button. |
| 3 | Focus visible on every interactive element (`2px` aqua ring, `2px` offset) | **PASS** | Global `*:focus-visible` rule in `src/styles/theme.css` enforces `outline: 2px solid var(--accent-aqua); outline-offset: 2px;` (`#00B8FF` on `#04161A`/`#0B2228` dark backgrounds, contrast ratio `> 7.5:1`), reinforced on Radix triggers, links, buttons, tabs, switches, checkboxes, and chart controls. |
| 4 | Screen reader pass (NVDA on Windows, VoiceOver on macOS/iOS) on Trend Explorer and Report | **PENDING MANUAL TEST** | Live Windows NVDA and macOS/iOS VoiceOver hardware/OS passes cannot execute inside this Linux headless environment and remain **Pending manual test** prior to production release. Automated Playwright ARIA accessibility-tree snapshots (`ariaSnapshot()`) were captured and verified on both Trend Explorer and populated Evidence Report (see ARIA tree verification notes below). |
| 5 | Contrast check (`npm run check:contrast`) clean | **PASS** | `npm run check:contrast` passed with 0 contrast, palette, blur/gradient, or forbidden-copy violations across all Bioluminescence tokens (`#04161A`, `#0B2228`, `#F2F5F7`, `#B5C8CE`, `#8FA8AF`, `#00B8FF`, `#2DFFD0`, `#FFD166`, `#5C8A94`, `#3E6B75`). |
| 6 | Colour-blind check: trend direction, statuses, and chart series legible without colour | **PASS** | Verified non-colour redundant encodings throughout: trend direction pairs neutral pearl directional arrows (`ArrowUp`/`ArrowDown`/`Minus`) with explicit text labels (`Increasing`/`Decreasing`/`No monotonic trend`); dataset and region status badges pair distinct shapes (`Check`, `Circle`, `AlertTriangle`, `Clock`) with text labels; ECharts series distinguish lines by stroke dash pattern and marker geometry (aqua solid + circles for observations, gold dashed for trend, pearl dashed for 2014 TRMM→GPM transition, western solid circles / central dashed squares / eastern dotted triangles) plus full HTML `View as table` fallback on every chart. |
| 7 | Reduced-motion check: `prefers-reduced-motion: reduce` disables all motion | **PASS** | Automated spec (`e2e/responsive-touch.spec.ts` with `page.emulateMedia({ reducedMotion: "reduce" })`) verified Overview 3D globe starts paused (`Play globe rotation`), `.es-result-fade` animation computes to `none`, CSS transitions compute to `<= 0.01ms`, and MapLibre `zoomIn`/`zoomOut` honours `duration: 0`. |
| 8 | Text resize to 200% and 320px reflow without horizontal scroll | **PASS** | Automated reflow spec (`e2e/responsive-touch.spec.ts`) verified `document.documentElement.scrollWidth <= window.innerWidth + 1` across all 5 screens at `320×568` narrow mobile, `640×400` (`200%` page zoom of `1280px`), and `1280×720` with `html { font-size: 32px }` (`200%` text resize). Verified body text `>= 16px` on mobile and no visible text `< 12px` anywhere. |
| 9 | Touch targets `>= 44×44px` on tablet and mobile | **PASS** | Automated bounding-box audit (`e2e/responsive-touch.spec.ts`) measured every visible interactive control (`a[href]`, `button`, `input`, `select`, `summary`, `[role="tab"]`, `[role="switch"]`, `[role="combobox"]`) across all 5 views on `tablet-1024`, `tablet-768`, and `mobile-390` — **0 elements below `44×44px`**. Chart `Zoom in`, `Zoom out`, and `Reset zoom` buttons also meet `>= 44×44px` at every breakpoint (Desktop, Tablet, Mobile). |
| 10 | No hover-only info; tooltips open on focus and tap | **PASS** | Radix `Tooltip` and `Popover` triggers (`ConfidencePill`, `StatisticCard` info icons, `Select` info icons, disabled variable explanations) support keyboard focus and tap activation; ECharts tooltips configure `triggerOn: "mousemove|click"` with `confine: true`; maps provide keyboard/click region selection panels alongside the canvas. |

---

## Playwright ARIA Accessibility Tree Verification Notes (Item 4 Supplement)

Because NVDA (Windows) and VoiceOver (macOS/iOS) must be run manually on target desktop/mobile OSes, we verified the exposed Chromium ARIA accessibility trees on **Trend Explorer** and **Evidence Report** via Playwright `locator("main").ariaSnapshot()`:

### Trend Explorer (`/workspace/trend`)
- **Landmarks:** `<header>` (`banner`), `<aside aria-label="Primary navigation and dataset status">` (`complementary`), `<nav aria-label="Primary navigation">`, `<nav aria-label="Breadcrumb">`, `<nav aria-label="Workspace sections">` (real route links, no `role="tablist"`), `<main id="main-content">`, and `<nav aria-label="Workspace step navigation">`.
- **Live regions & focus:** Route-change `<div role="status" aria-live="polite">` announces `"Navigated to Trend Explorer"` while moving focus to `<h1>Trend Explorer</h1>`; calculation status exposes `role="status"` announcements (`"Calculating analysis…"` / `"Trend analysis complete for Full study area, 1998 to 2025."`).
- **Controls & semantics:** Variable, Region, Start year, and End year expose `combobox` roles with programmatic labels; Region info button exposes `button "About Region"`; map exposes `group "Map zoom and view controls"`, `region "Map of the Sahel study area and subregions"`, and `group "Select study area or subregion"` with `aria-pressed` state on the selected region button; `StatisticCard` renders valid `<dl>` containing strictly `<dt>` and `<dd>` children (including spoken full-unit screen-reader labels).
- **Mobile (`< 768px`) enhancement:** Exposes `combobox "Workspace section"` for compact route selection while preserving `<nav aria-label="Workspace sections">` links in the DOM, plus collapsed-by-default `"Edit selection"` disclosure (`aria-expanded="false"`, auto-expanding when draft state becomes stale) displaying the applied summary line.

### Evidence Report (`/report`, populated after Trend Explorer)
- **Heading & landmark hierarchy:** Single `<h1>EarthSignal Scientific Investigation Report</h1>`, plain non-sticky `<nav aria-label="Report sections">` linking to `#sec-1` through `#sec-6`, and six ordered `<section aria-labelledby="sec-1..sec-6">` regions (`Executive summary`, `Data sources`, `Trend results`, `Regional comparison`, `Physical evidence`, `Scientific limitations`) with strictly ordered `h2` → `h3` → `h4` headings.
- **Data tables:**
  - `table "Data sources and status"` exposes `<caption>`, 8 `<th scope="col">` column headers (`Dataset`, `Version`, `Agency`, `Variable`, `Units`, `Region`, `Period`, `Status`), and `<th scope="row">` dataset names; unverified candidate datasets explicitly show `"Not verified"`.
  - `table "Regional trend comparison (1998–2025)"` exposes `<caption>`, 5 column headers, and row headers for Western, Central, and Eastern Sahel.
- **Charts & scientific caveats:** `TimeSeriesChart` exposes `region "JJAS Seasonal Precipitation"`, `switch "Show trend line"`, `group "Chart zoom controls"` (`Zoom in`, `Zoom out`, `Reset zoom`), text series cue summary, and `button "View as table"`. EarthCARE card exposes a semantic `role="note"` caveat (`"EarthCARE describes present conditions only and cannot establish a multi-decadal trend."`).

---

## Defects Identified & Remediated During Audit
1. **WCAG 1.3.1 (`definition-list`) violation in `StatisticCard`:** Moved the `About <metric>` tooltip button inside `<dt>` so `<dl>` contains only valid `<dt>` and `<dd>` direct children.
2. **Touch targets below `44×44px` on `Breadcrumb` links on tablet/mobile:** Expanded breadcrumb link hit areas to `min-h-[44px] min-w-[44px]` below `1280px`.
3. **Desktop chart zoom/reset button height (`36px` vs `44px`):** Added explicit `xl:min-h-[44px] xl:min-w-[44px]` overrides across all four ECharts components (`TimeSeriesChart`, `ComparisonChart`, `EarthcareProfileChart`, `ExtremeIndexChart`) so zoom controls remain `>= 44×44px` at every breakpoint.
4. **Sub-12px map/table footnote text (`11px`):** Upgraded remaining `text-[11px]` captions in `MapLegend`, `StudyAreaMap`, `RegionalComparisonMap`, `AerosolLayer`, `RegionalComparisonView`, and `EvidenceReportView` to `text-xs` (`12px`).

---

## Automated Verification Commands
- `npm run check:contrast` — **PASS** (0 violations)
- `npm run test` — **PASS** (15/15 files, 105/105 Vitest tests)
- `npm run test:e2e` — **PASS** across `desktop-1440`, `tablet-1024`, `tablet-768`, and `mobile-390`
