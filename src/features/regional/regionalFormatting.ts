import { isDatasetVerifiedStatus } from "@/features/trend/trendFormatting";
import { REGION_LABELS, type RegionId } from "@/lib/constants";
import type { RegionalSubregionStatus, SubregionId } from "@/maps";
import type { RegionalItem, ServerErrorDetail, TrendDirection, TrendResult } from "@/types/api";

export interface RegionalErrorItem {
  region_id: RegionId;
  error: ServerErrorDetail;
}

export interface RegionalRowModel {
  regionId: SubregionId;
  regionLabel: string;
  status: RegionalSubregionStatus;
  statusLabel: string;
  trend: TrendResult | null;
  errorMessage: string | null;
}

export const REGIONAL_STATUS_LABELS: Record<RegionalSubregionStatus, string> = {
  computed: "Computed",
  not_yet_computed: "Not yet computed",
  dataset_not_verified: "Dataset not verified",
  insufficient_observations: "Insufficient observations",
};

export function isRegionErrorItem(item: RegionalItem): item is RegionalErrorItem {
  return "error" in item;
}

export function formatRegionalDirection(direction: TrendDirection): string {
  if (direction === "increasing") return "Increasing";
  if (direction === "decreasing") return "Decreasing";
  return "No significant trend";
}

export function formatRegionalDirectionPhrase(direction: TrendDirection): string {
  if (direction === "increasing") return "increasing";
  if (direction === "decreasing") return "decreasing";
  return "no significant trend";
}

export function formatSignedSlope(slope: number | null): string {
  if (slope === null) return "—";
  const abs = Math.abs(slope).toFixed(2);
  if (slope > 0) return `+${abs}`;
  if (slope < 0) return `−${abs}`;
  return abs;
}

/**
 * Normalizes a regional response into per-subregion rows, verified valid trends,
 * and failed region notices. Unverified candidate TrendResults are downgraded to
 * `dataset_not_verified` so quantitative values are never shown for unverified data.
 */
export function buildRegionalRows(
  selectedRegions: SubregionId[],
  items: RegionalItem[] | undefined,
  isComputedRun: boolean
): {
  rows: RegionalRowModel[];
  verifiedTrends: TrendResult[];
  failedNotices: Array<{ regionId: SubregionId; status: RegionalSubregionStatus; message: string }>;
  regionStatuses: Partial<Record<SubregionId, RegionalSubregionStatus>>;
} {
  const verifiedTrends: TrendResult[] = [];
  const failedNotices: Array<{
    regionId: SubregionId;
    status: RegionalSubregionStatus;
    message: string;
  }> = [];
  const regionStatuses: Partial<Record<SubregionId, RegionalSubregionStatus>> = {
    western: "not_yet_computed",
    central: "not_yet_computed",
    eastern: "not_yet_computed",
  };

  if (!isComputedRun || !items) {
    const rows: RegionalRowModel[] = selectedRegions.map((regionId) => ({
      regionId,
      regionLabel: REGION_LABELS[regionId],
      status: "not_yet_computed",
      statusLabel: REGIONAL_STATUS_LABELS.not_yet_computed,
      trend: null,
      errorMessage: null,
    }));
    return { rows, verifiedTrends, failedNotices, regionStatuses };
  }

  const rows: RegionalRowModel[] = selectedRegions.map((regionId) => {
    const matched = items.find((item) => item.region_id === regionId);
    const regionLabel = REGION_LABELS[regionId];

    if (!matched) {
      regionStatuses[regionId] = "not_yet_computed";
      return {
        regionId,
        regionLabel,
        status: "not_yet_computed",
        statusLabel: REGIONAL_STATUS_LABELS.not_yet_computed,
        trend: null,
        errorMessage: null,
      };
    }

    if (isRegionErrorItem(matched)) {
      if (matched.error.code === "DATASET_NOT_VERIFIED") {
        const message = "This dataset has not yet been verified.";
        regionStatuses[regionId] = "dataset_not_verified";
        failedNotices.push({ regionId, status: "dataset_not_verified", message });
        return {
          regionId,
          regionLabel,
          status: "dataset_not_verified",
          statusLabel: REGIONAL_STATUS_LABELS.dataset_not_verified,
          trend: null,
          errorMessage: message,
        };
      }

      const message =
        matched.error.code === "INSUFFICIENT_OBSERVATIONS"
          ? `Too few valid observations for reliable comparison in ${regionLabel}.`
          : matched.error.message;
      regionStatuses[regionId] = "insufficient_observations";
      failedNotices.push({ regionId, status: "insufficient_observations", message });
      return {
        regionId,
        regionLabel,
        status: "insufficient_observations",
        statusLabel: REGIONAL_STATUS_LABELS.insufficient_observations,
        trend: null,
        errorMessage: message,
      };
    }

    if (!isDatasetVerifiedStatus(matched.provenance.status)) {
      const message = "This dataset has not yet been verified.";
      regionStatuses[regionId] = "dataset_not_verified";
      failedNotices.push({ regionId, status: "dataset_not_verified", message });
      return {
        regionId,
        regionLabel,
        status: "dataset_not_verified",
        statusLabel: REGIONAL_STATUS_LABELS.dataset_not_verified,
        trend: null,
        errorMessage: message,
      };
    }

    regionStatuses[regionId] = "computed";
    verifiedTrends.push(matched);
    return {
      regionId,
      regionLabel,
      status: "computed",
      statusLabel: REGIONAL_STATUS_LABELS.computed,
      trend: matched,
      errorMessage: null,
    };
  });

  return { rows, verifiedTrends, failedNotices, regionStatuses };
}

