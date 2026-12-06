# EarthSignal — Full Visual & UX Redesign Plan

**Palette:** Navy (`#131D38`, 60%) / Cream (`#F4F1EA`, 30%) / Yellow (`#FFC20D`, 10%)  
**Target Standard:** WCAG 2.2 AA · NASA Space Apps Challenge 2026  
**Scope:** 3 Screens (`/` Overview, `/workspace/*` Investigation Workspace with 3 tabs, `/report` Evidence Report) + `*` fallback → `/`  
**Analysis Window:** `1998–2025` only

---

## 1. Target Information Architecture

### 1.1 Global Navigation Shell (`TopBar` + `Shell`)
- **Single Top Bar (`64px`)** replaces any left sidebar or redundant breadcrumb bar:
  - **Left**: Original vector orbit-mark logo (`EarthSignalLogo`) + `EarthSignal` wordmark linking to `/`.
  - **Center**: Three primary navigation links (`Overview` → `/`, `Investigation Workspace` → `/workspace/trend`, `Evidence Report` → `/report`) with a `3px` yellow (`#FFC20D`) bottom indicator on the active section.
  - **Right**: Compact `Mock data` badge (`MockBadge`, rendered only in mock mode) and a **Dataset Status Popover** (`@radix-ui/react-popover`) listing all four datasets (`NASA GPM IMERG`, `NASA MERRA-2`, `NASA MODIS Terra/Aqua`, `ESA/JAXA EarthCARE`) with icon + text status pills (`Verified`, `Candidate`, `Acquired`) and full wrapped names.
  - **Mobile (`< 768px`)**: A `44×44px` menu toggle opens a full-screen dialog (`role="dialog" aria-modal="true"`) containing the 3 primary navigation items and full dataset status list.

### 1.2 Workspace Step Navigation (`WorkspaceLayout`)
- Inside `/workspace/*`, a **numbered 3-step segmented control**:
  1. `1 Trend Explorer` (`/workspace/trend`)
  2. `2 Atmospheric Investigator` (`/workspace/atmosphere`)
  3. `3 Regional Comparison` (`/workspace/regional`)
  Rendered as `<Link>` elements with `aria-current="page"` and query-parameter preservation.
- **Single Previous / Next Footer** at the bottom of the workspace:
  - Step 1 (`Trend Explorer`): `Back: Overview` · `Next: Atmospheric Investigator`
  - Step 2 (`Atmospheric Investigator`): `Previous: Trend Explorer` · `Next: Regional Comparison`
  - Step 3 (`Regional Comparison`): `Previous: Atmospheric Investigator` · `Generate Evidence Report` (single yellow CTA at page bottom if primary action, or cream CTA when primary action is above).

### 1.3 Canonical Naming & Scientific Honesty
- **Tab & H1 Labels**: `Trend Explorer`, `Atmospheric Investigator`, `Regional Comparison`.
- **Region Labels**: `Full study area` (`sahel`), `Western Sahel` (`western`), `Central Sahel` (`central`), `Eastern Sahel` (`eastern`). Subregions are always labeled `"Provisional subregion split (not validated)"`.
- **Datasets & Versions**: `NASA GPM IMERG`, `NASA MERRA-2`, `NASA MODIS Terra/Aqua`, `ESA/JAXA EarthCARE` showing `[version to verify]` only (no invented collection IDs).
- **Dust Mechanism**: `"Dust–radiation interaction (candidate mechanism)"`.
- **Derived Supporting-Evidence Status**: Never hard-coded; computed dynamically from `comparison` (`"Not yet evaluated"` when `relationship === null` or `statistic_p === null` or no trend exists).
- **Provenance Status Parity**: Provenance status strictly equals dataset registry status (`candidate` dataset never displays `verified` provenance).
- **Zero Forbidden Causal Words**: `causes`, `caused by`, `driven by`, `proves`, `due to`, `leads to`, `forcing` are forbidden across `src/` and fixtures and enforced in `npm run check:contrast`.

---

## 2. Visual System & Component Changes

