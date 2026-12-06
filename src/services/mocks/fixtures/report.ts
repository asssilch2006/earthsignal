/*
 * ILLUSTRATIVE MOCK DATA. NOT NASA OR ESA OUTPUT. Values are synthetic and exist only to test the interface.
 */

import { ANALYSIS_PERIOD, SUBREGION_CAVEAT, type RegionId } from "@/lib/constants";
import type { InvestigationReport } from "@/types/api";
import { MOCK_DATASETS, MOCK_DATASETS_NOT_VERIFIED } from "./datasets";
import { buildMockEarthcareProfile, buildMockEvidence } from "./evidence";
import { MOCK_MECHANISMS } from "./mechanisms";
import { buildMockRegionalComparison } from "./regions";
import { buildMockTrendResult } from "./trend";

function parseAnalysisId(analysisId: string): {
  regionId: RegionId;
  startYear: number;
  endYear: number;
} {
  const match = /^ana-(sahel|western|central|eastern)-(\d{4})-(\d{4})$/.exec(analysisId);
  if (match) {
    const regionId = match[1] as RegionId;
    const startYear = Math.max(ANALYSIS_PERIOD.startYear, Number.parseInt(match[2]!, 10));
    const endYear = Math.min(ANALYSIS_PERIOD.endYear, Number.parseInt(match[3]!, 10));
    if (endYear >= startYear) {
      return { regionId, startYear, endYear };
    }
  }
  return {
    regionId: "sahel",
    startYear: ANALYSIS_PERIOD.startYear,
    endYear: ANALYSIS_PERIOD.endYear,
  };
}

export interface BuildMockReportOptions {
  /** When true, omits regional comparison so partial report state can be inspected. */
  omitRegional?: boolean;
  /** When true, marks precipitation dataset as candidate so unverified dataset state can be inspected. */
  unverifiedCore?: boolean;
  /** When true, uses non-significant trend and evidence fixtures. */
  nonSignificant?: boolean;
}

export function buildMockReport(
  analysisId: string,
  regionIdOverride?: RegionId,
  startYearOverride?: number,
  endYearOverride?: number,
  options?: BuildMockReportOptions
): InvestigationReport {
  const parsed = parseAnalysisId(analysisId);
  const regionId = regionIdOverride ?? parsed.regionId;
  const startYear = startYearOverride ?? parsed.startYear;
  const endYear = endYearOverride ?? parsed.endYear;
  const nonSignificant = options?.nonSignificant ?? false;

  const baseTrend = buildMockTrendResult(regionId, startYear, endYear, {
    analysisId,
    nonSignificant,
  });
  const trend = options?.unverifiedCore
    ? {
        ...baseTrend,
        provenance: {
          ...baseTrend.provenance,
          status: "candidate" as const,
        },
      }
    : baseTrend;

  const regional = options?.omitRegional
    ? []
    : buildMockRegionalComparison(analysisId, ["western", "central", "eastern"], {
        nonSignificant,
      }).results.map((item) => {
        if ("error" in item || !options?.unverifiedCore) {
          return item;
        }
        return {
          ...item,
          provenance: {
            ...item.provenance,
            status: "candidate" as const,
          },
        };
      });

  const datasets = options?.unverifiedCore ? MOCK_DATASETS_NOT_VERIFIED : MOCK_DATASETS;

  const slopeText =
    trend.sens_slope !== null
      ? `${trend.sens_slope >= 0 ? "+" : "−"}${Math.abs(trend.sens_slope).toFixed(2)} ${trend.slope_unit}`
      : "[value]";
  const pText = trend.p_value !== null ? trend.p_value.toFixed(4) : "[value]";
  const directionPhrase =
    trend.direction === "decreasing"
      ? "a decreasing monotonic tendency"
      : trend.direction === "increasing"
        ? "an increasing monotonic tendency"
        : "no statistically significant monotonic trend";

  return {
    id: `rep-${analysisId}`,
    investigation_id: "inv-sahel-jjas-1998-2025",
    generated_at: "2025-12-31T00:00:00Z",
    analysis_id: analysisId,
    applied_settings: {
      variable: "precipitation",
      region_id: regionId,
      start_year: startYear,
      end_year: endYear,
    },
    summary: `Across ${startYear}–${endYear}, synthetic illustrative JJAS seasonal precipitation shows ${directionPhrase} (Sen's slope ${slopeText}, Modified Mann–Kendall p = ${pText}). Atmospheric evidence cards remain inconclusive pending the evidence rubric, while MODIS Terra/Aqua L3 dust optical depth and ESA/JAXA EarthCARE CPR/ATLID remain candidate datasets.`,
    datasets,
    trend,
    regional,
    evidence: [
      buildMockEvidence(analysisId, "moisture", { nonSignificant }),
      buildMockEvidence(analysisId, "convection", { nonSignificant }),
      buildMockEvidence(analysisId, "dust", { nonSignificant }),
      buildMockEarthcareProfile(analysisId),
    ],
    mechanisms: MOCK_MECHANISMS.filter((m) => m.in_mvp),
    limitations: [
      "All numeric values shown in mock mode carry is_illustrative: true and are synthetic demonstrations.",
      `${SUBREGION_CAVEAT}.`,
      "2014 TRMM-to-GPM sensor transition may introduce cross-era variance across 1998–2025.",
      "2025 JJAS seasonal records may be partial depending on final satellite data release latency.",
      "Spatial aggregation averages gridded 0.1°–0.5° satellite and reanalysis pixels across broad study boundaries, smoothing localized convective rainfall extremes.",
      "Missing or masked seasonal values reduce effective sample size and widen 95% Sen's slope confidence intervals.",
    ],
    references: ["[reference to verify]"],
    is_illustrative: true,
  };
}

export const MOCK_REPORT: InvestigationReport = buildMockReport("ana-sahel-1998-2025");
