import { REGION_LABELS, type RegionId } from "@/lib/constants";
import type { DatasetStatus, TrendDirection, TrendResult } from "@/types/api";

const VERIFIED_DATASET_STATUSES: ReadonlySet<DatasetStatus> = new Set([
  "verified",
  "acquired",
  "used",
]);

/**
 * Returns true only when dataset provenance status is at or above "verified".
 * Candidate datasets must never render a quantitative success state.
 */
export function isDatasetVerifiedStatus(status: DatasetStatus | null | undefined): boolean {
  if (!status) return false;
  return VERIFIED_DATASET_STATUSES.has(status);
}

/**
 * Expands abbreviated precipitation and slope units into full spoken words for screen readers
 * (e.g. "mm/yr" -> "millimetres per year", "mm/season/yr" -> "millimetres per season per year").
 */
export function formatSpokenUnit(unit: string): string {
  const normalized = unit.trim().toLowerCase();
  if (normalized === "mm/yr" || normalized === "mm/year") {
    return "millimetres per year";
  }
  if (normalized === "mm/season/yr" || normalized === "mm/season/year") {
    return "millimetres per season per year";
  }
  if (normalized === "mm/season") {
    return "millimetres per season";
  }
  if (normalized === "mm/day") {
    return "millimetres per day";
  }
  if (normalized === "mm") {
    return "millimetres";
  }
  return unit
    .replace(/\bmm\b/gi, "millimetres")
    .replace(/\/season/gi, " per season")
    .replace(/\/yr\b/gi, " per year")
    .replace(/\/year\b/gi, " per year")
    .replace(/\/day\b/gi, " per day");
}

export function formatDirectionLabel(direction: TrendDirection): string {
  if (direction === "increasing") return "Increasing";
  if (direction === "decreasing") return "Decreasing";
  return "No significant trend";
}

export function formatDirectionPhrase(direction: TrendDirection): string {
  if (direction === "increasing") return "increasing";
  if (direction === "decreasing") return "decreasing";
  return "no significant trend";
}

export function formatSpokenNumber(value: number, decimals = 2): string {
  const formatted = Math.abs(value).toFixed(decimals);
  if (value < 0) {
    return `−${formatted}`;
  }
  if (value > 0) {
    return `+${formatted}`;
  }
  return formatted;
}

export function formatSpokenSlope(slope: number | null, slopeUnit: string): string {
  const spokenUnit = formatSpokenUnit(slopeUnit);
  if (slope === null) {
    return `Sen's slope, [value] ${spokenUnit}`;
  }
  return `Sen's slope, ${formatSpokenNumber(slope, 2)} ${spokenUnit}`;
}

export function formatSpokenConfidenceInterval(
  ci: { lower: number; upper: number } | null,
  slopeUnit: string
): string {
  const spokenUnit = formatSpokenUnit(slopeUnit);
  if (!ci) {
    return `95% confidence interval, [value] ${spokenUnit}`;
  }
  return `95% confidence interval, from ${formatSpokenNumber(ci.lower, 2)} to ${formatSpokenNumber(ci.upper, 2)} ${spokenUnit}`;
}

export function formatRegionStepLabel(regionId: RegionId): string {
  if (regionId === "sahel") return "Sahel";
  return REGION_LABELS[regionId];
}

export function buildTrendUnitLine(
  regionId: RegionId,
  startYear: number,
  endYear: number
): string {
  const regionTag =
    regionId === "sahel"
      ? "Sahel 10°N–20°N"
      : `${REGION_LABELS[regionId]} 10°N–20°N`;
  return `mm, ${regionTag}, ${startYear}–${endYear}`;
}

export function buildObservationSummary(trend: TrendResult): string {
  const regionName = trend.region_id === "sahel" ? "Sahel" : REGION_LABELS[trend.region_id];
  const { start_year: startYear, end_year: endYear } = trend.provenance.period;
  const validValues = trend.series
    .map((pt) => pt.value)
    .filter((val): val is number => val !== null);

  if (validValues.length === 0) {
    return `${regionName} JJAS (June–September) precipitation across ${startYear}–${endYear} (${trend.sample_count} seasons)`;
  }

  const firstVal = validValues[0]!;
  const lastVal = validValues[validValues.length - 1]!;
  return `${regionName} JJAS (June–September) seasonal precipitation across ${startYear}–${endYear} (${validValues.length} valid seasons, ${firstVal.toFixed(1)} to ${lastVal.toFixed(1)} ${trend.unit})`;
}

export function buildSignificanceStatement(trend: TrendResult): string {
  const pText = trend.p_value !== null ? `p = ${trend.p_value.toFixed(4)}` : "p = [value]";
  if (trend.significant === true) {
    return `statistically significant at the 95% confidence level (Modified Mann–Kendall ${pText})`;
  }
  if (trend.significant === false) {
    return `not statistically significant at the 95% confidence level (Modified Mann–Kendall ${pText})`;
  }
  return `significance not yet evaluated (${pText})`;
}

/**
 * Exact template required for the Trend Explorer Interpretation Card and chart summary.
 * Uses only values supplied by the API/fixture and avoids causal claims.
 */
export function buildTrendInterpretationTemplate(trend: TrendResult): string {
  const observationSummary = buildObservationSummary(trend);
  const direction = formatDirectionPhrase(trend.direction);
  const slopeValue =
    trend.sens_slope !== null
      ? `${trend.sens_slope >= 0 ? "+" : "−"}${Math.abs(trend.sens_slope).toFixed(2)}`
      : "[value]";
  const significanceStatement = buildSignificanceStatement(trend);
  const limitationList =
    trend.provenance.limitations.length > 0
      ? trend.provenance.limitations.map((item) => item.replace(/\.+$/, "")).join("; ")
      : "Provisional study boundaries and cross-sensor transitions apply";

  return `Observed: ${observationSummary}. Direction: ${direction}. Magnitude: ${slopeValue} ${trend.slope_unit}. Significance: ${significanceStatement}. Limitations: ${limitationList}. These results describe a statistical association. They are consistent with, but do not establish, a physical cause.`;
}

export function buildTrendChartSummary(trend: TrendResult): string {
  const regionName = trend.region_id === "sahel" ? "Sahel" : REGION_LABELS[trend.region_id];
  const { start_year: startYear, end_year: endYear } = trend.provenance.period;
  const direction = formatDirectionPhrase(trend.direction);
  const slopeText =
    trend.sens_slope !== null
      ? `${trend.sens_slope >= 0 ? "+" : "−"}${Math.abs(trend.sens_slope).toFixed(2)} ${trend.slope_unit}`
      : `[value] ${trend.slope_unit}`;
  const pText = trend.p_value !== null ? trend.p_value.toFixed(4) : "[value]";

  if (trend.direction === "no_significant_trend") {
    return `${regionName} JJAS (June–September) precipitation (${startYear}–${endYear}) shows ${direction} (Sen's slope ${slopeText}, Modified Mann–Kendall p = ${pText}).`;
  }

  return `${regionName} JJAS (June–September) precipitation (${startYear}–${endYear}) displays an ${direction} tendency of ${slopeText} (Modified Mann–Kendall p = ${pText}).`;
}
