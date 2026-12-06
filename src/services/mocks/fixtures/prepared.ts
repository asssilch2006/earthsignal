/*
 * ILLUSTRATIVE MOCK DATA. NOT NASA OR ESA OUTPUT. Values are synthetic and exist only to test the interface.
 */

import { ANALYSIS_PERIOD, SUBREGION_CAVEAT, type RegionId } from "@/lib/constants";
import type { PreparedData, PreparedObservation } from "@/types/api";
import { createSeededRng } from "../prng";
import { findDatasetOrThrow } from "./datasets";

interface RegionBaseline {
  baseMm: number;
  slopeMmPerYr: number;
  amplitude: number;
  seedOffset: number;
}

const REGION_BASELINES: Record<RegionId, RegionBaseline> = {
  sahel: { baseMm: 468, slopeMmPerYr: -1.84, amplitude: 22, seedOffset: 101 },
  western: { baseMm: 524, slopeMmPerYr: -1.62, amplitude: 26, seedOffset: 202 },
  central: { baseMm: 472, slopeMmPerYr: -2.18, amplitude: 24, seedOffset: 303 },
  eastern: { baseMm: 386, slopeMmPerYr: -1.45, amplitude: 19, seedOffset: 404 },
};

/** Monthly seasonal weights (Jan..Dec) summing to 1.0, peaking across JJAS (months 6–9). */
const MONTHLY_SEASONAL_WEIGHTS = [
  0.006, 0.008, 0.015, 0.032, 0.075, 0.145, 0.245, 0.275, 0.145, 0.036, 0.011, 0.007,
] as const;

/** Fixed ~3% deterministic missing-month rate to exercise gap-handling logic. */
export const MOCK_MISSING_MONTH_RATE = 0.03;

export interface SeasonalSeriesPoint {
  date: string;
  year: number;
  value: number;
  trendValue: number;
  lower: number;
  upper: number;
}

export function getRegionSyntheticSlope(regionId: RegionId): number {
  return REGION_BASELINES[regionId].slopeMmPerYr;
}

/**
 * Generates deterministic synthetic monthly observations (1998-01 through 2025-12 by default)
 * using mulberry32 seeded PRNG, with ~3% missing months to test gap logic.
 */
export function buildMockPreparedMonthly(
  regionId: RegionId = "sahel",
  startYear: number = ANALYSIS_PERIOD.startYear,
  endYear: number = ANALYSIS_PERIOD.endYear
): PreparedData {
  const dataset = findDatasetOrThrow("gpm-imerg");
  const cfg = REGION_BASELINES[regionId];
  const clampedStart = Math.max(ANALYSIS_PERIOD.startYear, startYear);
  const clampedEnd = Math.min(ANALYSIS_PERIOD.endYear, endYear);
  const rng = createSeededRng(`prepared-monthly-${regionId}-${cfg.seedOffset}`);

  const observations: PreparedObservation[] = [];
  let missingCount = 0;

  for (let year = clampedStart; year <= clampedEnd; year += 1) {
    const t = year - ANALYSIS_PERIOD.startYear;
    const annualExpected = cfg.baseMm + cfg.slopeMmPerYr * t;

    for (let month = 1; month <= 12; month += 1) {
      const mm = String(month).padStart(2, "0");
      const date = `${year}-${mm}-01`;
      const seasonalWeight = MONTHLY_SEASONAL_WEIGHTS[month - 1] ?? 0.05;
      const climatology = cfg.baseMm * seasonalWeight;
      const expected = Math.max(0.4, annualExpected * seasonalWeight);

      const isMissing = rng.next() < MOCK_MISSING_MONTH_RATE;
      const noise = rng.centeredNoise(Math.max(1.2, expected * 0.22));

      if (isMissing) {
        missingCount += 1;
        observations.push({
          date,
          value: null,
          anomaly: null,
          missing: true,
        });
      } else {
        const value = Number(Math.max(0, expected + noise).toFixed(1));
        const anomaly = Number((value - climatology).toFixed(1));
        observations.push({
          date,
          value,
          anomaly,
          missing: false,
        });
      }
    }
  }

  return {
    id: `prep-monthly-${regionId}-${clampedStart}-${clampedEnd}`,
    dataset_id: dataset.id,
    region_id: regionId,
    time_resolution: "monthly",
    observations,
    missing_count: missingCount,
    qc_status: "synthetic_gap_checked",
    actual_period: {
      start: `${clampedStart}-01-01`,
      end: `${clampedEnd}-12-01`,
    },
    provenance: {
      dataset_id: dataset.id,
      dataset_name: dataset.name,
      version: dataset.version,
      agency: dataset.agency,
      variable: "precipitation",
      unit: "mm/month",
      region_id: regionId,
      period: { start_year: clampedStart, end_year: clampedEnd },
      time_resolution: "monthly",
      method: "Deterministic synthetic monthly fixture (mulberry32 seeded)",
      quality_control: "Synthetic ~3% missing-month mask applied for UI gap testing",
      limitations: [
        `${SUBREGION_CAVEAT}.`,
        "Synthetic illustrative fixture values; not NASA or ESA science output.",
      ],
      status: dataset.status,
      is_illustrative: true,
    },
  };
}

