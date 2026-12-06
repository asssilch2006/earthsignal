# EarthSignal Design System

## 1. Visual Language & 60 / 30 / 10 Proportion
EarthSignal uses a dark-only high-contrast editorial-scientific visual system calibrated for Earth-observation analysis:

- **60% Navy Canvas**: `#131D38` primary viewport background, `#1B284B` raised card surface, `#243560` interactive subcard surface.
- **30% Cream Paper & Ink**: `#F4F1EA` primary text on navy and crisp light reading surface for primary evidence/report sheets, `#E8E3D7` subtle cream hover/divider surface.
- **10% Yellow Precision Accent**: `#FFC20D` (`#E0A800` hover) reserved strictly for:
  1. The single primary call to action per screen.
  2. The active route/step/mechanism indicator.
  3. The primary data series (`Series 1`) and the study area bounding perimeter on the globe/map.

Yellow text is never placed on cream backgrounds (`#F4F1EA`); yellow text appears exclusively on navy backgrounds (`10.29:1` contrast).

## 2. Three Elevation Levels
1. **Level 1 — Hero (`.surface-hero`)**: Deep navy radial/linear gradient (`#131D38` to `#1B284B`), 1px cream border at `16%` opacity, `24px` radius, `32px` padding, deep atmospheric drop shadow.
2. **Level 2 — Primary Result Sheet (`.surface-card-cream`)**: Solid `#F4F1EA` cream surface with `#131D38` navy ink and `#3A4668` secondary ink, `16px` radius, `24px` padding. Used for primary control bars, primary evidence summaries, and the Evidence Report sheet.
3. **Level 3 — Supporting / Context Panels (`.surface-card` / `.surface-subcard`)**: `#1B284B` / `#243560` navy surfaces with `#F4F1EA` cream ink and `#8D97B3` muted ink, `12px` radius, `20px` padding, 1px hairline border (`rgba(244, 241, 234, 0.14)`).

## 3. Typography & Numeric Precision
- **Display / Headings**: `Space Grotesk` (`@fontsource/space-grotesk`) — `48px` hero (`-0.025em`), `32px` page H1, `22px` section headings.
- **Body & UI**: `Inter Variable` (`@fontsource-variable/inter`) — `16px` body (`1.6` line height), `14px` UI controls, `12px` provenance metadata.
- **Numbers**: `font-variant-numeric: tabular-nums` on every metric tile, chart axis, scrubber readout, and data table cell.

## 4. Chart & Map Accessibility
- **Triple Encodings on Multi-Series Charts**:
  - Series 1: `#FFC20D` solid stroke + solid circle marker (`symbol: 'circle'`)
  - Series 2: `#F4F1EA` dashed stroke + hollow square marker (`symbol: 'rect'`)
  - Series 3: `#8D97B3` dotted stroke + triangle marker (`symbol: 'triangle'`)
- All three colors pass pairwise `ΔE >= 20` under Brettel/Viénot deuteranopia and protanopia simulation.
- Every chart includes a plain-language 1-sentence summary, visible units, source/method footer, and `"View as table"` toggle.

## 5. Original Vector Art
All orbital illustrations, atmospheric cross-sections, subregion schematics, and fallback graticule globes are bespoke inline SVGs in `src/components/icons/MissionIllustrations.tsx`, using only `#131D38`, `#1B284B`, `#F4F1EA`, `#8D97B3`, and `#FFC20D`.
