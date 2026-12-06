import {
  formatDirectionLabel,
  isDatasetVerifiedStatus,
} from "@/features/trend/trendFormatting";
import { REGION_LABELS } from "@/lib/constants";
import { getVariableLabel } from "@/lib/utils";
import type { Dataset, InvestigationReport, RegionalItem, TrendResult } from "@/types/api";

export const REPORT_RESEARCH_QUESTION =
  "Is Sahel rainfall changing in amount and intensity over 1998–2025, and are moisture, convection, and dust observations consistent with physical mechanisms that could explain the observed patterns?";

export const FIXED_SCIENTIFIC_LIMITATIONS: readonly string[] = [
  "Statistical significance does not automatically mean practical importance.",
  "A non-significant result does not prove that no change exists.",
  "Correlation does not prove causation; results describe statistical association.",
  "EarthCARE describes present conditions only and cannot establish a multi-decadal trend.",
  "MERRA-2 is a reanalysis, not a direct measurement.",
];

export const EARTHCARE_REPORT_WARNING =
  "EarthCARE describes present conditions only and cannot establish a multi-decadal trend.";

export function formatReportSubtitle(startYear: number, endYear: number): string {
  return `Sahel rainfall and atmospheric processes, ${startYear}–${endYear}`;
}

export function formatReportTimestamp(iso: string): string {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return iso;
  return `${dt.toISOString().slice(0, 16).replace("T", " ")} UTC`;
}

const DATASET_VARIABLE_MAP: Record<string, { label: string; unit: string }> = {
  precipitation: { label: "Precipitation (JJAS)", unit: "mm/season" },
  moisture_flux_850hpa: { label: "Total-column water vapour (TQV)", unit: "kg/m²" },
  convective_index: { label: "Convective activity index", unit: "index" },
  dust_aod_550nm: { label: "Dust aerosol optical depth (550 nm)", unit: "AOD" },
  extinction_coefficient_355nm: { label: "Aerosol/cloud extinction (355 nm)", unit: "Mm⁻¹" },
};

export interface DatasetTableRow {
  id: string;
  name: string;
  version: string;
  agency: string;
  variableLabel: string;
  unitsLabel: string;
  regionLabel: string;
  periodLabel: string;
  status: Dataset["status"];
  isVerified: boolean;
}

export function formatDatasetTableRow(ds: Dataset): DatasetTableRow {
  const mapped = ds.variables.map((v) => DATASET_VARIABLE_MAP[v] ?? { label: v, unit: "—" });
  const variableLabel = mapped.map((m) => m.label).join(", ");
  const uniqueUnits = Array.from(new Set(mapped.map((m) => m.unit)));
  const unitsLabel = uniqueUnits.join(", ");

  return {
    id: ds.id,
    name: ds.name,
    version: ds.version,
    agency: ds.agency,
    variableLabel,
    unitsLabel,
    regionLabel: ds.spatial_coverage,
    periodLabel: `${ds.temporal_coverage.start}–${ds.temporal_coverage.end}`,
    status: ds.status,
    isVerified: isDatasetVerifiedStatus(ds.status),
  };
}

export function isReportRegionalError(
  item: RegionalItem
): item is Exclude<RegionalItem, TrendResult> {
  return "error" in item;
}

/**
 * Formats the strongest verified finding from the already-computed report trend result.
 * Returns placeholder "[finding]" if no verified trend exists; never computes statistics.
 */
export function buildStrongestVerifiedFinding(trend: TrendResult | null): string {
  if (!trend || !isDatasetVerifiedStatus(trend.provenance.status) || trend.sens_slope === null) {
    return "[finding]";
  }
  const regionLabel = REGION_LABELS[trend.region_id];
  const direction = formatDirectionLabel(trend.direction);
  const slopeSign = trend.sens_slope >= 0 ? "+" : "−";
  const slopeText = `${slopeSign}${Math.abs(trend.sens_slope).toFixed(2)} ${trend.slope_unit}`;
  const pText = trend.p_value !== null ? `p = ${trend.p_value.toFixed(4)}` : "p = [value]";
  const sigText =
    trend.significant === true
      ? "statistically significant at α = 0.05"
      : trend.significant === false
        ? "not statistically significant at α = 0.05"
        : "significance not evaluated";

  return `${regionLabel} JJAS precipitation (${trend.provenance.period.start_year}–${trend.provenance.period.end_year}): ${direction}, Sen's slope ${slopeText} (Modified Mann–Kendall ${pText}, ${sigText}).`;
}