### 2.1 Color System & Three-Tier Surface Hierarchy (`src/styles/theme.css`)
- **60% Navy**: `--navy-900: #131D38`, `--navy-800: #1B284B`, `--navy-700: #243560`
- **30% Cream**: `--cream-100: #F4F1EA`, `--cream-200: #E8E3D7`
- **10% Yellow**: `--yellow-500: #FFC20D`, `--yellow-600: #E0A800`, `--yellow-tint: rgba(255, 194, 13, 0.14)`
- **Muted Accessible Inks**: `--ink-muted-on-navy: #8D97B3` (≥ 5.7:1 on `#131D38`), `--ink-muted-on-cream: #3A4668` (≥ 8.2:1 on `#F4F1EA`).
- **Elevation Levels**:
  1. `.surface-hero` — Deep navy gradient (`#131D38` → `#1B284B`), 1px cream hairline (16%), 24px radius, 32px padding, deep shadow.
  2. `.surface-card-cream` — Solid cream (`#F4F1EA`), dark navy text (`#131D38`), 16px radius, 24px padding, crisp border & shadow.
  3. `.surface-card` / `.surface-subcard` — Raised navy (`#1B284B` / `#243560`), cream text, 12px radius, 20px padding, 1px cream hairline (12%).
- **Single-Yellow Discipline**: Yellow is strictly reserved for the active navigation/tab state, the single primary CTA per screen, the primary series / study-area outline, and the key metric accent. Errors use navy surface, cream outline, alert icon, and `"Error:"` prefix (never red).

### 2.2 Original Vector Art (`src/components/icons/MissionIllustrations.tsx`)
- `EarthSignalLogo`: Orbital arc + precision signal mark in cream & yellow.
- `SatelliteConstellationIllustration`: GPM, MERRA-2, MODIS, and EarthCARE orbital tracks over the Sahel band.
- `AtmosphereCrossSectionIllustration`: Atmospheric profile schematic (surface → boundary layer → troposphere → satellite sensor).
- `RegionalTileGridIllustration`: Western, Central, and Eastern Sahel schematic grid.
- Mechanism header illustrations (`MoistureIllustration`, `ConvectionIllustration`, `DustIllustration`) and fallback SVG graticule globe.

### 2.3 Screen Architecture
1. **Overview (`/`)**: Hero + lazy-loaded `OverviewGlobe` (MapLibre globe + pauseable ambient starfield + SVG graticule fallback), 4-step workflow cards (`Detect`, `Investigate`, `Explain`, `Report`), Featured investigation preview card (`(illustrative)` badges on metrics), `"How to read this"` strip, Dataset status cards (full wrapping text), Plain-language glossary, Attribution footer + Methodology/Limitations modal.
2. **Trend Explorer (`/workspace/trend`)**: Single cream parameter bar (`Variable`, `Region`, `1998–2025`, single yellow `Apply` button), 5-step horizontal stepper, 2-column desktop results (`xl:grid-cols-12`: 8 cols TimeSeriesChart + zoom presets + year scrubber + data table toggle + single provenance bar; 4 cols 4 StatisticCards with `(illustrative)` badge next to every synthetic value), linked `StudyAreaMap`, Extreme indices panel, and single Statistical Interpretation card.
3. **Atmospheric Investigator (`/workspace/atmosphere`)**: Read-only context strip (`"Precipitation · Full study area · 1998–2025"` + `"Change in Trend Explorer"` link), `?mech=` segmented control (`Moisture`, `Convection`, `Dust`), 5-section Evidence Card with derived status badge, EarthCARE vertical extinction profile + permanent present-day warning (`2024–2025`, cannot prove a 1998–2025 trend), and interpretation card.
4. **Regional Comparison (`/workspace/regional`)**: Accessible `<fieldset>` with 3 selectable region cards (`Western Sahel`, `Central Sahel`, `Eastern Sahel`), single yellow `"Compare regions"` CTA, side-by-side `RegionalComparisonMap` + multi-line `ComparisonChart` with bidirectional hover/focus linking, partial-failure handling, and sticky-column table.
5. **Evidence Report (`/report`)**: Top action bar (`Print / Save as PDF`, `Download CSV`, `Copy summary`), Cream document sheet (`max-w-[880px]`) with prominent `ILLUSTRATIVE` banner, 6 numbered sections (`1 Executive summary` through `6 Scientific limitations`), plain-language glossary, and `@media print` header/footer formatting.

