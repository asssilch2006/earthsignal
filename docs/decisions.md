# EarthSignal — Architecture & Product Decisions

This register records the architectural, design, and scientific decisions governing the EarthSignal MVP (`1998–2025`). No new screen, workspace tab, or primary sidebar item may be added without a team decision recorded here.

| # | Decision | Status | Owner / Notes |
| :--- | :--- | :--- | :--- |
| 1 | **Palette: Bioluminescence** | **Decided** | Decided by team. Dark-only palette (`#04161A` abyss, `#0B2228` surface, `#F2F5F7` pearl, `#00B8FF` aqua, `#2DFFD0` mint, `#FFD166` gold, `#FF7A59` coral) with colour-blind-safe chart trio (aqua / gold / pearl). |
| 2 | **Frontend Stack** | **Decided** | Decided by team: React 19 / Vite 6 / TS 5.7 strict / Tailwind v4 / shadcn / TanStack Query v5 / Zustand / Zod / React Router v7 library mode / MapLibre + react-map-gl + deck.gl / ECharts / MSW v2. |
| 3 | **Routing: Path-based, hash deprecated** | **Decided** | Decided by team. Uses History API paths (`/`, `/workspace/trend`, `/workspace/atmosphere`, `/workspace/regional`, `/report`) with static-host SPA rewrites; hash routes (`#trend`, `#atmosphere`, `#regional`) are prohibited. |
| 4 | **Subregion boundaries** | **Open** | **Owner: scientific lead.** Western, Central, and Eastern Sahel currently use provisional equal-longitude thirds of the `10°N–20°N, 18°W–20°E` study box until validated polygons are approved. |
| 5 | **Confidence scale** | **Open** | Brief uses `Strong / Moderate / Limited / Inconclusive`; Document C uses `Low / Medium / High`. UI renders API-supplied labels as `Inconclusive` until the unified rubric is ratified. |
| 6 | **Dataset version (`V07` vs `V07B`)** | **Open** | GPM IMERG Final release identifier (`V07` vs `V07B`) remains marked `"V07 (to verify)"` until confirmed against the live backend archive ingest. |
| 7 | **Analysis endpoints synchronous or async** | **Open** | **Owner: backend developer.** MVP assumes synchronous responses (`10 s` client timeout). If heavy daily/gridded jobs move to async polling post-MVP, add `GET /api/v1/analyses/{id}/status` as noted in `INTEGRATION.md`. |
| 8 | **JSON and PNG export** | **Deferred to post-MVP** | MVP ships PDF (browser print stylesheet), processed CSV download, and Copy Summary. Raw JSON and PNG chart snapshot exports are deferred to post-MVP. |
| 9 | **Tailwind v4 CSS-first config replaces `tailwind.config.ts`** | **Decided** | All Bioluminescence design tokens and typography rules live in CSS (`src/styles/theme.css` imported via `@import "tailwindcss";`), eliminating legacy `tailwind.config.ts`. |
| 10 | **Route tabs use `<nav>` and `aria-current`, not ARIA `tablist`** | **Decided** | Workspace primary section tabs (`Trend Explorer`, `Atmospheric Investigator`, `Regional Comparison`) navigate distinct URL routes, so they render as `<nav aria-label="Workspace sections">` with `<a aria-current="page">`. In-page mechanism tabs (`Moisture`, `Convection`, `Dust`) use ARIA `tablist` / `tab`. |
