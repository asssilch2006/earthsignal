# EarthSignal Design System & Tokens — Bioluminescence

**Event:** NASA Space Apps Challenge 2026  
**Scope:** Overview (`/`), Investigation Workspace (`/workspace/trend`, `/workspace/atmosphere`, `/workspace/regional`), Evidence Report (`/report`) · Analysis window `1998–2025` only  
**Theme:** Dark theme only · Flat surfaces (zero gradients, glow, blur, or glassmorphism) · WCAG 2.2 AA  
**Source of Truth:** `src/styles/theme.css` (Tailwind CSS v4 `@theme`; no `tailwind.config.ts`)

---

## 1. Candidate Palette Evaluation

| Palette | Base / Surface | Accents & Notes | Verified Contrast | Verified Chart Trio CVD (`ΔE`) |
| --- | --- | --- | --- | --- |
| **Aurora** | Base `#0E0B1F`, Surface `#1A1533` | 7 accents | Lowest accent contrast on surface: `5.7:1` | Cyan / amber / violet worst separation: `ΔE 28` |
| **Bioluminescence** *(Recommended)* | Base `#04161A`, Surface `#0B2228` | Mint `#2DFFD0`, Aqua `#00B8FF`, Lilac `#B388FF`, Gold `#FFD166`, Coral `#FF7A59`, Pearl `#F2F5F7` | Lowest accent contrast on base: `6.9:1` | Aqua / gold / pearl worst separation: `ΔE 44` *(Aqua vs lilac collapses to `ΔE 3.7` under deuteranopia, so lilac is excluded from chart series)* |
| **Solar Flare** | Base `#070714`, Surface `#15142B` | Violet `#8B5CF6` + warm accents | Violet `#8B5CF6` fails `4.5:1` on surface (`4.25:1`) | Warm accents collide with warning semantics |

### Recommendation
We recommend **Bioluminescence** because it achieves the highest accessibility headroom across all candidate palettes, with a `6.9:1` minimum accent contrast on base and a `ΔE 44` worst-case color-blind separation for the aqua / gold / pearl chart trio. Its deep oceanic teal canvas (`#04161A` / `#0B2228`) delivers a vibrant, energetic, yet empirically serious Earth-observation identity while avoiding generic corporate navy and the semantic warning collisions seen in Solar Flare. By explicitly excluding lilac (`#B388FF`) and mint (`#2DFFD0`) from chart series and pairing every state with a distinct icon and line pattern, Bioluminescence eliminates deuteranopia ambiguity without sacrificing visual richness.

---

## 2. Semantic Color Tokens & Verified WCAG Contrast Ratios

Every hex code used anywhere in `src/` must come exclusively from the tokens below.

| CSS Token | Tailwind v4 `@theme` Token | Hex | Usage Rule | Contrast vs `--bg` (`#04161A`) | Contrast vs `--surface` (`#0B2228`) | Threshold |
| --- | --- | --- | --- | --- | --- | --- |
| `--bg` | `--color-bg` | `#04161A` | Primary application canvas background | — | — | Base |
| `--surface` | `--color-surface` | `#0B2228` | Elevated cards, panels, dialogs, table headers | — | — | Surface |
| `--text` | `--color-text` | `#F2F5F7` | Primary text, headings, neutral trend direction values, chart series 3 (pearl) | `16.84:1` | `14.51:1` | `>= 4.5:1` |
| `--text-secondary` | `--color-text-secondary` | `#B5C8CE` | Secondary descriptions, table subtext, card summaries | `10.7:1` (`10.72:1`) | `9.24:1` | `>= 4.5:1` |
| `--text-muted` | `--color-text-muted` | `#8FA8AF` | Axis ticks, provenance labels, quiet captions | `7.4:1` (`7.39:1`) | `6.37:1` | `>= 4.5:1` |
| `--brand` / `--focus` / `--atmosphere` | `--color-brand`, `--color-focus`, `--color-atmosphere` | `#00B8FF` | Primary CTA fill, active tab underline, 2px focus ring (`2px` offset), atmospheric accent, chart series 1 (aqua) | `8.59:1` | `7.40:1` | `>= 4.5:1` |
| `--on-brand` | `--color-on-brand` | `#0A0A0A` | Text and icons on `--brand` (`#00B8FF`) primary buttons | — | `8.8:1` on `#00B8FF` | `>= 4.5:1` |
| `--supporting` | `--color-supporting` | `#2DFFD0` | Supporting evidence pill/text (always paired with `Check` icon); never used in chart series | `13.99:1` | `12.06:1` | `>= 4.5:1` |
| `--warning` / `--contradictory` | `--color-warning`, `--color-contradictory` | `#FFD166` | Contradictory evidence & scope caveats (always paired with `AlertTriangle` icon), chart series 2 (gold) | `12.90:1` | `11.12:1` | `>= 4.5:1` |
| `--error` / `--high-risk` | `--color-error`, `--color-high-risk` | `#FF7A59` | Error alerts & high-risk states (always paired with icon + `"Error:"` text); never used for trend direction | `7.11:1` | `6.13:1` | `>= 4.5:1` |
| `--lilac` | `--color-lilac` | `#B388FF` | Non-chart Bioluminescence palette accent only; **strictly excluded from all chart series** (`ΔE 3.7` vs aqua under deuteranopia) | `6.9:1` (`6.95:1`) | `5.99:1` | `>= 4.5:1` |
| `--control-border` | `--color-control-border` | `#5C8A94` | Interactive control borders (inputs, selects, outline buttons, focusable cards) | `4.9:1` (`4.92:1`) | `4.24:1` | `>= 3.0:1` |
| `--decorative-border` | `--color-decorative-border` | `#3E6B75` | Decorative structural dividers, gridlines, static skeleton fill (never for interactive control boundaries) | `3.10:1` | `2.67:1` | Decorative only |

