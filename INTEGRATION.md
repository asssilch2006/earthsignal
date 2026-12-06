# EarthSignal — Backend Integration Contract

This document is the authoritative contract between the **EarthSignal** frontend (React 19 + TypeScript strict + Zod + TanStack Query v5) and the standalone backend API.

- **Analysis Window**: `1998–2025` inclusive (JJAS seasonal months `6–9`). Never `2001`.
- **Base Prefix**: `/api/v1`
- **Authentication**: None. No login, no session cookies, no API keys in client code.
- **Single Source of Truth**: Runtime Zod schemas in `src/types/api.ts`. Every 2xx response is validated against its schema; any mismatch raises client error `SCHEMA_MISMATCH`.
- **Out of Scope**: `Scenario`, `Intervention`, `ModelResult`, projections, and intervention endpoints do not exist and must not be added.

---

## 1. Error Envelope & Error-to-UI Mapping

Every non-2xx error returned by the backend must use this JSON envelope (`ApiErrorBodySchema`):

```json
{
  "error": {
    "code": "NO_DATA",
    "message": "No observations available for the requested region and period.",
    "retryable": false,
    "details": {
      "region_id": "western"
    }
  }
}
```

- **Server error codes** (`ServerErrorCodeSchema`): `VALIDATION_ERROR`, `NOT_FOUND`, `NO_DATA`, `DATASET_NOT_VERIFIED`, `INSUFFICIENT_OBSERVATIONS`, `UPSTREAM_UNAVAILABLE`, `INTERNAL`.
- **Client-only error codes** (never returned by the server): `TIMEOUT` (10 s `AbortController`), `NETWORK`, `SCHEMA_MISMATCH`.
- If a non-2xx response cannot be parsed as `ApiErrorBody`, the frontend client falls back to `INTERNAL`.

### Error-to-UI Mapping (`src/services/api/errors.ts`)

| Condition / HTTP Status | Error Code / Field | Frontend UI State | Behavior |
| --- | --- | --- | --- |
| In-flight request | — | `"loading"` | Renders loading state |
| `200 OK` | Valid payload | `"success"` | Renders results |
| `200 OK` | `TrendResult.direction === "no_significant_trend"` | `"non_significant"` | **Valid scientific result, NOT an error.** Rendered as success with explicit caveat |
| `404 Not Found` | `NO_DATA` | `"no_data"` | Empty-observation guidance |
| `409 Conflict` | `DATASET_NOT_VERIFIED` | `"dataset_not_verified"` | Explains candidate/unverified status |
| `422 Unprocessable Entity` | `INSUFFICIENT_OBSERVATIONS` | `"insufficient_observations"` | Explains minimum sample-size requirement |
| `400`, `500`, `503` | `VALIDATION_ERROR`, `INTERNAL`, `UPSTREAM_UNAVAILABLE` | `"error"` | Error banner with retry when `retryable: true` |
| Client failure | `TIMEOUT`, `NETWORK`, `SCHEMA_MISMATCH` | `"error"` | Error banner (`GET` retries twice: 300 ms, 900 ms; `POST` never retries) |

### Rule: Non-Significant Is Not an Error

When the Hamed & Rao (1998) Modified Mann–Kendall test yields `p_value >= 0.05`, the backend **must return `HTTP 200 OK`** with `direction: "no_significant_trend"`, `significant: false`, and the computed `sens_slope`, `p_value`, and `ci`. The frontend renders this as a valid scientific finding (`"No statistically significant monotonic trend detected. This does not prove that no change occurred."`) rather than an error state.

---

## 2. Endpoints (`/api/v1`)

All examples below are **illustrative** (`is_illustrative: true`).

---

### 2.1 `GET /api/v1/datasets`

Returns the canonical dataset catalog governing sidebar status and provenance badges across all screens.

- **Request**: None.
- **Response Schema**: `DatasetsResponseSchema` (`Dataset[]`).
- **Error Codes**: `500 INTERNAL`, `503 UPSTREAM_UNAVAILABLE`.
- **Example Response (illustrative)**:

