# EarthSignal

**EarthSignal** is a web application for exploring multi-decade precipitation trends in the African Sahel across the **1998–2025** observation window. It lets you compare regions, examine candidate atmospheric mechanisms, and assemble a structured, printable evidence report, with every value labelled by its data provenance and uncertainty.

It is built as an accessible, dark-theme single-page app. It needs no login, sets no cookies, and includes no analytics by default.

![Status](https://img.shields.io/badge/status-MVP-blue) ![Mode](https://img.shields.io/badge/default-mock%20data-yellow) ![Window](https://img.shields.io/badge/window-1998--2025-green)

> **Default mode is mock data.** Out of the box (`VITE_USE_MOCK=true`), the app serves deterministic, synthetic fixtures through Mock Service Worker. Every mock value is marked `is_illustrative` and displayed with an `Illustrative` or `Mock data` label. No real NASA or ESA data is processed in mock mode.

---

## What you can do with it

| Goal | Where to go |
| :--- | :--- |
| Understand the research question and the study area | **Overview** (`/`) |
| Examine a precipitation time series and its trend statistics | **Trend Explorer** (`/workspace/trend`) |
| Test candidate mechanisms (moisture, convection, dust) | **Atmospheric Investigator** (`/workspace/atmosphere`) |
| Compare Western, Central, and Eastern Sahel side by side | **Regional Comparison** (`/workspace/regional`) |
| Export a six-section scientific summary | **Evidence Report** (`/report`) |

Settings such as variable, region, and period are stored in the URL, so any view can be bookmarked or shared. Unknown paths redirect to the Overview, and `/workspace` redirects to `/workspace/trend`.

---

## Quick start

### Prerequisites

- **Node.js LTS** (v20 or newer), which includes **npm**

### Run locally

```bash
git clone https://github.com/asssilch2006/earthsignal.git
cd earthsignal
npm install
cp .env.example .env
npm run dev
```

On Windows PowerShell, use `Copy-Item .env.example .env` instead of `cp`.

Open **http://localhost:3000**. You will see the Overview. Click **Start Investigation** to explore the mock data.

### Configure the map (optional)

The default basemap is NASA GIBS satellite imagery, which shows no place names. To show country and city names, set a streets-style tile provider in `.env`:

```dotenv
VITE_MAP_TILE_URL=https://api.maptiler.com/maps/streets-v2/256/{z}/{x}/{y}.png?key=YOUR_MAPTILER_KEY
VITE_MAP_ATTRIBUTION=© MapTiler © OpenStreetMap contributors
```

Then update the Content Security Policy in `vercel.json` and `public/_headers` so that `https://api.maptiler.com` is allowed in `img-src` and `connect-src`. Restrict your key by HTTP referrer in the provider's dashboard. Never commit `.env` to Git; it is already listed in `.gitignore`.

---

## Commands

| Command | What it does |
| :--- | :--- |
| `npm run dev` | Start the development server on `http://localhost:3000` |
| `npm run build` | Type-check and compile the production bundle into `dist/` |
| `npm run preview` | Serve `dist/` locally to test the production build |
| `npm run typecheck` | Run strict TypeScript checks without building |
| `npm run lint` | Run ESLint, including React Hooks and accessibility rules |
| `npm run test` | Run the unit, component, and integration test suite (Vitest) |
| `npm run test:e2e` | Run end-to-end, keyboard, responsive, and accessibility tests (Playwright) |
| `npm run check:contrast` | Verify WCAG 2.2 AA contrast and non-causal wording rules |
| `npm run msw:init` | Refresh the mock service worker in `public/` |

To validate a live backend against the frontend schemas:

```bash
API_BASE_URL=https://api.example.org npx tsx scripts/contract-check.ts
```

---

## Deployment

EarthSignal compiles to a static site, so any static host with SPA rewrites works. Configuration is included for:

- **Vercel**, through `vercel.json`
- **Netlify**, through `public/_redirects` and `public/_headers`

**Important:** Vite embeds every `VITE_*` variable at build time, not at runtime. Add them to your host's environment settings, then trigger a new build whenever one changes.

| Variable | Purpose | Example |
| :--- | :--- | :--- |
| `VITE_USE_MOCK` | `true` for mock data, `false` for a live backend | `true` |
| `VITE_API_BASE_URL` | Backend origin when `VITE_USE_MOCK=false` | `https://api.example.org` |
| `VITE_MOCK_SCENARIO` | Mock scenario: `success`, `loading`, `no_data`, `not_verified`, `insufficient`, `non_significant`, `error` | `success` |
| `VITE_MAP_TILE_URL` | Map tile URL with `{z}`, `{x}`, `{y}` | NASA GIBS or MapTiler |
| `VITE_MAP_ATTRIBUTION` | Attribution text shown on the map | `NASA GIBS` |

The security headers allow only the app's own origin, the configured tile host, and `blob:` workers. When you connect a live backend, add its origin to `connect-src`. See [`INTEGRATION.md`](INTEGRATION.md) for the going-live checklist.

---

## Project structure

```
src/
├── app/           Router, environment validation, error boundaries
├── components/    Reusable UI and domain components (badges, banners, states)
├── features/      Screens: overview, trend, atmosphere, regional, report
├── maps/          MapLibre globe, study area map, regional map, boundaries
├── charts/        Time series, anomaly, and comparison charts with accessible tables
├── services/      API client, Zod schemas, and mock fixtures
├── test/          Vitest suites covering routes, states, charts, and maps
docs/              Decisions, limitations, privacy, accessibility, testing
e2e/               Playwright specs
scripts/           Contract check and contrast verification
```

---

## Documentation

- [`CONTRIBUTING.md`](CONTRIBUTING.md): branching, PR flow, and review checklist
- [`INTEGRATION.md`](INTEGRATION.md): backend API contract and going-live steps
- [`docs/known-limitations.md`](docs/known-limitations.md): current data, boundary, and browser limits
- [`docs/decisions.md`](docs/decisions.md): decision log (decided, open, or deferred)
- [`docs/testing.md`](docs/testing.md): testing strategy
- [`docs/accessibility-audit.md`](docs/accessibility-audit.md): WCAG 2.2 AA checklist
- [`docs/privacy.md`](docs/privacy.md): privacy and zero-tracking posture
- [`docs/release-checklist.md`](docs/release-checklist.md): pre-release verification

---

## Status

EarthSignal is an **MVP**. The interface and mock data are complete, and the app is ready for live backend integration. Scientific results shown in mock mode are illustrative and do not represent findings.

## Data attribution

NASA Earthdata, NASA GES DISC, and NASA GIBS. EarthCARE: ESA/JAXA. Results do not imply NASA or ESA endorsement.

## License

To be decided by the project owner.