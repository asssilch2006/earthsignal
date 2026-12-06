/*
 * ILLUSTRATIVE MOCK DATA. NOT NASA OR ESA OUTPUT. Values are synthetic and exist only to test the interface.
 */

import { ANALYSIS_PERIOD, SUBREGION_CAVEAT, type RegionId } from "@/lib/constants";
import type { ExtremeIndex, TrendResult } from "@/types/api";
import { createSeededRng } from "../prng";
import { findDatasetOrThrow } from "./datasets";
import { generateSyntheticSeasonalSeries, getRegionSyntheticSlope } from "./prepared";

export interface BuildMockTrendOptions {
  nonSignificant?: boolean;
  includeExtremes?: boolean;
  analysisId?: string;
}

const SYNTHETIC_P_VALUES: Record<RegionId, number> = {
  sahel: 0.0114,
  western: 0.0238,
  central: 0.0062,
  eastern: 0.0285,
};

/**
 * Generates four deterministic synthetic ExtremeIndex entries (Rx1day, R95p, SDII, CDD)
 * for the daily-extremes-present variant inside the success scenario.
 */
export function buildMockExtremeIndices(
  regionId: RegionId,
  startYear: number,
  endYear: number
): ExtremeIndex[] {
  const clampedStart = Math.max(ANALYSIS_PERIOD.startYear, startYear);
  const clampedEnd = Math.min(ANALYSIS_PERIOD.endYear, endYear);
  const rng = createSeededRng(`extremes-${regionId}`);

  const specs: Array<{
    index: ExtremeIndex["index"];
    label: string;
    unit: string;
    base: number;
    slope: number;
    pValue: number;
    jitter: number;
    thresholdNote: string;
  }> = [
    {
      index: "rx1day",
      label: "Rx1day",
      unit: "mm/day",
      base: 46.2,
      slope: -0.28,
      pValue: 0.031,
      jitter: 4.5,
      thresholdNote:
        "Synthetic illustrative maximum 1-day JJAS rainfall; requires verified daily precipitation input.",
    },
    {
      index: "r95p",
      label: "R95p",
      unit: "mm/season",
      base: 112.4,
      slope: -0.85,
      pValue: 0.024,
      jitter: 11.2,
      thresholdNote:
        "Synthetic illustrative total JJAS rainfall above the 95th wet-day percentile (>= 1 mm/day threshold).",
    },
    {
      index: "sdii",
      label: "SDII",
      unit: "mm/wet day",
      base: 11.6,
      slope: -0.04,
      pValue: 0.142,
      jitter: 0.9,
      thresholdNote:
        "Synthetic illustrative Simple Daily Intensity Index computed across wet days (>= 1 mm/day threshold).",
    },
    {
      index: "cdd",
      label: "CDD",
      unit: "days",
      base: 14.8,
      slope: 0.19,
      pValue: 0.019,
      jitter: 2.1,
      thresholdNote:
        "Synthetic illustrative maximum consecutive dry days (< 1 mm/day threshold) within JJAS.",
    },
  ];

  return specs.map((spec) => {
    const series: ExtremeIndex["series"] = [];
    for (let year = ANALYSIS_PERIOD.startYear; year <= ANALYSIS_PERIOD.endYear; year += 1) {
      const t = year - ANALYSIS_PERIOD.startYear;
      const val = Number(
        Math.max(0.5, spec.base + spec.slope * t + rng.centeredNoise(spec.jitter)).toFixed(1)
      );
      if (year >= clampedStart && year <= clampedEnd) {
        series.push({
          year,
          date: `${year}-09-30`,
          value: val,
        });
      }
    }

    return {
      index: spec.index,
      label: spec.label,
      unit: spec.unit,
      sens_slope: spec.slope,
      p_value: spec.pValue,
      series,
      threshold_note: spec.thresholdNote,
    };
  });
}