```json
[
  {
    "id": "gpm-imerg",
    "name": "NASA GPM IMERG",
    "version": "[version to verify]",
    "agency": "NASA GES DISC / Earthdata",
    "status": "verified",
    "variables": ["precipitation"],
    "temporal_coverage": { "start": 1998, "end": 2025 },
    "spatial_coverage": "Full study area (10°N–18°N, 18°W–25°E)",
    "time_resolutions": ["seasonal", "monthly"],
    "role": "core",
    "notes": "Primary JJAS seasonal precipitation record spanning 1998–2025."
  }
]
```

---

### 2.2 `GET /api/v1/investigations/featured`

Returns the featured Sahel JJAS precipitation investigation shown on Overview (`/`).

- **Request**: None.
- **Response Schema**: `InvestigationSchema` (`Investigation`).
- **Error Codes**: `404 NOT_FOUND`, `500 INTERNAL`, `503 UPSTREAM_UNAVAILABLE`.
- **Example Response (illustrative)**:

```json
{
  "id": "inv-sahel-jjas-1998-2025",
  "name": "Sahel JJAS Wet-Season Precipitation & Atmospheric Co-Variability",
  "region_id": "sahel",
  "variable": "precipitation",
  "period": { "start_year": 1998, "end_year": 2025 },
  "season": { "start_month": 6, "end_month": 9 },
  "is_featured": true,
  "is_illustrative": true
}
```

---

### 2.3 `POST /api/v1/analyses/trend`

Computes Modified Mann–Kendall + Theil–Sen slope analysis for a region and interval within `1998–2025`.

- **Request Schema** (`TrendAnalysisRequestSchema`):

```json
{
  "investigation_id": "inv-sahel-jjas-1998-2025",
  "variable": "precipitation",
  "region_id": "sahel",
  "start_year": 1998,
  "end_year": 2025
}
```

- **Response Schema**: `TrendAnalysisResponseSchema` (`{ analysis_id: string, trend: TrendResult }`).
  - `extremes` is `ExtremeIndex[]` **only** when daily precipitation data is verified; otherwise `null`.
- **Error Codes**: `400 VALIDATION_ERROR`, `404 NO_DATA`, `409 DATASET_NOT_VERIFIED`, `422 INSUFFICIENT_OBSERVATIONS`, `500 INTERNAL`, `503 UPSTREAM_UNAVAILABLE`.
- **Example Response (illustrative)**:

```json
{
  "analysis_id": "ana-sahel-1998-2025",
  "trend": {
    "id": "trend-sahel-1998-2025",
    "analysis_id": "ana-sahel-1998-2025",
    "prepared_data_id": "prep-sahel-1998-2025",
    "region_id": "sahel",
    "variable": "precipitation",
    "unit": "mm/season",
    "direction": "increasing",
    "sens_slope": 2.35,
    "slope_unit": "mm/season/yr",
    "mk_statistic": 2.64,
    "p_value": 0.0083,
    "significant": true,
    "ci": { "lower": 1.5, "upper": 3.2 },
    "sample_count": 28,
    "method": "modified_mann_kendall",
    "autocorrelation_treatment": "Hamed & Rao (1998) variance correction",
    "series": [{ "date": "1998-09-30", "value": 462.4 }],
    "trend_line": [{ "date": "1998-09-30", "value": 452.0 }],
    "band": [{ "date": "1998-09-30", "lower": 434.5, "upper": 469.5 }],
    "breakpoint_2014": { "p_value": 0.034, "significant": true },
    "extremes": null,
    "provenance": {
      "dataset_id": "gpm-imerg",
      "dataset_name": "NASA GPM IMERG",
      "version": "[version to verify]",
      "agency": "NASA GES DISC / Earthdata",
      "variable": "precipitation",
      "unit": "mm/season",
      "region_id": "sahel",
      "period": { "start_year": 1998, "end_year": 2025 },
      "time_resolution": "seasonal",
      "method": "Modified Mann–Kendall + Theil–Sen slope",
      "quality_control": "Seasonal completeness >= 96% across JJAS months",
      "limitations": ["Provisional subregion split (not validated)."],
      "status": "verified",
      "is_illustrative": true
    }
  }
}
```

---

### 2.4 `POST /api/v1/analyses/evidence`

Evaluates co-varying atmospheric observations for one candidate mechanism (`"moisture" | "convection" | "dust"`).

- **Request Schema** (`EvidenceAnalysisRequestSchema`):

