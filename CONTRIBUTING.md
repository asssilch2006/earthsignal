# Contributing to EarthSignal

Thank you for contributing to EarthSignal. This guide documents repository conventions, module placement, and the scientific honesty and accessibility guardrails enforced on every pull request.

---

## Branch & Pull Request Conventions

- Branch from `main` using descriptive kebab-case names:
  - `feat/<short-topic>` — new user-facing capability or approved refinement
  - `fix/<short-topic>` — bug fix or accessibility defect remediation
  - `docs/<short-topic>` — documentation, decision records, or checklists
  - `test/<short-topic>` — unit, integration, contract, or E2E test additions
  - `chore/<short-topic>` — build, lint, or dependency maintenance
- Keep pull requests focused on a single concern and link the relevant issue or decision record.
- Ensure `npm run typecheck`, `npm run lint`, `npm run test`, `npm run check:contrast`, and `npm run build` pass before requesting review. Run `npm run test:e2e` whenever UI layout, navigation, charts, maps, or interactive controls change.

---

## Where to Add New Code

Follow EarthSignal's strict layering boundaries so UI views stay decoupled from transport details and mock fixtures:

| What you are adding | Where it belongs | Requirements |
| :--- | :--- | :--- |
| Reusable UI primitive (button, dialog, select, tabs) | `src/components/ui/` | Built on accessible primitives, styled with Bioluminescence CSS tokens only, minimum `44×44px` touch target on tablet/mobile. |
| Scientific domain widget (status badge, provenance bar, state gate) | `src/components/domain/` | Must support non-colour redundant indicators (icon + text) and strict TypeScript props. |
| Data visualization / chart | `src/charts/` | Must accept and render `title`, `unit`, `sourceLine`, `methodLine`, and `summary`, plus an accessible HTML table fallback (`View as table`) and `44×44px` zoom/reset controls. |
| Map or spatial overlay | `src/maps/` | Must provide keyboard-accessible region controls and a text/list fallback when WebGL is unavailable, plus explicit provisional boundary caveats. |
| Backend API endpoint | `src/services/api/endpoints.ts` + `src/types/api.ts` + `src/services/mocks/fixtures/` + `src/services/mocks/handlers.ts` | Define request/response Zod schemas in `src/types/api.ts`, wrap the call with `apiRequest` in `endpoints.ts`, add a deterministic illustrative fixture (`is_illustrative: true`), register MSW handlers for all seven UI states, and update `INTEGRATION.md` and `scripts/contract-check.ts`. |

---

## Non-Negotiable Engineering & Scientific Rules

1. **Scope governance:** No new screen, workspace tab, or sidebar item may be added without an explicit team decision recorded in [`docs/decisions.md`](docs/decisions.md). Out-of-scope modules (scenarios, interventions, model projections, solution labs) must never be introduced.
2. **Zero hardcoded numbers in UI:** Never hardcode statistical metrics, counts, slopes, p-values, or time-series data in UI components. Every displayed value must come from the typed API layer or an explicit deterministic illustrative fixture carrying `provenance.is_illustrative: true`.
3. **Required chart metadata:** Every new chart component must declare and expose `title`, `unit`, `sourceLine`, `methodLine`, and `summary` (for screen readers and visual scientific transparency).
4. **Accessibility gate:** Every new interactive element must be operable via keyboard alone (visible `2px` aqua focus ring with `2px` offset), pass the Playwright keyboard walkthrough (`e2e/keyboard-walkthrough.spec.ts`), pass `@axe-core/playwright` WCAG 2.2 AA checks (`e2e/accessibility.spec.ts`), and meet `>= 44×44px` touch-target sizing on tablet and mobile (`e2e/responsive-touch.spec.ts`).

---

## Commit Message Convention

Use Conventional Commits:

```text
<type>(<scope>): <imperative summary>
```

Examples:
- `feat(regional): add sticky subregion column to comparison table`
- `fix(a11y): move tooltip trigger inside dt element in StatisticCard`
- `docs(integration): add live backend contract check instructions`
- `test(e2e): verify 320px reflow and reduced-motion pause behavior`

Common types: `feat`, `fix`, `docs`, `test`, `refactor`, `chore`.

---

## Pull Request Review Checklist

Reviewers and authors must confirm every item below before merging:

- [ ] **Accessibility:** Keyboard walkthrough works end-to-end, focus is visibly ringed, touch targets are `>= 44×44px` on tablet/mobile, `prefers-reduced-motion` is respected, and axe-core reports zero serious/critical WCAG 2.2 AA violations.
- [ ] **Provenance:** Every data view displays dataset name, version, agency, variable, unit, method, and dataset status (`verified`, `candidate`, or `acquired`), with unverified datasets clearly gated.
- [ ] **Illustrative attribution:** All synthetic mock data carries `is_illustrative: true` and renders inline `(illustrative)` / `ILLUSTRATIVE` markers alongside numeric values.
- [ ] **No causal language:** UI copy and documentation avoid causal claims (`causes`, `caused by`, `driven by`, `proves`, `due to`, `leads to`, `forcing`) and describe statistical association and physical plausibility instead.
- [ ] **Analysis period `1998–2025`:** All analysis intervals, labels, defaults, and tests use `1998–2025` (never `2001`).
- [ ] **Automated checks green:** `npm run typecheck`, `npm run lint`, `npm run test`, `npm run check:contrast`, and `npm run build` all pass.
