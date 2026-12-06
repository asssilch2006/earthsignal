<<<<<<< HEAD
# EarthSignal

EarthSignal is a scientific Earth-observation web application for investigating multi-decadal precipitation trends, regional differences, and candidate atmospheric mechanisms across the African Sahel over the **1998–2025** observation window. Built as an accessible, dark-theme frontend with strict provenance tracking and explicit uncertainty reporting, it pairs interactive maps, statistical time-series charts, and a structured scientific Evidence Report without requiring login, cookies, or tracking.

> **Mock mode is the default.** Out of the box (`VITE_USE_MOCK=true`), EarthSignal intercepts API calls in the browser with Mock Service Worker (MSW) and serves deterministic, synthetic fixtures (`is_illustrative: true`). A visible `Mock data` badge appears in the top bar and synthetic values carry inline `(illustrative)` / `ILLUSTRATIVE` markers. No real NASA or ESA data is processed in mock mode.

---

## Quick Start

### Prerequisites

- **Node.js LTS** (v20+ recommended)
- **npm** (bundled with Node.js LTS)

### Run Locally (Mock Mode)

```bash
git clone <repository-url>
cd earthsignal
npm ci
cp .env.example .env
npm run dev
```

Open **`http://localhost:3000`** in your browser. You will immediately see the Overview screen and can click **Start Investigation** to explore the 1998–2025 mock data across all workspace tabs and the Evidence Report.

---

## Commands

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start the local Vite development server on `http://localhost:3000` (mock mode enabled by `.env`). |
| `npm run build` | Run strict TypeScript checking (`tsc --noEmit`) and compile the production static bundle into `dist/`. |
| `npm run preview` | Serve the compiled `dist/` bundle locally to verify production behavior and routing. |
| `npm run typecheck` | Run TypeScript strict type checking (`tsc --noEmit`) without emitting build artifacts. |
| `npm run lint` | Run ESLint across the codebase, including React Hooks and `jsx-a11y` accessibility rules. |
| `npm run test` | Run the Vitest unit, component, and MSW integration test suite. |
| `npm run test:e2e` | Run the Playwright end-to-end, keyboard navigation, responsive touch-target, reflow, and axe-core WCAG 2.2 AA suites. |
| `npm run check:contrast` | Verify Bioluminescence WCAG 2.2 AA contrast ratios, colour-vision-deficiency series separation, palette purity, and non-causal copy guardrails. |
| `npm run msw:init` | Generate or refresh the Mock Service Worker browser script in `public/mockServiceWorker.js`. |

To validate a live staging or production backend against the frontend Zod schemas, run:

```bash
API_BASE_URL=https://api.example.org npx tsx scripts/contract-check.ts
```

---

## Routes

| Route | Screen / Section | Purpose |
| :--- | :--- | :--- |
| `/` | Overview | Research question, featured 1998–2025 Sahel investigation, study area overview, dataset status, and entry point. |
| `/workspace/trend` | Investigation Workspace — Trend Explorer | Variable/region/period selection (1998–2025), study area map, JJAS time series, Modified Mann–Kendall & Sen's slope statistics, and provenance. |
| `/workspace/atmosphere` | Investigation Workspace — Atmospheric Investigator | Evidence cards for candidate mechanisms (`?mech=moisture`, `convection`, `dust`) and present-day EarthCARE vertical profile context. |
| `/workspace/regional` | Investigation Workspace — Regional Comparison | Side-by-side comparison across Western, Central, and Eastern Sahel (provisional subregions) with partial-failure resilience. |
| `/report` | Evidence Report | Six-section printable/exportable scientific summary assembled from the workspace's applied results. |

`/workspace` redirects to `/workspace/trend` while preserving query parameters; unknown paths redirect to `/`.

---

## Deployment Summary

EarthSignal builds to a static single-page application in `dist/` (`npm run build`) and can be hosted on any static host that supports SPA history rewrites (configuration is provided for **Vercel** via `vercel.json` and **Netlify** via `public/_redirects` and `public/_headers`).

- **Build-time environment variables:** All `VITE_*` variables (`VITE_USE_MOCK`, `VITE_API_BASE_URL`, `VITE_MAP_TILE_URL`, `VITE_MAP_ATTRIBUTION`) are embedded by Vite during `npm run build`, not read at runtime. Set them in your hosting provider's build settings and trigger a fresh build whenever they change.
- **Security headers & CSP:** Both `vercel.json` and `public/_headers` ship with a strict production `Content-Security-Policy` allowing `'self'`, the configured NASA GIBS tile host (`https://gibs.earthdata.nasa.gov`), and `blob:` for WebGL/map workers. See `INTEGRATION.md` for adding your live backend origin to `connect-src` and for the opt-in mock-mode CSP variant if you deploy a mock preview.
- **Privacy:** No login, no cookies, and no analytics are enabled by default. See [`docs/privacy.md`](docs/privacy.md).

---

## Project Status & Documentation

- **Status:** MVP (illustrative mock mode default; ready for live backend integration).
- **Known Limitations:** See [`docs/known-limitations.md`](docs/known-limitations.md) for all current data, boundary, variable, and browser limitations.
- **Further Documentation:**
  - [`CONTRIBUTING.md`](CONTRIBUTING.md) — Contribution rules, module placement, and PR review checklist
  - [`INTEGRATION.md`](INTEGRATION.md) — Backend API contract, going-live checklist, and contract tests
  - [`docs/testing.md`](docs/testing.md) — Automated and manual testing strategy
  - [`docs/accessibility-audit.md`](docs/accessibility-audit.md) — Dated WCAG 2.2 AA audit checklist and ARIA verification notes
  - [`docs/decisions.md`](docs/decisions.md) — Architectural and scientific decision log (`Decided` and `Open`)
  - [`docs/release-checklist.md`](docs/release-checklist.md) — Pre-release verification checklist
  - [`docs/privacy.md`](docs/privacy.md) — Privacy and zero-tracking posture

---

## Attribution & License

Data attribution: NASA Earthdata, NASA GES DISC, NASA GIBS. EarthCARE: ESA/JAXA.

=======
# earthsignal
>>>>>>> 14494f257bc8d4e846ccec3d8114c6db8a23fa4c