---

## 3. Semantic Rules & Data Visualization Encoding

- **Trend Direction:** Always uses neutral pearl (`#F2F5F7`) paired with `ArrowUp`, `ArrowDown`, or `Minus` icons — never gold, coral, or red.
- **Supporting Evidence:** Mint (`#2DFFD0`) paired with `Check` icon (`lucide-react`).
- **Contradictory Evidence:** Gold (`#FFD166`) paired with `AlertTriangle` icon (`lucide-react`).
- **Errors:** Coral (`#FF7A59`) paired with `AlertTriangle` icon and explicit `"Error:"` text prefix.
- **Primary Buttons:** Aqua (`#00B8FF`) fill with `#0A0A0A` text (`8.8:1`).
- **Chart Series Trio (Strict):**
  1. Series 1 (`--chart-series-1`): **Aqua `#00B8FF`** · `solid` line · `circle` marker
  2. Series 2 (`--chart-series-2`): **Gold `#FFD166`** · `dashed` line · `rect` (square) marker
  3. Series 3 (`--chart-series-3`): **Pearl `#F2F5F7`** · `dotted` line · `triangle` marker
  - **Prohibited in chart series:** Lilac (`#B388FF`) and Mint (`#2DFFD0`).

---

## 4. Typography, Spacing & Radius

### Typography (Self-Hosted via `@fontsource`)
- **UI, body, and numeric values:** `Inter` (`@fontsource-variable/inter`) with `font-variant-numeric: tabular-nums` on every numeric value.
- **Display headings only (`h1–h4`):** `Space Grotesk` (`@fontsource/space-grotesk`).
- **Minimum font size:** `12px` — nothing below `12px` anywhere in the UI or chart labels.

| Role | Size | Line Height | Font Family |
| --- | --- | --- | --- |
| Page Title (`h1`) | `32px` (`2rem`) | `1.2` | Space Grotesk |
| Section Heading (`h2`) | `24px` (`1.5rem`) | `1.25` | Space Grotesk |
| Card Title (`h3`) | `18px` (`1.125rem`) | `1.3` | Space Grotesk |
| Body | `16px` (`1rem`) | `1.5` | Inter |
| Secondary Text | `14px` (`0.875rem`) | `1.5` | Inter |
| Labels & Captions | `12px` (`0.75rem`) | `1.4` | Inter |

### Spacing (4px Base)
`4px` (`--space-1`), `8px` (`--space-2`), `12px` (`--space-3`), `16px` (`--space-4`), `24px` (`--space-6`), `32px` (`--space-8`), `48px` (`--space-12`).

### Border Radius
- **Controls (buttons, inputs, selects):** `8px` (`--radius-control`)
- **Cards & panels:** `12px` (`--radius-card`)
- **Pills only (status & evidence pills):** `9999px` (`--radius-pill`)

---

## 5. Iconography (`lucide-react`)

Sizes: `16px` (`h-4 w-4`), `20px` (`h-5 w-5`), `24px` (`h-6 w-6`) · Stroke width: `1.75`.

| Concept | Icon Component | Color Token |
| --- | --- | --- |
| Supporting evidence | `Check` | `--supporting` (`#2DFFD0`) |
| Contradictory evidence | `AlertTriangle` | `--contradictory` (`#FFD166`) |
| Limitation / caveat | `Info` | `--text-secondary` (`#B5C8CE`) |
| Not verified / candidate | `Circle` (hollow) | `--text-muted` (`#8FA8AF`) |
| Auto-generated | `Settings` (gear) | `--text-secondary` (`#B5C8CE`) |
| Illustrative mock data | `Diamond` | `--warning` (`#FFD166`) |
| Increasing / decreasing trend | `ArrowUp` / `ArrowDown` | `--text` (`#F2F5F7`, neutral pearl) |
| No significant trend | `Minus` | `--text` (`#F2F5F7`, neutral pearl) |

---

## 6. Approved Motion System (CSS Only — No Framer Motion)

Only these **seven** CSS transitions are permitted; all are disabled under `@media (prefers-reduced-motion: reduce)`:

1. **Tab underline slide:** `.es-tab-underline` (`150ms ease`)
2. **Apply-button spinner:** `.es-apply-spinner` (`700ms linear infinite`)
3. **Result fade-in:** `.es-result-fade` (`200ms ease-out`)
4. **Expander height:** `.es-expander-grid` (`150ms ease` grid-row expansion)
5. **Stale dim:** `.es-stale-dim` (`opacity: 0.7`, `150ms ease`)
6. **Download confirmation icon:** `.es-download-confirm` (`2s` icon state confirmation)
7. **Static skeleton:** `.es-skeleton` (static flat fill, zero shimmer/pulse)

---

## 7. Automated Verification

Run `npm run check:contrast` (`tsx scripts/check-contrast.ts`) to dynamically read `src/styles/theme.css` and verify:
- Every declared text contrast pair (`>= 4.5:1`) and control boundary / non-text pair (`>= 3.0:1`).
- Focus ring contrast (`#00B8FF` on `#04161A` and `#0B2228`).
- Chart trio purity (aqua `#00B8FF`, gold `#FFD166`, pearl `#F2F5F7` — zero lilac or mint) and dichromacy separation (`ΔE >= 20`).
- Zero hex codes outside `src/styles/theme.css`, zero gradients/glow/blur/glassmorphism, and zero forbidden causal/deprecated copy across `src/`.