```json
{
  "analysis_id": "ana-sahel-1998-2025",
  "mechanism_id": "moisture"
}
```

- **Response Schema**: `EvidenceResultSchema` (`EvidenceResult`).
- **Error Codes**: `400 VALIDATION_ERROR`, `404 NO_DATA`, `409 DATASET_NOT_VERIFIED`, `422 INSUFFICIENT_OBSERVATIONS`, `500 INTERNAL`, `503 UPSTREAM_UNAVAILABLE`.
- **Example Response (illustrative)**:

```json
{
  "id": "ev-ana-sahel-1998-2025-moisture",
  "analysis_id": "ana-sahel-1998-2025",
  "mechanism_id": "moisture",
  "kind": "time_series",
  "variable": "850 hPa Moisture Transport",
  "unit": "g/kg·m/s",
  "dataset_id": "merra-2",
  "comparison": {
    "rainfall_metric": "JJAS seasonal precipitation (mm/season)",
    "relationship": 0.68,
    "statistic_p": 0.0012,
    "overlap": { "start": 1998, "end": 2025 }
  },
  "evidence_status": "supporting",
  "series": [{ "date": "1998-09-30", "value": 1.24 }],
  "profile": null,
  "overpass": null,
  "limitations": ["Seasonal averaging smooths sub-weekly synoptic surges."],
  "provenance": {
    "dataset_id": "merra-2",
    "dataset_name": "NASA MERRA-2",
    "version": "[version to verify]",
    "agency": "NASA GES DISC / Earthdata",
    "variable": "moisture_flux_850hpa",
    "unit": "g/kg·m/s",
    "region_id": "sahel",
    "period": { "start_year": 1998, "end_year": 2025 },
    "time_resolution": "seasonal",
    "method": "Spearman rank co-variability against JJAS precipitation",
    "quality_control": "Seasonal reanalysis anomaly screening",
    "limitations": ["Seasonal aggregation smooths synoptic pulses."],
    "status": "verified",
    "is_illustrative": true
  }
}
```

---

### 2.5 `GET /api/v1/analyses/{analysis_id}/earthcare`

Returns the present-day (2024–2025) ESA/JAXA EarthCARE vertical profile (`kind: "vertical_profile"`, `mechanism_id: null`).

- **Request**: Path parameter `analysis_id`.
- **Response Schema**: `EvidenceResultSchema` (`EvidenceResult`).
- **Error Codes**: `404 NO_DATA`, `409 DATASET_NOT_VERIFIED`, `500 INTERNAL`, `503 UPSTREAM_UNAVAILABLE`.
- **Example Response (illustrative)**:

```json
{
  "id": "ev-ana-sahel-1998-2025-earthcare",
  "analysis_id": "ana-sahel-1998-2025",
  "mechanism_id": null,
  "kind": "vertical_profile",
  "variable": "355 nm Aerosol/Cloud Extinction Coefficient",
  "unit": "km⁻¹",
  "dataset_id": "earthcare-atlid",
  "comparison": {
    "rainfall_metric": "JJAS seasonal precipitation (mm/season)",
    "relationship": null,
    "statistic_p": null,
    "overlap": { "start": 2024, "end": 2025 }
  },
  "evidence_status": "unclear",
  "series": null,
  "profile": [
    { "altitude_km": 1.0, "value": 0.088 },
    { "altitude_km": 3.0, "value": 0.168 }
  ],
  "overpass": { "date": "2025-08-14", "lat": 14.65, "lon": 2.12 },
  "limitations": ["Present-day observation snapshot (2024–2025) only."],
  "provenance": {
    "dataset_id": "earthcare-atlid",
    "dataset_name": "ESA/JAXA EarthCARE",
    "version": "[version to verify]",
    "agency": "ESA / JAXA",
    "variable": "extinction_coefficient_355nm",
    "unit": "km⁻¹",
    "region_id": "sahel",
    "period": { "start_year": 2024, "end_year": 2025 },
    "time_resolution": "daily",
    "method": "Along-track vertical extinction curtain retrieval",
    "quality_control": "Acquired present-day overpass screening",
    "limitations": ["Present-day 2024–2025 case study only."],
    "status": "acquired",
    "is_illustrative": true
  }
}
```

---

### 2.6 `POST /api/v1/analyses/regional`

