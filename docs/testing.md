# EarthSignal — Testing Strategy

EarthSignal uses a layered test strategy spanning pure unit logic, React component state rendering, MSW network contract handling, Playwright end-to-end journeys, automated WCAG 2.2 AA accessibility scans, and targeted manual verification.

---

## 1. Unit Tests (Vitest)

**Run:** `npm run test`

Pure TypeScript modules and scientific guards are verified in isolation:

- **Formatters & copy utilities:** Number precision, tabular units, date/year window formatting (`1998–2025`), and report export formatting (CSV and plain-text summary).
- **Applied / draft / stale synchronization:** URL-backed applied parameters vs. Zustand draft edits, stale detection (`draft !== applied`), and browser back/forward restoration.
- **Error-to-state mapping:** Deterministic mapping of HTTP status codes, server error codes (`NO_DATA`, `DATASET_NOT_VERIFIED`, `INSUFFICIENT_OBSERVATIONS`, `VALIDATION_ERROR`, `INTERNAL`, `UPSTREAM_UNAVAILABLE`), and client errors (`TIMEOUT`, `NETWORK`, `SCHEMA_MISMATCH`) into EarthSignal's seven UI states—ensuring `no_significant_trend` (`HTTP 200`) maps to `"non_significant"`, never `"error"`.
- **Zod schema parsing:** Runtime validation of every request/response schema in `src/types/api.ts`, rejecting malformed payloads and `2001` start-year drift.
- **`is_illustrative` guard:** Confirms every mock fixture with numeric results sets `provenance.is_illustrative: true` and passes deterministic seeded reproducibility checks.
- **ConfidenceBand series builder:** Verifies lower/upper 95% confidence band series alignment and null/gap handling without fabricating zero values.

---

## 2. Component Tests (Vitest + React Testing Library)

**Run:** `npm run test`

Components are rendered in JSDOM with full providers (`AppProviders`, `MemoryRouter`, MSW test server):

- **`StateView` across all seven states:** `loading`, `no_data`, `dataset_not_verified`, `insufficient_observations`, `non_significant`, `error` (retryable and non-retryable), and `success`.
- **Screen-level key states:**
  - **Overview (`/`):** Featured investigation card, dataset status badges, methodology dialog, and loading/error states.
  - **Trend Explorer (`/workspace/trend`):** Control bar disabled-variable tooltips, stale banner and dimmed results (`70%` opacity) on draft edits, Apply URL write, `StatisticCard` null `[value]` placeholder, and chart table fallback.
  - **Atmospheric Investigator (`/workspace/atmosphere`):** Dependency note when trend has not been run, `?mech=` sub-tabs (`moisture`, `convection`, `dust`), candidate dataset gating, and EarthCARE present-day caveat.
  - **Regional Comparison (`/workspace/regional`):** Minimum 2-region checkbox validation, Apply Comparison gating, partial-region failure preservation, and interactive subregion table/map selection.
  - **Evidence Report (`/report`):** Empty state when no analysis has been run, six ordered sections, dynamic period subtitle, 8-column Data sources table (`Not verified` for candidate datasets), five fixed scientific limitations, and print/CSV/copy actions.

---

## 3. Integration Tests (MSW v2)

**Run:** `npm run test`

MSW (`src/services/mocks/handlers.ts`) intercepts all eight `/api/v1` endpoints in Node (`setupServer`) and browser (`setupWorker`) modes:

- Exercises every endpoint across all seven scenarios (`success`, `loading`, `no_data`, `not_verified`, `insufficient`, `non_significant`, `error`) plus `partial_regional`.
- Verifies `GET` retry backoff (`300 ms`, `900 ms`) and guarantees `POST` analysis endpoints never auto-retry.
- For live staging/production verification outside MSW, run the Zod contract checker (`API_BASE_URL=<url> npx tsx scripts/contract-check.ts`) documented in [`INTEGRATION.md`](../INTEGRATION.md).

---

## 4. End-to-End Tests (Playwright)

**Run:** `npm run build && npm run test:e2e`

Playwright runs against the compiled `dist/` bundle across four viewport projects (`desktop-1440`, `tablet-1024`, `tablet-768`, `mobile-390`) covering three core user journeys:

1. **Primary investigation journey:** `Overview → Start Investigation → Trend Explorer (Apply) → Atmospheric Investigator (Moisture / Convection / Dust) → Evidence Report`.
2. **Stale-state flow:** Editing Region/Period marks results stale without refetching (`Stale: apply to update.`), auto-expands mobile `"Edit selection"` controls, and clears stale state only when **Apply Analysis** is triggered.
3. **Regional comparison & partial results:** Selecting provisional Sahel subregions, triggering **Apply Comparison**, verifying computed comparison table/chart output, and confirming partial subregion errors do not discard valid regions.

---

## 5. Automated Accessibility & Responsive Audits (axe-core via Playwright)

**Run:** `npm run test:e2e` and `npm run check:contrast`

- **`@axe-core/playwright` (`e2e/accessibility.spec.ts`):** Runs WCAG 2.2 AA (`wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22aa`) checks across all 5 screens and all 7 Trend states across all 4 viewports, asserting zero serious/critical (and zero total) violations.
- **Responsive touch targets & reflow (`e2e/responsive-touch.spec.ts`):** Verifies `>= 44×44px` interactive targets on tablet and mobile, `44×44px` chart zoom controls at all breakpoints, zero horizontal overflow at `320px` width and `200%` zoom, minimum `16px` mobile body / `12px` smallest label typography, and `prefers-reduced-motion: reduce`.
- **Contrast, CVD & honesty check (`npm run check:contrast`):** Verifies WCAG 2.2 AA contrast ratios, colour-vision-deficiency ΔE separation on chart series, palette purity, and zero forbidden causal wording.

---

## 6. Manual Verification

Before public release, complete these manual spot checks and record results in [`docs/accessibility-audit.md`](accessibility-audit.md):

- **Keyboard-only walkthrough:** Navigate Overview → Workspace tabs → controls → dialogs/Sheets → Evidence Report using only `Tab`, `Shift+Tab`, `Enter`, `Space`, arrow keys, `Home`/`End`, and `Escape`.
- **Screen reader spot checks:** Run **NVDA on Windows** and **VoiceOver on macOS/iOS** on Trend Explorer and Evidence Report to confirm spoken units, landmarks, status live regions, and table header associations.
- **200% browser zoom & reflow:** Verify readability and zero horizontal page scroll at `200%` browser zoom and `320px` narrow mobile width.
- **Reduced motion:** Enable OS-level "Reduce motion" and confirm the Overview globe starts paused and all CSS/map transitions are disabled.

See the latest dated verification status and Playwright ARIA tree notes in [`docs/accessibility-audit.md`](accessibility-audit.md).
