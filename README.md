# EarthSignal

**Live demo:** [earthsignal-orpin.vercel.app](https://earthsignal-orpin.vercel.app/)

EarthSignal is an interactive, accessible web workspace for investigating **precipitation trends in the African Sahel over 1998–2025**. It helps you read a time series, test whether a trend is statistically meaningful, compare sub-regions, examine candidate atmospheric mechanisms, and export a structured evidence report.

Every number carries its provenance and its uncertainty. The app is designed to avoid overstating results: it never presents correlation as causation, and it marks any dataset that has not been verified.

![EarthSignal overview screen](docs/overview.png)

> **Demo data notice.** The public demo and the default configuration use **synthetic, deterministic mock data** (`is_illustrative: true`). The numbers shown are illustrative and are not scientific findings. Real data integration is described in [`INTEGRATION.md`](INTEGRATION.md).

---

## Who is this for?

| You are... | EarthSignal is useful because... |
| :--- | :--- |
| **A frontend developer** | It is a production-grade React + TypeScript + Vite codebase with routing, typed API clients, accessible charts and maps, and a full test suite. |
| **A backend or data engineer** | It defines a clear API contract with Zod schemas and a contract-check script to validate a live server. |
| **A researcher or science communicator** | It shows how to present uncertainty, provenance, and non-causal wording in a data tool. |
| **An accessibility specialist** | It demonstrates WCAG 2.2 AA practices for charts, maps, tabs, modals, and dynamic status messages. |

---

## What you can do in the app

| Task | Screen | Route |
| :--- | :--- | :--- |
| Read the research question and study area | Overview | `/` |
| See a precipitation time series with a Mann–Kendall trend test and Sen's slope | Trend Explorer | `/workspace/trend` |
| Examine candidate mechanisms (moisture, convection, dust) with evidence cards | Atmospheric Investigator | `/workspace/atmosphere` |
| Compare Western, Central, and Eastern Sahel side by side | Regional Comparison | `/workspace/regional` |
| Export a six-section, printable evidence summary (PDF or CSV) | Evidence Report | `/report` |

Your choices (variable, region, period, mechanism) live in the URL. Any view can be bookmarked or shared.

### Key ideas in the interface

- **Provenance badges** show whether a dataset is *verified*, *candidate*, or *acquired*. Unverified data cannot appear as a final result.
- **Confidence pills** describe how strong an evidence claim is, from *Not yet evaluated* to *Strong*.
- **Plain-language glossary** explains terms such as *p-value*, *Sen's slope*, and *anomaly* for non-specialists.
- **Seven UI states** (success, loading, no data, not verified, insufficient observations, non-significant, error) are handled explicitly, so a missing result is never shown as zero.

---

## Use it as a reference

You do not need to adopt the whole project to benefit from it:

- **Study the component library.** Components such as `StateView`, `ProvenanceBar`, `StaleBanner`, and `ConfidencePill` are self-contained and show how to model loading, error, and stale states.
- **Reuse accessible charts.** Each chart has a keyboard-reachable table alternative and a required `title`, `unit`, `sourceLine`, `methodLine`, and `summary`.
- **Work without a backend.** Mock Service Worker serves deterministic fixtures, so you can build and test the UI offline.
- **Learn the testing approach.** Unit, component, integration, end-to-end, and axe-core accessibility tests are all in the repository.
- **Start your own dashboard.** Fork the repository and replace the mock fixtures with your own API.

---

## Quick start

### Prerequisites

- **Node.js LTS** (v20 or newer), which includes npm

### Run locally

```bash
git clone https://github.com/asssilch2006/earthsignal.git
cd earthsignal
npm install
cp .env.example .env
npm run dev
```

On Windows PowerShell, replace `cp` with `Copy-Item`.

Open **http://localhost:3000**. Click **Start Investigation** to explore the workspace.

**Troubleshooting:** if `npm install` fails with an `ERESOLVE` peer-dependency error, run `npm install --legacy-peer-deps`.

### Run the checks

```bash
npm run typecheck     # strict TypeScript
npm run lint          # ESLint, React Hooks, and accessibility rules
npm run test          # unit, component, and integration tests (Vitest)
npm run test:e2e      # end-to-end and accessibility tests (Playwright)
npm run check:contrast
npm run build         # production bundle in dist/
```

---

## Configuration

Copy `.env.example` to `.env` and adjust:

| Variable | Purpose | Default |
| :--- | :--- | :--- |
| `VITE_USE_MOCK` | `true` uses mock data; `false` calls a live backend | `true` |
| `VITE_API_BASE_URL` | Backend origin, required when `VITE_USE_MOCK=false` | empty |
| `VITE_MOCK_SCENARIO` | Mock state to show: `success`, `loading`, `no_data`, `not_verified`, `insufficient`, `non_significant`, `error` | `success` |
| `VITE_MAP_TILE_URL` | Map tile URL containing `{z}`, `{x}`, `{y}` | NASA GIBS satellite imagery |
| `VITE_MAP_ATTRIBUTION` | Attribution shown on the map | `NASA GIBS` |

### Optional: show place names on the map

The default basemap is satellite imagery, which has no labels. To show country and city names, use a streets-style provider such as MapTiler:

```dotenv
VITE_MAP_TILE_URL=https://api.maptiler.com/maps/streets-v2/256/{z}/{x}/{y}.png?key=YOUR_MAPTILER_KEY
VITE_MAP_ATTRIBUTION=© MapTiler © OpenStreetMap contributors
```

Then allow the provider in the Content Security Policy in `vercel.json` and `public/_headers` by adding `https://api.maptiler.com` to `img-src` and `connect-src`. Restrict your key by HTTP referrer in the provider's dashboard. Never commit `.env`, which is already listed in `.gitignore`.

---

## Deployment

EarthSignal builds to a static site. It is deployed on **Vercel** and includes configuration for **Netlify**.

- Vite embeds `VITE_*` variables **at build time**. After changing one in your host's settings, trigger a new deployment.
- Security headers allow only the app's own origin, the configured tile host, and `blob:` workers. Add your backend origin to `connect-src` when you go live.

---

## Project structure

```
src/
├── app/         Routing, environment validation, error boundaries
├── components/  Reusable UI and domain components
├── features/    Screens: overview, trend, atmosphere, regional, report
├── maps/        MapLibre globe, study area map, regional map
├── charts/      Accessible time-series, anomaly, and comparison charts
├── services/    API client, Zod schemas, mock fixtures
└── test/        Vitest suites
docs/            Decisions, limitations, privacy, accessibility, testing
e2e/             Playwright specs
scripts/         Contract check and contrast verification
```

---

## Documentation

- [`CONTRIBUTING.md`](CONTRIBUTING.md): how to contribute and the review checklist
- [`INTEGRATION.md`](INTEGRATION.md): backend API contract and going-live steps
- [`docs/known-limitations.md`](docs/known-limitations.md): current data, boundary, and browser limits
- [`docs/decisions.md`](docs/decisions.md): architecture and scientific decision log
- [`docs/accessibility-audit.md`](docs/accessibility-audit.md): WCAG 2.2 AA checklist
- [`docs/privacy.md`](docs/privacy.md): no login, no cookies, no analytics by default

---

## Status and limitations

EarthSignal is an **MVP**. The interface, routing, accessibility work, and mock data are complete. Real-data integration is not included, and the scientific methodology has open items listed in [`docs/decisions.md`](docs/decisions.md). Results in mock mode are illustrative only.

## Data attribution

NASA Earthdata, NASA GES DISC, and NASA GIBS. EarthCARE: ESA/JAXA. This project is not endorsed by NASA or ESA.

## Contributing

Issues and pull requests are welcome. Read [`CONTRIBUTING.md`](CONTRIBUTING.md) first, especially the rules on scientific wording and accessibility.

## License

No license has been chosen yet. Until one is added, all rights are reserved by the author.