Compares provisional Sahel subregions side by side. Per-region partial failure is supported so valid subregions still render alongside region-level errors.

- **Request Schema** (`RegionalAnalysisRequestSchema`):

```json
{
  "analysis_id": "ana-sahel-1998-2025",
  "region_ids": ["western", "central", "eastern"]
}
```

- **Response Schema**: `RegionalAnalysisResponseSchema` (`{ results: Array<TrendResult | { region_id, error: ApiErrorBody["error"] }> }`).
- **Error Codes**: `400 VALIDATION_ERROR`, `404 NO_DATA`, `409 DATASET_NOT_VERIFIED`, `422 INSUFFICIENT_OBSERVATIONS`, `500 INTERNAL`, `503 UPSTREAM_UNAVAILABLE`.
- **Example Response with partial failure (illustrative)**:

```json
{
  "results": [
    {
      "region_id": "western",
      "error": {
        "code": "INSUFFICIENT_OBSERVATIONS",
        "message": "Illustrative simulated gap below completeness threshold.",
        "retryable": false
      }
    },
    {
      "id": "trend-central-1998-2025",
      "analysis_id": "ana-sahel-1998-2025",
      "prepared_data_id": "prep-central-1998-2025",
      "region_id": "central",
      "variable": "precipitation",
      "unit": "mm/season",
      "direction": "increasing",
      "sens_slope": 2.72,
      "slope_unit": "mm/season/yr",
      "mk_statistic": 2.64,
      "p_value": 0.0046,
      "significant": true,
      "ci": { "lower": 1.87, "upper": 3.57 },
      "sample_count": 28,
      "method": "modified_mann_kendall",
      "autocorrelation_treatment": "Hamed & Rao (1998) variance correction",
      "series": [{ "date": "1998-09-30", "value": 470.2 }],
      "trend_line": [{ "date": "1998-09-30", "value": 468.0 }],
      "band": [{ "date": "1998-09-30", "lower": 450.5, "upper": 485.5 }],
      "breakpoint_2014": { "p_value": 0.034, "significant": true },
      "extremes": null,
      "provenance": {
        "dataset_id": "gpm-imerg",
        "dataset_name": "NASA GPM IMERG",
        "version": "[version to verify]",
        "agency": "NASA GES DISC / Earthdata",
        "variable": "precipitation",
        "unit": "mm/season",
        "region_id": "central",
        "period": { "start_year": 1998, "end_year": 2025 },
        "time_resolution": "seasonal",
        "method": "Modified Mann–Kendall + Theil–Sen slope",
        "quality_control": "Seasonal completeness >= 96% across JJAS months",
        "limitations": ["Provisional subregion split (not validated)."],
        "status": "verified",
        "is_illustrative": true
      }
    }
  ]
}
```

---

### 2.7 `GET /api/v1/investigations/{id}/mechanisms`

Returns candidate physical mechanism assessments. Only `atmospheric_moisture`, `organized_convection`, and `dust_aerosol` have `in_mvp: true`.

- **Request**: Path parameter `id` (investigation ID).
- **Response Schema**: `MechanismsResponseSchema` (`MechanismAssessment[]`).
- **Error Codes**: `404 NOT_FOUND`, `500 INTERNAL`, `503 UPSTREAM_UNAVAILABLE`.
- **Example Response (illustrative)**:

```json
[
  {
    "id": "mech-moisture",
    "mechanism_key": "atmospheric_moisture",
    "name": "Low-Level Atmospheric Moisture Flux",
    "description": "Evaluates JJAS 850 hPa monsoon moisture transport co-variability.",
    "expected_observations": ["Positive seasonal 850 hPa moisture anomaly during wetter JJAS seasons."],
    "supporting_evidence_ids": ["ev-ana-sahel-1998-2025-moisture"],
    "contradictory_evidence_ids": [],
    "alternative_explanations": ["Local soil-moisture recycling may amplify anomalies."],
    "interpretation": "Illustrative moisture transport co-varies positively with JJAS rainfall.",
    "interpretation_source": "template",
    "confidence": "strong_support",
    "limitations": ["Reanalysis budget closure contains residual uncertainties."],
    "references": [{ "label": "Biasutti (2019), Nature Reviews Earth & Environment", "url": null }],
    "in_mvp": true
  }
]
```

---