---

## 3. Planned File Inventory

- **Docs & Config**: `PLAN.md`, `docs/decisions.md`, `docs/DESIGN.md`, `docs/known-limitations.md`, `INTEGRATION.md`, `README.md`, `CHANGELOG-REDESIGN.md`, `.env`, `.env.example`, `index.html`, `metadata.json`, `tsconfig.json`, `tsconfig.node.json`, `eslint.config.js`, `components.json`, `vite.config.ts`, `playwright.config.ts`, `public/favicon.svg`, `public/mockServiceWorker.js`
- **Styles & Scripts**: `src/styles/theme.css`, `scripts/check-contrast.ts`, `scripts/contract-check.ts`
- **Core App & API**: `src/app/env.ts`, `src/app/routeConfig.ts`, `src/lib/constants.ts`, `src/lib/utils.ts`, `src/types/api.ts`, `src/stores/investigationStore.ts`, `src/hooks/useAppliedParams.ts`, `src/services/api/client.ts`, `src/services/api/endpoints.ts`, `src/services/api/errors.ts`
- **MSW Fixtures & Handlers**: `src/services/mocks/fixtures/{datasets,investigations,trend,mechanisms,evidence,regions,report,prepared}.ts`, `src/services/mocks/handlers.ts`, `src/services/mocks/browser.ts`, `src/services/mocks/server.ts`
- **UI & Domain Components**: `src/components/icons/MissionIllustrations.tsx`, `src/components/ui/{Button,Card,Select,Tabs,Tooltip,Sheet,Skeleton,Badge,Dialog,index}.tsx`, `src/components/domain/{ConfidencePill,DatasetStatusCard,Expander,MockBadge,ProvenanceBar,StateView,Stepper,GlossarySection,index}.tsx`, `src/components/layout/{TopBar,Shell}.tsx`, `src/routes/workspace/layout.tsx`
- **Charts & Maps (Lazy-Loaded)**: `src/charts/{EChart,TimeSeriesChart,ComparisonChart,ExtremeIndexChart,EarthcareProfileChart,StatisticCard,index}.tsx`, `src/maps/{boundaries,OverviewGlobe,StudyAreaMap,RegionalComparisonMap,MapLegend,AerosolLayer,index}.tsx`
- **Feature Views & Entry**: `src/features/overview/OverviewView.tsx`, `src/features/trend/TrendExplorerView.tsx`, `src/features/atmosphere/AtmosphericInvestigatorView.tsx`, `src/features/regional/RegionalComparisonView.tsx`, `src/features/report/EvidenceReportView.tsx`, `src/App.tsx`, `src/main.tsx`
- **Tests & Verification**: `src/test/setup.ts`, `src/test/{honesty,states,workspace,report}.test.tsx`, `e2e/accessibility.spec.ts`

---

## 4. Risks & Mitigations

1. **WebGL absence in headless/JSDOM environments**: `OverviewGlobe` and 2D MapLibre components check WebGL capability safely and render an accessible interactive SVG graticule globe or vector boundary map fallback whenever WebGL cannot initialize.
2. **Bundle bloat on Overview (`/`)**: ECharts and full chart/map bundles are dynamically imported per workspace route; Overview only lazy-loads `OverviewGlobe`.
3. **Color-vision deficiency & contrast regressions**: `scripts/check-contrast.ts` validates WCAG 2.2 AA foreground/background ratios (`>= 4.5:1` text, `>= 3.0:1` UI) plus deuteranopia & protanopia `ΔE >= 20` on all chart series colors, alongside forbidden-word scanning across `src/` and fixtures.
4. **Dev server / Playwright port conflicts**: `vite.config.ts` serves on port `3000` for runtime compatibility while Playwright executes against `vite preview` on port `4173`.

---

## 5. Phase Gates (Run After Every Phase)

1. `npm run typecheck`
2. `npm run lint`
3. `npm run test`
4. `npm run check:contrast`
5. `npm run build`