/**
 * Builds the plain-text Executive Summary copied by the "Copy Summary" button.
 */
export function buildExecutiveSummaryCopyText(report: InvestigationReport): string {
  const { variable, region_id, start_year, end_year } = report.applied_settings;
  const variableLabel = getVariableLabel(variable);
  const regionLabel = REGION_LABELS[region_id];
  const finding = buildStrongestVerifiedFinding(report.trend);
  const verifiedCore = report.trend && isDatasetVerifiedStatus(report.trend.provenance.status);
  const interpretation = verifiedCore
    ? report.summary
    : "Quantitative interpretation is withheld while the core precipitation dataset has not yet been verified.";

  return [
    "EarthSignal Scientific Investigation Report",
    formatReportSubtitle(start_year, end_year),
    `Research question: ${REPORT_RESEARCH_QUESTION}`,
    `Strongest verified finding: ${finding}`,
    `Region: ${regionLabel} | Variable: ${variableLabel} | Period: ${start_year}–${end_year}`,
    `Interpretation (auto-generated): ${interpretation}`,
  ].join("\n\n");
}

function escapeRfc4180Field(raw: string): string {
  if (/[",\r\n]/.test(raw)) {
    return `"${raw.replaceAll('"', '""')}"`;
  }
  return raw;
}

/**
 * Exports the processed trend series as an RFC 4180 CSV with self-describing rows:
 * date,value,unit,variable,dataset,dataset_version,region,is_illustrative
 * Returns null if no verified processed trend series exists.
 */
export function buildProcessedTrendCsv(trend: TrendResult | null): string | null {
  if (
    !trend ||
    !isDatasetVerifiedStatus(trend.provenance.status) ||
    trend.series.length === 0
  ) {
    return null;
  }

  const header = [
    "date",
    "value",
    "unit",
    "variable",
    "dataset",
    "dataset_version",
    "region",
    "is_illustrative",
  ];

  const rows: string[][] = [header];
  const regionLabel = REGION_LABELS[trend.region_id];

  for (const pt of trend.series) {
    rows.push([
      pt.date,
      pt.value !== null ? String(pt.value) : "",
      trend.unit,
      trend.variable,
      trend.provenance.dataset_name,
      trend.provenance.version,
      regionLabel,
      String(trend.provenance.is_illustrative),
    ]);
  }

  return rows.map((row) => row.map(escapeRfc4180Field).join(",")).join("\r\n") + "\r\n";
}

export interface ReportMissingSection {
  key: "trend" | "regional" | "evidence";
  label: string;
  to: "/workspace/trend" | "/workspace/regional" | "/workspace/atmosphere";
}

export function getMissingReportSections(report: InvestigationReport): ReportMissingSection[] {
  const missing: ReportMissingSection[] = [];
  if (!report.trend) {
    missing.push({ key: "trend", label: "Trend results", to: "/workspace/trend" });
  }
  if (report.regional.length === 0) {
    missing.push({ key: "regional", label: "Regional comparison", to: "/workspace/regional" });
  }
  const hasMvpMechanisms = report.mechanisms.some(
    (m) => m.slug === "moisture" || m.slug === "convection" || m.slug === "dust"
  );
  if (!hasMvpMechanisms && report.evidence.length === 0) {
    missing.push({ key: "evidence", label: "Physical evidence", to: "/workspace/atmosphere" });
  }
  return missing;
}

export function collectDatasetLimitations(report: InvestigationReport): string[] {
  const combined = new Set<string>();
  const fixedLower = new Set(FIXED_SCIENTIFIC_LIMITATIONS.map((s) => s.toLowerCase()));

  const addIfNew = (item: string) => {
    const trimmed = item.trim();
    if (!trimmed) return;
    if (fixedLower.has(trimmed.toLowerCase())) return;
    combined.add(trimmed);
  };

  for (const lim of report.limitations) addIfNew(lim);
  if (report.trend) {
    for (const lim of report.trend.provenance.limitations) addIfNew(lim);
  }
  for (const ev of report.evidence) {
    for (const lim of ev.limitations) addIfNew(lim);
  }
  for (const mech of report.mechanisms) {
    for (const lim of mech.limitations) addIfNew(lim);
  }

  return Array.from(combined);
}