### 2.8 `GET /api/v1/analyses/{analysis_id}/report`

Returns the six-section Evidence Report (`InvestigationReport`) for the applied analysis parameters. Must never include scenario or solution fields.

- **Request**: Path parameter `analysis_id`.
- **Response Schema**: `InvestigationReportSchema` (`InvestigationReport`).
- **Error Codes**: `404 NO_DATA`, `409 DATASET_NOT_VERIFIED`, `500 INTERNAL`, `503 UPSTREAM_UNAVAILABLE`.
- **Example Response (illustrative)**:

```json
{
  "id": "rep-ana-sahel-1998-2025",
  "investigation_id": "inv-sahel-jjas-1998-2025",
  "generated_at": "2025-12-31T00:00:00Z",
  "analysis_id": "ana-sahel-1998-2025",
  "applied_settings": {
    "variable": "precipitation",
    "region_id": "sahel",
    "start_year": 1998,
    "end_year": 2025
  },
  "summary": "Illustrative summary of 1998–2025 Sahel JJAS precipitation and atmospheric co-variability.",
  "datasets": [],
  "trend": null,
  "regional": [],
  "evidence": [],
  "mechanisms": [],
  "limitations": ["Provisional subregion split (not validated)."],
  "references": ["Hamed, K. H., & Rao, A. R. (1998). Journal of Hydrology."],
  "is_illustrative": true
}
```

---

## 3. Switching from Mock Mode to the Real Backend

**Important**: All `VITE_*` variables are **build-time** variables embedded into the JavaScript bundle by Vite — they are **not** read at runtime from the host container environment. Changing them requires a full rebuild.

1. Set the environment variables in `.env` (or your CI/CD build environment):
   ```dotenv
   VITE_USE_MOCK=false
   VITE_API_BASE_URL=https://api.your-earthsignal-backend.example
   VITE_MAP_TILE_URL=https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/BlueMarble_ShadedRelief_Bathymetry/default/2025-08-01/GoogleMapsCompatible_Level8/{z}/{y}/{x}.jpeg
   VITE_MAP_ATTRIBUTION=NASA GIBS
   ```
2. **Rebuild** the frontend bundle:
   ```bash
   npm run build
   ```
3. Deploy the rebuilt `dist/` directory. Because `src/main.tsx` checks `import.meta.env.VITE_USE_MOCK === "true"` statically, MSW is automatically excluded from the production bundle when `VITE_USE_MOCK=false`, and the `X-Mock-Scenario` header is never sent.

Never place secrets, tokens, or private keys in `VITE_*` variables because they are visible in the browser bundle.

---

## 4. CORS Requirements

Because the frontend runs as a standalone static SPA with **no authentication and no cookies**, the real backend must send CORS headers permitting browser requests from the frontend origin:

- `Access-Control-Allow-Origin`: `<frontend-origin>` (or `*` for public read-only deployment)
- `Access-Control-Allow-Methods`: `GET, POST, OPTIONS`
- `Access-Control-Allow-Headers`: `Content-Type, Accept`
- Preflight `OPTIONS` requests must return `204 No Content`.
- The backend should ignore `X-Mock-Scenario` if present (it is only sent when `VITE_USE_MOCK=true`).

---

## 5. Where the Backend Plugs In

The frontend is strictly layered so **no UI component imports URLs, `fetch`, or mock fixtures directly**:

- `src/app/env.ts` — validates `VITE_API_BASE_URL`, `VITE_USE_MOCK`, `VITE_MOCK_SCENARIO`, and map tile env vars at startup.
- `src/services/api/endpoints.ts` — single file mapping the 8 `/api/v1` endpoints to `apiRequest` + Zod schemas.

Switching between mock mode and the real API touches only environment configuration (and, if endpoint paths ever evolve, `endpoints.ts` and `env.ts`). React views, charts, and maps do not change.

---

## 6. Future Async Jobs Note (Post-MVP)

All MVP endpoints are synchronous (`10 s` client timeout). If heavy gridded or daily-extreme computations become asynchronous jobs after MVP, introduce:

- `GET /api/v1/analyses/{id}/status` returning `{ "status": "queued" | "running" | "done" | "failed", "progress"?: number, "error"?: ApiErrorBody["error"] }`

