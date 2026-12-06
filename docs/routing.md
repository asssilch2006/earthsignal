# EarthSignal Routing & Shared State Architecture

## 1. Router Choice

EarthSignal uses React Router v7 in library mode (`createBrowserRouter` from `"react-router"`) because it offers a lower surface area for a 48-hour build, mature route-level code splitting via lazy route modules, and a well-known API across React teams. Path-based routing with History API navigation replaces deprecated hash routing (`#trend`) so deep links, browser history, and print/export workflows behave predictably across all three screens. TanStack Router offers first-class typed search parameters that would also fit this application, but it adds unnecessary learning cost for this team during a 48-hour hackathon build.

---

## 2. Navigation Flow (ASCII)

```text
+------------------------------------------------------------------------------+
|  Sidebar (persistent in RootShell, exactly 3 primary links)                  |
|   [1] Overview                  --->  /                                      |
|   [2] Investigation Workspace   --->  /workspace/trend (?query preserved)    |
|   [3] Evidence Report           --->  /report          (?query preserved)    |
|   + Read-only Dataset Status list (populated from API)                       |
+------------------------------------------------------------------------------+

                             +--------------------+
                             |  * (any unknown)   |
                             |  fallback redirect |
                             +---------+----------+
                                       | replace
                                       v
                         +---------------------------+
                         |  Screen 1: Overview (/)   |
                         +-------------+-------------+
                                       |
                          "Start Investigation"
                                       |
                                       v
+------------------------------------------------------------------------------+
|  Screen 2: Investigation Workspace (/workspace -> /workspace/trend?...)      |
|  WorkspaceLayout: Header (name + Featured/Custom badge + run time)           |
|                   + <nav aria-label="Workspace sections"> (3 <a> links)      |
|                   + Global control bar                                       |
|                                                                              |
|   +------------------+    +------------------------+    +-----------------+  |
|   | Tab A: Trend     |<-->| Tab B: Atmosphere      |<-->| Tab C: Regional |  |
|   | /workspace/trend |    | /workspace/atmosphere  |    | /workspace/     |  |
|   |                  |    | (?mech=moisture|       |    | regional        |  |
|   |                  |    |  convection|dust)      |    |                 |  |
|   +--------+---------+    +-----------+------------+    +--------+--------+  |
|            |                          |                          |           |
|            +--------------------------+--------------------------+           |
|                     "Generate Evidence Report" (?query)                      |
|                                       |                                      |
|                                       v                                      |
|   +-----------------------------------------------------------------------+  |
|   |  Screen 3: Evidence Report (/report)                                  |  |
|   |  Reads APPLIED URL state only (shows StaleBanner if draft differs)    |  |
|   |                                                                       |  |
|   |  Section links (preserve ?query):                                     |  |
|   |   - Trend Results         ---> /workspace/trend?variable=...          |  |
|   |   - Atmospheric Evidence  ---> /workspace/atmosphere?variable=...     |  |
|   |   - Regional Comparison   ---> /workspace/regional?variable=...       |  |
|   +-----------------------------------------------------------------------+  |
+------------------------------------------------------------------------------+
```

---

## 3. Route Table

| Path | Screen | Query Params | What It Reads |
| --- | --- | --- | --- |
| `/` | Screen 1 — Overview | Optional (preserved when entering workspace) | Featured Sahel 1998–2025 summary (`useSummary`), dataset status list (`useDatasets`) |
| `/workspace` | Redirect | Preserves full `location.search` | Redirects immediately via `<Navigate replace>` to `/workspace/trend${location.search}` |
| `/workspace/trend` | Screen 2, Tab A — Trend Explorer | `variable`, `region`, `start`, `end` | Applied URL params for API queries (`useTrend`, `useMapGeoJson`), Zustand `draftStore` for form controls and staleness |
| `/workspace/atmosphere` | Screen 2, Tab B — Atmospheric Investigator | `variable`, `region`, `start`, `end`, `mech` (`moisture` \| `convection` \| `dust`) | Applied URL params + `mech` for `useAtmosphere`; `draftStore` for staleness |
| `/workspace/regional` | Screen 2, Tab C — Regional Comparison | `variable`, `region`, `start`, `end` | Applied URL params for `useRegional`; `draftStore` for staleness |
| `/report` | Screen 3 — Evidence Report | `variable`, `region`, `start`, `end` (optional `mech`) | Applied URL params ONLY (`useReport`, `useTrend`, `useAtmosphere`, `useRegional`); checks `draftStore` solely to display a `StaleBanner` linking back to `/workspace/trend` |
| `*` | Fallback (not a screen) | None | Redirects to `/` via `<Navigate to="/" replace />` |

Defaults when query parameters are omitted:
- `variable=precipitation`
- `region=sahel`
- `start=1998`
- `end=2025`
- `mech=moisture` (Tab B)

---

## 4. Stale-State Rules

