# EarthSignal Redesign Changelog (`CHANGELOG-REDESIGN.md`)

**Palette:** Navy (`#131D38`) / Cream (`#F4F1EA`) / Yellow (`#FFC20D`) · **Standard:** WCAG 2.2 AA · **NASA Space Apps Challenge 2026**

---

## 1. What Changed & Why

### Navigation, Information Architecture & Scope
- Replaced multi-layer sidebar/breadcrumb navigation with a single `64px` **`TopBar`** (`Overview`, `Investigation Workspace`, `Evidence Report`, `Mock data` badge, Dataset Status popover, and `44×44px` mobile full-screen sheet) paired with a numbered 3-step workspace segmented bar (`Trend Explorer`, `Atmospheric Investigator`, `Regional Comparison`) and single Previous/Next footer.
- Kept strict 3-screen scope (`/` Overview, `/workspace/{trend,atmosphere,regional}`, `/report` Evidence Report, plus `*` fallback redirect to `/`) and fixed observation period `1998–2025`.
- Standardized canonical region labels (`Full study area`, `Western Sahel`, `Central Sahel`, `Eastern Sahel`) and workspace tab/H1 labels (`Trend Explorer`, `Atmospheric Investigator`, `Regional Comparison`).

### Visual System & Vector Art
- Implemented CSS-first Tailwind v4 design tokens (`src/styles/theme.css`) enforcing the 60/30/10 Navy/Cream/Yellow budget, three distinct card elevation tiers (`.surface-hero`, `.surface-card-cream`, `.surface-card`/`.surface-subcard`), static `.es-skeleton` loaders, `tabular-nums`, and Navy/Cream non-red error semantics (`DEC-14`).
- Created bespoke Navy/Cream/Yellow vector illustrations (`src/components/icons/MissionIllustrations.tsx`), including `EarthSignalLogo`, workflow icons, `SatelliteConstellationIllustration`, `AtmosphereCrossSectionIllustration`, `RegionalTileGridIllustration`, and `HeroGraticuleGlobeSvg`.

### Charts, Maps & Workspace Ergonomics
- Built two-column desktop Trend Explorer (`xl:grid-cols-12`) pairing the primary `TimeSeriesChart` (zoom presets, `2014 TRMM → GPM` marker, interactive keyboard `year-scrubber`, `"View as table"` row-to-year highlighting) and linked `StudyAreaMap` with stacked `StatisticCard` tiles.
- Lazy-loaded ECharts, MapLibre GL (`OverviewGlobe` globe projection, `StudyAreaMap`, `RegionalComparisonMap`), and `@deck.gl/mapbox` (`AerosolLayer`, mounted only when verified; displays `"Dust layer unavailable: dataset not verified"` otherwise).
- Built `ComparisonChart` with CVD-verified (`ΔE >= 20`) triple encodings (`#FFC20D` solid circle, `#F4F1EA` dashed square, `#8D97B3` dotted triangle) and bidirectional hover/focus highlighting across map, chart, and sticky-column table.
- Created Cream `EvidenceReportView` (`max-w-[880px]`) with Print/Save as PDF (`@media print` running footer), RFC 4180 CSV export, clipboard summary export, and 6 numbered sections.

### Scientific Honesty & Engineering Hygiene
- Derived supporting-evidence status dynamically via `deriveEvidenceStatus()` (`"Not yet evaluated"` whenever comparison values are uncomputed or no trend exists).
- Enforced dataset registry status parity across provenance footers (`NASA MODIS Terra/Aqua` stays `Candidate`; `ESA/JAXA EarthCARE` stays `Acquired` and displays its permanent present-day 2024–2025 scope caveat).
- Enforced `VITE_MAP_TILE_URL` validation in `src/app/env.ts` (loud error when missing/incomplete) and expanded `scripts/check-contrast.ts` to verify WCAG 2.2 AA contrast, deuteranopia/protanopia `ΔE >= 20`, and zero forbidden causal/deprecated terms across `src/`.

---

## 2. Verification Matrix
- `npm run typecheck` (`tsc --noEmit`) — verified passing.
- `npm run lint` (`eslint .` with `typescript-eslint`, `react-hooks`, `jsx-a11y`) — verified passing.
- `npm run test` (`vitest run`) — verifies shell navigation, derived evidence status, provenance parity, non-significant trend sentence, all 7 UI request states, stale banner/Apply flow, partial regional failures, and Evidence Report exports.
- `npm run check:contrast` — verifies 15 WCAG 2.2 AA contrast pairs, pairwise CVD `ΔE >= 20` on all 3 chart series, and 0 copy violations across `src/`.
- `npm run build` — verifies route-level chunk splitting (`vendor-echarts`, `vendor-maplibre`, `vendor-deckgl` excluded from initial entry).

---

## 3. Known Remaining Open Items
- Live NASA GES DISC / Earthdata / ESA backend endpoints remain stubbed behind MSW v2 mock mode (`VITE_USE_MOCK=true`, `is_illustrative: true`) until backend deployment (`INTEGRATION.md`).
- Dataset versions display `[version to verify]` and subregions carry `"Provisional subregion split (not validated)"` pending scientific team ratification.
- Playwright Chromium browser execution (`npm run test:e2e`) depends on installed Playwright browser binaries in the target CI/local environment.