The frontend will then need polling (via TanStack Query `refetchInterval`) on `POST` job creation. Polling is intentionally **not** built in MVP.

---

## 7. Going Live Checklist

Complete these six steps in order when transitioning EarthSignal from default mock mode to a live staging or production backend:

1. **Verify endpoint and schema parity:** Confirm the backend exposes all eight `/api/v1` endpoints documented in Section 2 with payloads matching the Zod schemas in `src/types/api.ts` (and non-2xx errors using `ApiErrorBodySchema`).
2. **Configure backend CORS:** Confirm the backend allows requests from the deployed frontend origin (`GET, POST, OPTIONS`; headers `Content-Type, Accept`; `204` on preflight `OPTIONS`).
3. **Set build-time environment variables:** In your static host's build environment settings, set:
   - `VITE_USE_MOCK=false`
   - `VITE_API_BASE_URL=https://<your-api-origin>`
   - `VITE_MAP_TILE_URL=<verified NASA GIBS or approved WMTS tile URL>`
   - `VITE_MAP_ATTRIBUTION=<tile attribution string>`
   Also add your live `https://<your-api-origin>` to the `connect-src` directive in `vercel.json` or `public/_headers`. Never place secrets or private API keys in `VITE_*` variables.
4. **REBUILD the application:** Run `npm run build` (or trigger a fresh host deployment build). Vite embeds `VITE_*` variables into the static JavaScript bundle at **build time**; changing environment variables on an already-running static host has no effect.
5. **Confirm live-mode UI:** Load the deployed URL and verify the `Mock data` badge is **absent** from the top bar and that verified API responses have `provenance.is_illustrative: false`.
6. **Run end-to-end verification against staging:** Point Playwright at the staging deployment URL and execute `npm run test:e2e` to confirm all screens, interactive flows, and WCAG 2.2 AA checks pass with real API responses.

### Content-Security-Policy (Live vs. Mock Previews)

The default host configs (`vercel.json` and `public/_headers`) ship with a **production CSP** that allows `'self'`, the configured NASA GIBS tile host (`https://gibs.earthdata.nasa.gov`), and `blob:` for WebGL/map workers, without exposing the Mock Service Worker path.

If you deploy a temporary **mock-mode preview** (`VITE_USE_MOCK=true`), add `worker-src 'self' blob:` (allowing `/mockServiceWorker.js` from `'self'`) and keep `script-src 'self'` only on that preview environment—do not leave MSW enabled in production deployments.

---

## 8. Contract Tests (Live Backend Verification)

Before switching traffic to a live staging or production API, run the standalone Zod contract checker at [`scripts/contract-check.ts`](scripts/contract-check.ts):

```bash
API_BASE_URL=https://staging-api.earthsignal.example npx tsx scripts/contract-check.ts
```

What `scripts/contract-check.ts` verifies:

1. Fetches `GET /api/v1/datasets` and validates against `DatasetsResponseSchema`.
2. Fetches `GET /api/v1/investigations/featured` and validates against `InvestigationSchema`, capturing the live `investigation_id`.
3. Posts `POST /api/v1/analyses/trend` for `1998–2025` (`precipitation`, `sahel`) and validates against `TrendAnalysisResponseSchema`, capturing the live `analysis_id`.
4. Uses the returned live IDs to fetch and validate:
   - `POST /api/v1/analyses/evidence` (`moisture`, `convection`, `dust`) against `EvidenceResultSchema`
   - `GET /api/v1/analyses/{analysis_id}/earthcare` against `EvidenceResultSchema`
   - `POST /api/v1/analyses/regional` (`["western", "central", "eastern"]`) against `RegionalAnalysisResponseSchema`
   - `GET /api/v1/investigations/{investigation_id}/mechanisms` against `MechanismsResponseSchema`
   - `GET /api/v1/analyses/{analysis_id}/report` against `InvestigationReportSchema`
5. For candidate or unverified datasets (such as `dust` or `earthcare`), valid domain error responses (`404 NO_DATA`, `409 DATASET_NOT_VERIFIED`, `422 INSUFFICIENT_OBSERVATIONS`) are validated against `ApiErrorBodySchema` rather than treated as schema breaks. Any `5xx` error, malformed error body, timeout (`> 10 s`), or Zod schema mismatch exits with code `1` and prints the exact failing paths.