/**
 * Generates deterministic synthetic JJAS seasonal series using mulberry32 seeded PRNG.
 */
export function generateSyntheticSeasonalSeries(
  regionId: RegionId,
  startYear: number,
  endYear: number,
  flatTrend = false
): SeasonalSeriesPoint[] {
  const cfg = REGION_BASELINES[regionId];
  const clampedStart = Math.max(ANALYSIS_PERIOD.startYear, startYear);
  const clampedEnd = Math.min(ANALYSIS_PERIOD.endYear, endYear);
  const effectiveSlope = flatTrend ? -0.18 : cfg.slopeMmPerYr;
  const rng = createSeededRng(
    `prepared-seasonal-${regionId}-${flatTrend ? "flat" : "trend"}-${cfg.seedOffset}`
  );

  const points: SeasonalSeriesPoint[] = [];
  for (let year = ANALYSIS_PERIOD.startYear; year <= ANALYSIS_PERIOD.endYear; year += 1) {
    const t = year - ANALYSIS_PERIOD.startYear;
    const periodic = Math.sin(t * 0.72 + cfg.seedOffset * 0.01) * (cfg.amplitude * 0.55);
    const noise = rng.centeredNoise(cfg.amplitude * 0.75);
    const trendValue = Number((cfg.baseMm + effectiveSlope * t).toFixed(1));
    const value = Number(Math.max(40, trendValue + periodic + noise).toFixed(1));
    const margin = Number((16.5 + t * 0.24).toFixed(1));

    if (year >= clampedStart && year <= clampedEnd) {
      points.push({
        date: `${year}-09-30`,
        year,
        value,
        trendValue,
        lower: Number((trendValue - margin).toFixed(1)),
        upper: Number((trendValue + margin).toFixed(1)),
      });
    }
  }
  return points;
}

/**
 * Builds a schema-valid JJAS seasonal PreparedData record for the given region and period.
 */
export function buildMockPreparedSeasonal(
  regionId: RegionId = "sahel",
  startYear: number = ANALYSIS_PERIOD.startYear,
  endYear: number = ANALYSIS_PERIOD.endYear
): PreparedData {
  const dataset = findDatasetOrThrow("gpm-imerg");
  const clampedStart = Math.max(ANALYSIS_PERIOD.startYear, startYear);
  const clampedEnd = Math.min(ANALYSIS_PERIOD.endYear, endYear);
  const seasonalPoints = generateSyntheticSeasonalSeries(regionId, clampedStart, clampedEnd, false);
  const meanVal =
    seasonalPoints.reduce((acc, pt) => acc + pt.value, 0) / Math.max(1, seasonalPoints.length);

  const observations: PreparedObservation[] = seasonalPoints.map((pt) => ({
    date: pt.date,
    value: pt.value,
    anomaly: Number((pt.value - meanVal).toFixed(1)),
    missing: false,
  }));

  return {
    id: `prep-seasonal-${regionId}-${clampedStart}-${clampedEnd}`,
    dataset_id: dataset.id,
    region_id: regionId,
    time_resolution: "seasonal",
    observations,
    missing_count: 0,
    qc_status: "synthetic_jjas_complete",
    actual_period: {
      start: `${clampedStart}-06-01`,
      end: `${clampedEnd}-09-30`,
    },
    provenance: {
      dataset_id: dataset.id,
      dataset_name: dataset.name,
      version: dataset.version,
      agency: dataset.agency,
      variable: "precipitation",
      unit: "mm/season",
      region_id: regionId,
      period: { start_year: clampedStart, end_year: clampedEnd },
      time_resolution: "seasonal",
      method: "JJAS seasonal aggregation (mulberry32 deterministic synthetic fixture)",
      quality_control: "Seasonal completeness checked across June–September",
      limitations: [
        `${SUBREGION_CAVEAT}.`,
        "Synthetic illustrative fixture values; not NASA or ESA science output.",
      ],
      status: dataset.status,
      is_illustrative: true,
    },
  };
}

export const MOCK_PREPARED_MONTHLY: PreparedData = buildMockPreparedMonthly("sahel", 1998, 2025);
export const MOCK_PREPARED_SEASONAL: PreparedData = buildMockPreparedSeasonal("sahel", 1998, 2025);