1. **Single source of truth for applied analysis**: The URL query string (`variable`, `region`, `start`, `end`) is the sole source of truth for applied analysis parameters. Analysis state is never persisted in `localStorage`.
2. **Draft state in Zustand**: Unapplied edits to region, variable, or period live exclusively in `src/features/investigation/draftStore.ts` (`useDraftStore`).
3. **Staleness comparison**: Results are considered stale whenever any of `draft.variable`, `draft.regionId`, `draft.startYear`, or `draft.endYear` differs from the applied URL values.
4. **No recomputation while stale**: Changing draft controls never triggers new API requests or recomputes charts/statistics until the user explicitly clicks **Apply**.
5. **Visual stale treatment**: While stale, every result region across Trend Explorer, Atmospheric Investigator, and Regional Comparison renders the shared `StaleBanner` (`"Stale: apply to update..."`) and dims its result content to 70% opacity (`.es-stale-dim`).
6. **Apply writes to URL history**: Clicking **Apply** validates the period (`1998–2025`, `end >= start`), writes `variable`, `region`, `start`, and `end` to the URL via `navigate()` (creating a browser history entry), syncs draft to applied, records the analysis-run timestamp, and clears the stale banner.
7. **Mechanism switching is non-stale**: Changing the Atmospheric Investigator mechanism (`?mech=moisture|convection|dust`) updates the URL in place (`replace: true`) and does **not** mark applied analysis results stale.
8. **Evidence Report reads applied state only**: `/report` always renders the report for the applied URL query parameters. If the user navigated to `/report` with unapplied draft edits still in `draftStore`, `/report` renders a `StaleBanner` with a direct link back to `/workspace/trend` preserving the query string.
9. **Invalid deep-link adjustment**: If incoming URL query parameters are outside supported ranges (e.g., `start < 1998`, `end > 2025`, `end < start`, unknown `region`, unsupported `variable`, or unknown `mech`), `parseAppliedSearchParams` falls back to safe defaults (`precipitation`, `sahel`, `1998–2025`, `moisture`) and `RootShell` displays the non-blocking status notice `"Selection adjusted to a supported value."`

---

## 5. Back/Forward and Refresh Behavior

### Browser Back / Forward (`POP` navigation)
- Every **Apply** action pushes a new History API entry via `navigate()`.
- When the user presses browser **Back** or **Forward**, React Router triggers a `POP` navigation, `useAppliedParams` parses the restored URL query string, and `useSyncDraftWithUrl` inside `RootShell` automatically resets `draftStore` to match the restored applied URL parameters without showing a confirmation prompt.
- **Concrete example**: A user starts on `/workspace/trend?variable=precipitation&region=sahel&start=1998&end=2025`, selects `Central Sahel` (`region=central`) and clicks **Apply**, pushing `/workspace/trend?variable=precipitation&region=central&start=1998&end=2025` onto the history stack. Pressing browser **Back** returns the URL to `region=sahel`, immediately restores the Sahel trend statistics and map, and resets the region selector draft back to `Full Sahel` without prompting.

### Page Refresh & Deep Links (SPA Rewrites)
- Because applied analysis state lives in the URL query string and static hosts rewrite all non-asset paths to `/index.html` (`public/_redirects` for Netlify/Cloudflare Pages and `vercel.json` for Vercel), reloading any route restores the exact screen and applied query parameters.
- Unapplied draft edits in memory are discarded on a full browser refresh, so the page reloads cleanly in a non-stale state matching the URL.
- **Concrete example**: A user opens `/workspace/atmosphere?variable=precipitation&region=western&start=2000&end=2022&mech=dust` directly or refreshes the browser on that URL. The host serves `/index.html`, `createBrowserRouter` lazy-loads `WorkspaceLayout` and `AtmosphereRoute`, `useSyncDraftWithUrl` initializes `draftStore` to `western` / `2000–2022`, and Tab B renders the Dust Transport evidence for Western Sahel (2000–2022) with zero stale warning.

---

## 6. Accessibility & Shell Guarantees

- **Route tabs are navigation links, not ARIA tabpanels**: Workspace section tabs in `WorkspaceLayout` use `<nav aria-label="Workspace sections">` containing three `<a>` links with `aria-current="page"` on the active route. `role="tablist"` is never used on route tabs.
- **Derived breadcrumbs**: `Breadcrumb` in `RootShell` is computed strictly from `src/app/routeConfig.ts` via `resolveBreadcrumbs(pathname, search)` (e.g., `Overview`, `Investigation Workspace > Trend Explorer`, `Evidence Report`) rather than hand-written per screen.
- **Always-visible MockBadge**: `TopBar` renders `<MockBadge />` with `"Mock data"` whenever `VITE_USE_MOCK === "true"`.
- **No hash routing**: All links and redirects use clean paths (`/`, `/workspace/trend`, `/workspace/atmosphere`, `/workspace/regional`, `/report`).
