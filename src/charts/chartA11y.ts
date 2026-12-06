/**
 * Shared accessibility contract and CSS-variable theme utilities for all EarthSignal charts.
 *
 * Accessibility note:
 * ECharts canvas/SVG plots are not keyboard-navigable for point-by-point inspection.
 * The paired "View as table" HTML <table> IS the primary keyboard and screen-reader data path.
 */

export interface BaseChartAccessibilityProps {
  /** Chart title shown above the visualization and linked via aria-labelledby. */
  title: string;
  /** Physical unit for the plotted variable (e.g. "mm/season", "mm/day", "km⁻¹"). */
  unit: string;
  /** Dataset provenance line: dataset name, version, and agency. */
  sourceLine: string;
  /** Statistical or observational method description. */
  methodLine: string;
  /** Required non-empty one-sentence summary; throws in development builds if empty. */
  summary: string;
}

export interface ChartThemeColors {
  bg: string;
  surface: string;
  text: string;
  textSecondary: string;
  controlBorder: string;
  decorativeBorder: string;
  series1: string;
  series2: string;
  series3: string;
}

const DEFAULT_THEME_COLORS: ChartThemeColors = {
  bg: "#04161A",
  surface: "#0B2228",
  text: "#F2F5F7",
  textSecondary: "#B5C8CE",
  controlBorder: "#5C8A94",
  decorativeBorder: "#3E6B75",
  series1: "#00B8FF",
  series2: "#FFD166",
  series3: "#F2F5F7",
};

/**
 * Throws immediately in development builds when a chart's required summary sentence is empty.
 */
export function assertNonEmptySummary(summary: string, componentName: string): void {
  if (import.meta.env.DEV && (!summary || summary.trim().length === 0)) {
    throw new Error(
      `${componentName}: required 'summary' prop must be a non-empty one-sentence description.`
    );
  }
}

/**
 * Reads Bioluminescence theme colors from CSS custom properties on :root,
 * falling back cleanly in non-DOM or test environments.
 */
export function readChartThemeColors(): ChartThemeColors {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return DEFAULT_THEME_COLORS;
  }

  const styles = window.getComputedStyle(document.documentElement);
  const readVar = (name: string, fallback: string): string => {
    const val = styles.getPropertyValue(name).trim();
    return val.length > 0 ? val : fallback;
  };

  return {
    bg: readVar("--bg", DEFAULT_THEME_COLORS.bg),
    surface: readVar("--surface", DEFAULT_THEME_COLORS.surface),
    text: readVar("--text", DEFAULT_THEME_COLORS.text),
    textSecondary: readVar("--text-secondary", DEFAULT_THEME_COLORS.textSecondary),
    controlBorder: readVar("--control-border", DEFAULT_THEME_COLORS.controlBorder),
    decorativeBorder: readVar("--decorative-border", DEFAULT_THEME_COLORS.decorativeBorder),
    series1: readVar("--chart-series-1", DEFAULT_THEME_COLORS.series1),
    series2: readVar("--chart-series-2", DEFAULT_THEME_COLORS.series2),
    series3: readVar("--chart-series-3", DEFAULT_THEME_COLORS.series3),
  };
}

/**
 * Converts a 6-digit hex color token (e.g. "#00B8FF") into an rgba() string at the requested alpha.
 */
export function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.trim().replace(/^#/, "");
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) {
    return `rgba(0, 184, 255, ${alpha})`;
  }
  const r = Number.parseInt(clean.slice(0, 2), 16);
  const g = Number.parseInt(clean.slice(2, 4), 16);
  const b = Number.parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
