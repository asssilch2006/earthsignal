import fs from "node:fs";
import path from "node:path";

const THEME_PATH = path.resolve(process.cwd(), "src/styles/theme.css");
const SRC_ROOT = path.resolve(process.cwd(), "src");

function parseThemeTokens(cssPath: string): {
  tokens: Map<string, string>;
  allowedHexes: Set<string>;
} {
  if (!fs.existsSync(cssPath)) {
    throw new Error(`Theme token file not found at ${cssPath}`);
  }
  const css = fs.readFileSync(cssPath, "utf8");
  const tokens = new Map<string, string>();
  const allowedHexes = new Set<string>();

  const regex = /(--[a-z0-9-]+)\s*:\s*(#[0-9a-fA-F]{6})\s*;/g;
  let match: RegExpExecArray | null = regex.exec(css);
  while (match !== null) {
    const name = match[1]!;
    const hex = match[2]!.toUpperCase();
    tokens.set(name, hex);
    allowedHexes.add(hex);
    match = regex.exec(css);
  }
  return { tokens, allowedHexes };
}

function requireToken(tokens: Map<string, string>, name: string): string {
  const val = tokens.get(name);
  if (!val) {
    throw new Error(`Required token ${name} is missing from src/styles/theme.css`);
  }
  return val;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "");
  const r = Number.parseInt(clean.slice(0, 2), 16);
  const g = Number.parseInt(clean.slice(2, 4), 16);
  const b = Number.parseInt(clean.slice(4, 6), 16);
  return [r, g, b];
}

function srgbToLinear(c: number): number {
  const n = c / 255;
  return n <= 0.04045 ? n / 12.92 : Math.pow((n + 0.055) / 1.055, 2.4);
}

function linearToSrgb(c: number): number {
  const clamped = Math.max(0, Math.min(1, c));
  const val =
    clamped <= 0.0031308 ? 12.92 * clamped : 1.055 * Math.pow(clamped, 1 / 2.4) - 0.055;
  return Math.round(val * 255);
}

function relativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map(srgbToLinear) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(fg: string, bg: string): number {
  const l1 = relativeLuminance(fg);
  const l2 = relativeLuminance(bg);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

// Machado, Oliveira & Fernandes (2009) severity=1.0 dichromacy matrices in linear sRGB
function simulateCvd(
  hex: string,
  type: "protanopia" | "deuteranopia" | "tritanopia"
): [number, number, number] {
  const [r, g, b] = hexToRgb(hex).map(srgbToLinear) as [number, number, number];

  if (type === "protanopia") {
    return [
      linearToSrgb(0.152286 * r + 1.052583 * g - 0.204868 * b),
      linearToSrgb(0.114503 * r + 0.786281 * g + 0.099216 * b),
      linearToSrgb(-0.003882 * r - 0.048116 * g + 1.051998 * b),
    ];
  }
  if (type === "deuteranopia") {
    return [
      linearToSrgb(0.367322 * r + 0.860646 * g - 0.227968 * b),
      linearToSrgb(0.280085 * r + 0.672501 * g + 0.047413 * b),
      linearToSrgb(-0.01182 * r + 0.04294 * g + 0.968881 * b),
    ];
  }
  return [
    linearToSrgb(1.255528 * r - 0.076749 * g - 0.178779 * b),
    linearToSrgb(-0.078411 * r + 0.930809 * g + 0.147602 * b),
    linearToSrgb(0.004733 * r + 0.691367 * g + 0.3039 * b),
  ];
}

function rgbToLab(rgb: [number, number, number]): [number, number, number] {
  const [r, g, b] = rgb.map(srgbToLinear) as [number, number, number];
  const x = (0.4124564 * r + 0.3575761 * g + 0.1804375 * b) / 0.95047;
  const y = (0.2126729 * r + 0.7151522 * g + 0.072175 * b) / 1.0;
  const z = (0.0193339 * r + 0.119192 * g + 0.9503041 * b) / 1.08883;

  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const fx = f(x);
  const fy = f(y);
  const fz = f(z);
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}

function deltaE76(lab1: [number, number, number], lab2: [number, number, number]): number {
  return Math.hypot(lab1[0] - lab2[0], lab1[1] - lab2[1], lab1[2] - lab2[2]);
}

function walkFiles(dir: string, out: string[] = []): string[] {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkFiles(full, out);
    } else if (/\.(ts|tsx|css)$/.test(entry.name)) {
      out.push(full);
    }
  }
  return out;
}