export function buildMockTrendResult(
  regionId: RegionId,
  startYear: number,
  endYear: number,
  options?: BuildMockTrendOptions
): TrendResult {
  const dataset = findDatasetOrThrow("gpm-imerg");
  const nonSignificant = options?.nonSignificant ?? false;
  const includeExtremes = options?.includeExtremes ?? false;
  const clampedStart = Math.max(ANALYSIS_PERIOD.startYear, startYear);
  const clampedEnd = Math.min(ANALYSIS_PERIOD.endYear, endYear);
  const rows = generateSyntheticSeasonalSeries(regionId, clampedStart, clampedEnd, nonSignificant);
  const sampleCount = rows.length;

  const sensSlope = nonSignificant ? -0.18 : getRegionSyntheticSlope(regionId);
  const pValue = nonSignificant ? 0.384 : SYNTHETIC_P_VALUES[regionId];
  const totalChange = Number((sensSlope * Math.max(1, sampleCount - 1)).toFixed(1));
  const analysisId = options?.analysisId ?? `ana-${regionId}-${clampedStart}-${clampedEnd}`;

  const extremes = includeExtremes
    ? buildMockExtremeIndices(regionId, clampedStart, clampedEnd)
    : null;

  return {
    id: `trend-${regionId}-${clampedStart}-${clampedEnd}`,
    analysis_id: analysisId,
    prepared_data_id: `prep-seasonal-${regionId}-${clampedStart}-${clampedEnd}`,
    region_id: regionId,
    variable: "precipitation",
    unit: "mm/season",
    direction: nonSignificant ? "no_significant_trend" : "decreasing",
    sens_slope: sensSlope,
    slope_unit: "mm/season/yr",
    total_change: totalChange,
    completeness_pct: regionId === "western" ? 96.4 : 97.0,
    mk_statistic: nonSignificant ? -0.87 : -2.53,
    p_value: pValue,
    significant: !nonSignificant,
    ci: nonSignificant
      ? { lower: -1.14, upper: 0.78 }
      : {
          lower: Number((sensSlope - 0.78).toFixed(2)),
          upper: Number((sensSlope + 0.78).toFixed(2)),
        },
    sample_count: sampleCount,
    method: nonSignificant
      ? "Modified Mann–Kendall + Theil–Sen slope (non-significant)"
      : "Modified Mann–Kendall + Theil–Sen slope",
    autocorrelation_treatment: "Modified Mann–Kendall variance correction for serial autocorrelation",
    series: rows.map((r) => ({ date: r.date, year: r.year, value: r.value })),
    trend_line: rows.map((r) => ({ date: r.date, year: r.year, value: r.trendValue })),
    band: rows.map((r) => ({
      date: r.date,
      year: r.year,
      lower: r.lower,
      upper: r.upper,
    })),
    breakpoint_2014: {
      p_value: nonSignificant ? 0.44 : 0.034,
      significant: !nonSignificant,
    },
    extremes,
    extremes_unavailable_reason: includeExtremes
      ? null
      : "Extreme indices require verified daily precipitation data (not available in monthly-only fixture).",
    provenance: {
      dataset_id: dataset.id,
      dataset_name: dataset.name,
      version: dataset.version,
      agency: dataset.agency,
      variable: "precipitation",
      unit: "mm/season",
      region_id: regionId,
      period: { start_year: clampedStart, end_year: clampedEnd },
      time_resolution: includeExtremes ? "daily" : "seasonal",
      method: "Modified Mann–Kendall + Theil–Sen slope",
      quality_control: "Synthetic completeness >= 96% across JJAS months",
      limitations: [
        `${SUBREGION_CAVEAT}.`,
        "TRMM-to-GPM sensor transition occurred in 2014; cross-sensor homogeneity caveats apply.",
        ...(nonSignificant
          ? ["Estimated Sen's slope is labelled non-significant (p >= 0.05)."]
          : []),
      ],
      status: dataset.status,
      is_illustrative: true,
    },
  };
}

export const MOCK_TREND_SUCCESS: TrendResult = buildMockTrendResult("sahel", 1998, 2025);

export const MOCK_TREND_NON_SIGNIFICANT: TrendResult = buildMockTrendResult("sahel", 1998, 2025, {
  nonSignificant: true,
});

export const MOCK_TREND_WITH_EXTREMES: TrendResult = buildMockTrendResult("sahel", 1998, 2025, {
  includeExtremes: true,
});