/**
 * Builds the data-driven summary sentence above ComparisonChart.
 * Explicitly notes any failed/omitted regions so partial results remain transparent.
 */
export function buildRegionalChartSummary(
  verifiedTrends: TrendResult[],
  failedNotices: Array<{ regionId: SubregionId; status: RegionalSubregionStatus; message: string }>,
  startYear: number,
  endYear: number
): string {
  const includedParts = verifiedTrends.map((trend) => {
    const label = REGION_LABELS[trend.region_id];
    const slopeText =
      trend.sens_slope !== null
        ? `${formatSignedSlope(trend.sens_slope)} ${trend.slope_unit}`
        : `— ${trend.slope_unit}`;
    return `${label} (${slopeText})`;
  });

  const baseSentence =
    includedParts.length > 0
      ? `JJAS (June–September) precipitation across ${startYear}–${endYear} for ${includedParts.join(", ")}.`
      : `JJAS (June–September) precipitation comparison across ${startYear}–${endYear}.`;

  if (failedNotices.length === 0) {
    return baseSentence;
  }

  const omittedDescriptions = failedNotices.map((notice) => {
    const label = REGION_LABELS[notice.regionId];
    const reason = REGIONAL_STATUS_LABELS[notice.status].toLowerCase();
    return `${label} (${reason})`;
  });

  return `${baseSentence} Omitted from chart: ${omittedDescriptions.join(", ")}.`;
}

/**
 * Exact required Interpretation Panel template for Regional Comparison, filled from data.
 */
export function buildRegionalInterpretation(
  selectedRegions: SubregionId[],
  verifiedTrends: TrendResult[]
): string {
  const comparedList = selectedRegions.map((id) => REGION_LABELS[id]).join(", ");

  const trendsWithSlope = verifiedTrends.filter(
    (t): t is TrendResult & { sens_slope: number } => t.sens_slope !== null
  );

  let largestSegment = "none available";
  if (trendsWithSlope.length > 0) {
    const largest = trendsWithSlope.reduce((best, curr) =>
      Math.abs(curr.sens_slope) > Math.abs(best.sens_slope) ? curr : best
    );
    const regionLabel = REGION_LABELS[largest.region_id];
    const direction = formatRegionalDirectionPhrase(largest.direction);
    const slope = formatSignedSlope(largest.sens_slope);
    largestSegment = `${regionLabel} (${direction}, ${slope} ${largest.slope_unit})`;
  }

  const significantRegions = verifiedTrends
    .filter((t) => t.significant === true)
    .map((t) => REGION_LABELS[t.region_id]);

  const nonSignificantRegions = verifiedTrends
    .filter((t) => t.significant === false)
    .map((t) => REGION_LABELS[t.region_id]);

  const significantList = significantRegions.length > 0 ? significantRegions.join(", ") : "none";
  const nonSignificantList =
    nonSignificantRegions.length > 0 ? nonSignificantRegions.join(", ") : "none";

  return `Compared regions: ${comparedList}. Largest estimated change: ${largestSegment}. Statistically significant in: ${significantList}. Not significant in: ${nonSignificantList}. Differences warrant further investigation. Results describe statistical association and do not establish a regional cause.`;
}