const FORBIDDEN_COPY_PATTERNS: Array<{ label: string; regex: RegExp }> = [
  { label: "causal term 'causes'", regex: /\bcauses\b/i },
  { label: "causal term 'caused by'", regex: /\bcaused by\b/i },
  { label: "causal term 'driven by'", regex: /\bdriven by\b/i },
  { label: "causal term 'proves'", regex: /\bproves\b/i },
  { label: "causal term 'due to'", regex: /\bdue to\b/i },
  { label: "causal term 'leads to'", regex: /\bleads to\b/i },
  { label: "causal term 'forcing'", regex: /\bforcing\b/i },
  { label: "invented phrase 'hydro-basin validation'", regex: /hydro-basin validation/i },
  { label: "developer jargon 'PRNG seed'", regex: /PRNG seed/i },
  { label: "developer jargon 'Active mechanism sub-view'", regex: /Active mechanism sub-view/i },
  { label: "deprecated label 'Sahel Study Box'", regex: /Sahel Study Box/i },
  { label: "deprecated label 'Sahel Corridor'", regex: /Sahel Corridor/i },
  { label: "invented collection ID 'M2TMNXINT'", regex: /M2TMNXINT/i },
  { label: "invented collection ID 'C6.1'", regex: /\bC6\.1\b/ },
  { label: "duplicate '(to verify)' text", regex: /V07 \(V07/i },
  { label: "forbidden causal dust title", regex: /Saharan Dust Aerosol Radiative Forcing/i },
];

const FORBIDDEN_VISUAL_PATTERNS: Array<{ label: string; regex: RegExp }> = [
  { label: "CSS linear-gradient", regex: /linear-gradient\s*\(/i },
  { label: "CSS/SVG radial-gradient", regex: /radial-gradient\s*\(|<radialGradient/i },
  { label: "backdrop-blur / glassmorphism", regex: /backdrop-blur/i },
  { label: "CSS blur filter", regex: /\bblur-\w+|\bfilter:\s*blur/i },
];

let failed = false;
const { tokens, allowedHexes } = parseThemeTokens(THEME_PATH);

const bg = requireToken(tokens, "--bg");
const surface = requireToken(tokens, "--surface");
const text = requireToken(tokens, "--text");
const textSecondary = requireToken(tokens, "--text-secondary");
const textMuted = requireToken(tokens, "--text-muted");
const brand = requireToken(tokens, "--brand");
const focus = requireToken(tokens, "--focus");
const atmosphere = requireToken(tokens, "--atmosphere");
const supporting = requireToken(tokens, "--supporting");
const warning = requireToken(tokens, "--warning");
const contradictory = requireToken(tokens, "--contradictory");
const error = requireToken(tokens, "--error");
const highRisk = requireToken(tokens, "--high-risk");
const lilac = requireToken(tokens, "--lilac");
const controlBorder = requireToken(tokens, "--control-border");
const onBrand = requireToken(tokens, "--on-brand");

const chart1 = requireToken(tokens, "--chart-series-1");
const chart2 = requireToken(tokens, "--chart-series-2");
const chart3 = requireToken(tokens, "--chart-series-3");

interface ContrastPair {
  label: string;
  fg: string;
  bg: string;
  minRatio: number;
}

const CONTRAST_PAIRS: ContrastPair[] = [
  // Text tokens on --bg (#04161A)
  { label: "--text on --bg", fg: text, bg, minRatio: 4.5 },
  { label: "--text-secondary on --bg", fg: textSecondary, bg, minRatio: 4.5 },
  { label: "--text-muted on --bg", fg: textMuted, bg, minRatio: 4.5 },
  { label: "--brand / --atmosphere on --bg", fg: brand, bg, minRatio: 4.5 },
  { label: "--supporting on --bg", fg: supporting, bg, minRatio: 4.5 },
  { label: "--warning / --contradictory on --bg", fg: warning, bg, minRatio: 4.5 },
  { label: "--error / --high-risk on --bg", fg: error, bg, minRatio: 4.5 },
  { label: "--lilac on --bg", fg: lilac, bg, minRatio: 4.5 },

  // Text tokens on --surface (#0B2228)
  { label: "--text on --surface", fg: text, bg: surface, minRatio: 4.5 },
  { label: "--text-secondary on --surface", fg: textSecondary, bg: surface, minRatio: 4.5 },
  { label: "--text-muted on --surface", fg: textMuted, bg: surface, minRatio: 4.5 },
  { label: "--brand / --atmosphere on --surface", fg: atmosphere, bg: surface, minRatio: 4.5 },
  { label: "--supporting on --surface", fg: supporting, bg: surface, minRatio: 4.5 },
  { label: "--warning / --contradictory on --surface", fg: contradictory, bg: surface, minRatio: 4.5 },
  { label: "--error / --high-risk on --surface", fg: highRisk, bg: surface, minRatio: 4.5 },
  { label: "--lilac on --surface", fg: lilac, bg: surface, minRatio: 4.5 },

  // Primary button text (--on-brand #0A0A0A on --brand #00B8FF)
  { label: "Primary button --on-brand on --brand", fg: onBrand, bg: brand, minRatio: 4.5 },

  // Non-text control boundaries & focus rings (min 3.0:1)
  { label: "--control-border on --bg (non-text 3:1)", fg: controlBorder, bg, minRatio: 3.0 },
  { label: "--control-border on --surface (non-text 3:1)", fg: controlBorder, bg: surface, minRatio: 3.0 },
  { label: "--focus ring on --bg (non-text 3:1)", fg: focus, bg, minRatio: 3.0 },
  { label: "--focus ring on --surface (non-text 3:1)", fg: focus, bg: surface, minRatio: 3.0 },

  // Chart series contrast on --surface (min 3.0:1)
  { label: "Chart series 1 (aqua) on --surface", fg: chart1, bg: surface, minRatio: 3.0 },
  { label: "Chart series 2 (gold) on --surface", fg: chart2, bg: surface, minRatio: 3.0 },
  { label: "Chart series 3 (pearl) on --surface", fg: chart3, bg: surface, minRatio: 3.0 },
];

console.log("=== 1. Bioluminescence WCAG 2.2 AA Contrast Check (parsed from src/styles/theme.css) ===");
for (const pair of CONTRAST_PAIRS) {
  const ratio = contrastRatio(pair.fg, pair.bg);
  const ok = ratio >= pair.minRatio;
  if (!ok) failed = true;
  console.log(
    `${ok ? "[PASS]" : "[FAIL]"} ${pair.label} (${pair.fg} on ${pair.bg}): ${ratio.toFixed(2)}:1 (min ${pair.minRatio}:1)`
  );
}

console.log("\n=== 2. Chart Series Trio Purity & CVD Check (aqua / gold / pearl) ===");
const CHART_SERIES = [
  { name: "Series 1 (Aqua)", hex: chart1 },
  { name: "Series 2 (Gold)", hex: chart2 },
  { name: "Series 3 (Pearl)", hex: chart3 },
];

for (const s of CHART_SERIES) {
  if (s.hex === lilac || s.hex === supporting) {
    failed = true;
    console.error(`[FAIL] ${s.name} uses forbidden chart color ${s.hex} (lilac/mint excluded from charts).`);
  }
}
if (!failed) {
  console.log("[PASS] Chart series trio contains no lilac (#B388FF) or mint (#2DFFD0).");
}

for (const mode of ["deuteranopia", "protanopia", "tritanopia"] as const) {
  for (let i = 0; i < CHART_SERIES.length; i++) {
    for (let j = i + 1; j < CHART_SERIES.length; j++) {
      const a = CHART_SERIES[i]!;
      const b = CHART_SERIES[j]!;
      const de = deltaE76(rgbToLab(simulateCvd(a.hex, mode)), rgbToLab(simulateCvd(b.hex, mode)));
      const ok = de >= 20;
      if (!ok) failed = true;
      console.log(`${ok ? "[PASS]" : "[FAIL]"} ${mode} ${a.name} vs ${b.name}: ΔE = ${de.toFixed(1)}`);
    }
  }
}

console.log("\n=== 3. Palette Purity, Visual Discipline & Scientific Copy Scan (src/) ===");
const files = walkFiles(SRC_ROOT).filter((f) => !f.includes(`${path.sep}test${path.sep}`));
let hexViolations = 0;
let visualViolations = 0;
let copyViolations = 0;

for (const filePath of files) {
  const content = fs.readFileSync(filePath, "utf8");
  const rel = path.relative(process.cwd(), filePath);
  const lines = content.split(/\r?\n/);

  lines.forEach((line, idx) => {
    // Skip pure comments when scanning hexes/visual rules inside theme.css docs
    const isCommentLine = /^\s*(\*|\/\*|\/\/)/.test(line);

    if (!isCommentLine) {
      const hexMatches = line.match(/#[0-9a-fA-F]{3,8}\b/g) ?? [];
      for (const rawHex of hexMatches) {
        const normalized = rawHex.toUpperCase();
        if (!allowedHexes.has(normalized)) {
          failed = true;
          hexViolations++;
          console.error(
            `[FAIL] ${rel}:${idx + 1} uses hex ${normalized} which is not defined in src/styles/theme.css`
          );
        }
      }

      for (const rule of FORBIDDEN_VISUAL_PATTERNS) {
        if (rule.regex.test(line)) {
          failed = true;
          visualViolations++;
          console.error(`[FAIL] ${rel}:${idx + 1} matched forbidden visual rule: ${rule.label}`);
        }
      }
    }

    if (/\.(ts|tsx)$/.test(filePath)) {
      for (const rule of FORBIDDEN_COPY_PATTERNS) {
        if (rule.regex.test(line)) {
          failed = true;
          copyViolations++;
          console.error(`[FAIL] ${rel}:${idx + 1} matched forbidden copy rule: ${rule.label}`);
        }
      }
    }
  });
}

if (hexViolations === 0) {
  console.log(`[PASS] Palette purity: 0 out-of-palette hex codes across ${files.length} files.`);
}
if (visualViolations === 0) {
  console.log(`[PASS] Visual discipline: 0 gradients, blurs, or glassmorphism rules across ${files.length} files.`);
}
if (copyViolations === 0) {
  console.log(`[PASS] Scientific honesty: 0 forbidden copy violations across ${files.length} files.`);
}

if (failed) {
  process.exit(1);
}
