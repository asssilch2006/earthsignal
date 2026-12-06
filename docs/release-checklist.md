# EarthSignal — Pre-Release Verification Checklist

This checklist is written so an independent reviewer who did not build the app can verify every technical, scientific-honesty, accessibility, and deployment requirement before release.

---

## 1. Automated Quality Gates

- [ ] Clean install and all automated suites pass with zero errors:
  ```bash
  npm ci
  npm run typecheck
  npm run lint
  npm run test
  npm run check:contrast
  npm run build
  npm run test:e2e
  ```

## 2. Mock Mode vs. Live Mode Badge Parity

- [ ] **Mock mode (`VITE_USE_MOCK=true`):** Build or run locally and confirm the yellow `Mock data` badge is visible in the top bar and `(illustrative)` / `ILLUSTRATIVE` markers appear beside numeric values.
- [ ] **Live mode (`VITE_USE_MOCK=false`):** Set `VITE_USE_MOCK=false` and `VITE_API_BASE_URL=<staging-or-prod-url>`, run `npm run build`, serve `dist/`, and confirm the `Mock data` badge is **absent** from the top bar.

## 3. Observation Period (`1998–2025` Everywhere)

- [ ] Confirm `2001` does not appear as a start year or period label (`2001–2025` / `startYear: 2001`) in any UI-facing copy or defaults (expected: zero hits; individual calendar-year ticks between 1998 and 2025 inside time-series arrays are expected):
  ```bash
  grep -rnE "2001[–-]2025|start_year[\"']?:\s*2001|startYear:\s*2001" src/ --exclude-dir=test
  ```

## 4. Path-Based Routing Only (No Legacy Hash Routes)

- [ ] Confirm legacy hash routes (`#trend`, `#atmosphere`, `#regional`) do not appear anywhere in `src/` (expected: zero hits):
  ```bash
  grep -rnE "#trend|#atmosphere|#regional" src/ --exclude-dir=test
  ```

## 5. Non-Causal Scientific Copy Guardrail

- [ ] Confirm forbidden causal phrasing (`causes`, `driven by`, `proves`, `due to`) does not appear in UI copy (expected: zero hits; also enforced automatically by `npm run check:contrast`):
  ```bash
  grep -rniE "\bcauses\b|\bdriven by\b|\bproves\b|\bdue to\b" src/ --exclude-dir=test
  ```

## 6. Strict MVP Scope (Zero Out-of-Scope Modules or Symbols)

- [ ] Confirm none of `Scenario` (domain model/page, excluding dev `MockScenario`), `Intervention`, `ModelResult`, `"Solution Lab"`, or `"Impact Scenarios"` exist anywhere in `src/` (expected: zero hits):
  ```bash
  grep -rnE "\bScenario\b|\bIntervention\b|\bModelResult\b|Solution Lab|Impact Scenarios" src/ --exclude-dir=test
  ```

## 7. Agency Attribution Without Logos

- [ ] Confirm no NASA or ESA logo/insignia files exist in `public/` or `src/`:
  ```bash
  find public src -iname "*nasa*" -o -iname "*esa*" -o -iname "*meatball*" -o -iname "*worm*"
  ```
  *(Expected: zero image or SVG logo assets.)*

## 8. Chart Metadata Completeness

- [ ] Verify every chart component in `src/charts/` (`TimeSeriesChart`, `ComparisonChart`, `EarthcareProfileChart`, `ExtremeIndexChart`) accepts and renders `title`, `unit`, `sourceLine`, `methodLine`, and `summary`:
  ```bash
  grep -rnE "title|unit|sourceLine|methodLine|summary" src/charts/*Chart.tsx
  ```

## 9. Hard Refresh on Every Route Returns the App (No 404)

- [ ] On the deployed URL (or `npm run preview` / host preview), navigate directly to and hard-refresh (`Ctrl+Shift+R` / `Cmd+Shift+R`) every route and confirm HTTP `200` returning the React app (never a host 404 page):
  - [ ] `/`
  - [ ] `/workspace/trend`
  - [ ] `/workspace/atmosphere`
  - [ ] `/workspace/regional`
  - [ ] `/report`

## 10. Public Access & Security Headers

- [ ] Open the deployed URL in a private/incognito browser window and confirm the app loads completely with **no login prompt**, **no cookies set**, and valid `Content-Security-Policy` headers permitting `'self'`, the configured map tile host, and `blob:` workers.
- [ ] If switching to a live backend, run live schema contract checks and verify all endpoints pass:
  ```bash
  API_BASE_URL=<live-api-url> npx tsx scripts/contract-check.ts
  ```
