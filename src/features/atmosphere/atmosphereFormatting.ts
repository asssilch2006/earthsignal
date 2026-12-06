import type { RegionId } from "@/lib/constants";
import type { EvidenceResult, MechanismAssessment } from "@/types/api";

export const EARTHCARE_WARNING_TEXT =
  "EarthCARE describes present conditions only. It cannot establish a multi-decadal trend (1998–2025).";

export const EARTHCARE_NOT_VERIFIED_TEXT =
  "EarthCARE dataset not yet verified. This case study appears once a sample file is opened and inspected.";

export const EARTHCARE_NO_DATA_TEXT =
  "No EarthCARE overpass available for this region and period.";

export const EVIDENCE_NON_SIGNIFICANT_TEXT =
  "No statistically significant trend detected for this supporting observation. This mechanism is not tested by this measure.";

export const ATMOSPHERE_INTERPRETATION_TEXT =
  "Auto-generated from the evidence cards above. Results are consistent with, but do not establish, the proposed mechanisms.";

export function buildAppliedAnalysisId(
  regionId: RegionId,
  startYear: number,
  endYear: number
): string {
  return `ana-${regionId}-${startYear}-${endYear}`;
}

export function formatSignedNumber(value: number, decimals = 2): string {
  const abs = Math.abs(value).toFixed(decimals);
  return value > 0 ? `+${abs}` : value < 0 ? `-${abs}` : abs;
}

export function formatPValue(pValue: number): string {
  if (pValue < 0.001) return "< 0.001";
  return pValue.toFixed(4);
}

/**
 * Formats the supporting-observations trend sentence strictly from fixture template + API numbers,
 * leaving bracketed placeholders ([value], [unit], [p-value]) intact whenever API values are null.
 */
export function formatSupportingObservationLine(
  mechanism: MechanismAssessment | undefined,
  evidence: EvidenceResult | undefined
): string {
  const template =
    mechanism?.supporting_observation_template ??
    `${evidence?.variable ?? "Supporting variable"} trend: [value] [unit] per decade, ${
      evidence?.provenance.dataset_name ?? "dataset"
    }, p = [p-value].`;

  const trend = evidence?.observation_trend;
  if (!trend || trend.value === null) {
    return template;
  }

  const formattedVal = formatSignedNumber(trend.value, 2);
  const formattedUnit = trend.unit || evidence?.unit || "[unit]";
  const formattedP = trend.p_value !== null ? formatPValue(trend.p_value) : "[p-value]";

  return template
    .replace("[value]", formattedVal)
    .replace("[unit]", formattedUnit)
    .replace("[p-value]", formattedP);
}

/**
 * Formats the "Comparison with rainfall" line.
 * Always reads "Not yet computed." when Trend Explorer has not been run for the applied state
 * or when comparison metrics are null.
 */
export function formatRainfallComparisonLine(
  evidence: EvidenceResult | undefined,
  hasTrendForApplied: boolean
): string {
  if (!hasTrendForApplied || !evidence) {
    return "Not yet computed.";
  }
  const { relationship, statistic_p, overlap } = evidence.comparison;
  if (relationship === null || statistic_p === null) {
    return "Not yet computed.";
  }
  const overlapText = overlap ? ` (${overlap.start}–${overlap.end})` : "";
  return `Spearman ρ = ${relationship.toFixed(2)}, p = ${formatPValue(statistic_p)}${overlapText}`;
}

/**
 * Formats the "Contradictory evidence" section strictly from the mechanism fixture and API status.
 * Returns "Not yet evaluated." whenever evidence_status is "unclear" or comparison is not evaluated.
 */
export function formatContradictoryEvidence(
  mechanism: MechanismAssessment | undefined,
  evidence: EvidenceResult | undefined,
  hasTrendForApplied: boolean
): string {
  if (
    !evidence ||
    !hasTrendForApplied ||
    evidence.evidence_status === "unclear" ||
    evidence.comparison.relationship === null
  ) {
    return "Not yet evaluated.";
  }
  return mechanism?.contradictory_evidence ?? "Not yet evaluated.";
}

export function formatOverpassLocation(overpass: EvidenceResult["overpass"]): string {
  if (!overpass) return "[location]";
  if (overpass.location) return overpass.location;
  const latDir = overpass.lat >= 0 ? "N" : "S";
  const lonDir = overpass.lon >= 0 ? "E" : "W";
  return `${Math.abs(overpass.lat).toFixed(2)}°${latDir}, ${Math.abs(overpass.lon).toFixed(2)}°${lonDir}`;
}

export function formatOverpassMetric(
  value: number | null | undefined,
  unit: string | undefined,
  fallbackUnit: string
): string {
  const resolvedUnit = unit || fallbackUnit;
  if (value === null || value === undefined) {
    return `[value] ${resolvedUnit}`;
  }
  return `${value.toFixed(1)} ${resolvedUnit}`;
}
