/*
 * ILLUSTRATIVE MOCK DATA. NOT NASA OR ESA OUTPUT. Values are synthetic and exist only to test the interface.
 */

import { ANALYSIS_PERIOD, type MechanismSlug, type RegionId } from "@/lib/constants";
import type { DatasetStatus, EvidenceGridCell, EvidenceResult } from "@/types/api";
import { createSeededRng } from "../prng";
import { findDatasetOrThrow } from "./datasets";
import { generateSyntheticSeasonalSeries } from "./prepared";

export interface MockEvidenceOptions {
  nonSignificant?: boolean;
  contrasting?: boolean;
  /** Used ONLY when the dust dataset is explicitly verified. */
  dustVerified?: boolean;
}

export interface MockEarthcareOptions {
  /** Override dataset status only for isolated unit tests inspecting verified rendering. */
  statusOverride?: DatasetStatus;
}

function parseAnalysisContext(analysisId: string): {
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

function buildSyntheticDustGrid(regionId: RegionId): EvidenceGridCell[] {
  const rng = createSeededRng(`dust-grid-${regionId}`);
  const lats = [11.5, 14.0, 16.5, 19.0];
  const lons =
    regionId === "western"
      ? [-16, -12, -8]
      : regionId === "central"
        ? [-3, 1, 5]
        : regionId === "eastern"
          ? [9, 13, 17]
          : [-15, -9, -3, 3, 9, 15];

  const cells: EvidenceGridCell[] = [];
  for (const lat of lats) {
    for (const lon of lons) {
      const latGradient = (lat - 10) * 0.025;
      const value = Number(Math.max(0.08, 0.24 + latGradient + rng.centeredNoise(0.09)).toFixed(3));
      cells.push({ lat, lon, value });
    }
  }
  return cells;
}

export function buildMockEvidence(
  analysisId: string,
  mechanismId: MechanismSlug,
  options: MockEvidenceOptions = {}
): EvidenceResult {
  const { regionId, startYear, endYear } = parseAnalysisContext(analysisId);
  const nonSignificant = options.nonSignificant === true;
  const contrasting = options.contrasting === true;
  const dustVerified = options.dustVerified === true;
  const rainSeries = generateSyntheticSeasonalSeries(regionId, startYear, endYear);
  const rng = createSeededRng(`evidence-${mechanismId}-${regionId}`);

  if (mechanismId === "moisture") {
    const dataset = findDatasetOrThrow("merra-2");
    const regionOffset =
      regionId === "western"
        ? -0.04
        : regionId === "central"
          ? 0.05
          : regionId === "eastern"
            ? -0.02
            : 0;
    const slopePerDecade = nonSignificant
      ? 0.07
      : contrasting
        ? -0.31
        : Number((0.42 + regionOffset).toFixed(2));
    const pValue = nonSignificant ? 0.412 : 0.0012;
    const relationship = nonSignificant ? 0.14 : contrasting ? -0.52 : 0.68;

    return {
      id: `ev-${analysisId}-moisture`,
      analysis_id: analysisId,
      mechanism_id: "moisture",
      kind: "time_series",
      variable: "Total-column water vapour (TQV)",
      unit: "kg/m²",
      dataset_id: dataset.id,
      comparison: {
        rainfall_metric: "JJAS seasonal precipitation (mm/season)",
        relationship,
        statistic_p: pValue,
        lag_years: 0,
        overlap: { start: startYear, end: endYear },
      },
      observation_trend: {
        label: "Total-column water vapour (TQV) trend",
        value: slopePerDecade,
        unit: "kg/m²",
        per_label: "per decade",
        dataset_short: "MERRA-2",
        p_value: pValue,
        significant: !nonSignificant,
      },
      evidence_status: nonSignificant ? "unclear" : contrasting ? "contrasting" : "supporting",
      summary: nonSignificant
        ? `No statistically significant TQV trend detected across ${startYear}–${endYear} (p = ${pValue.toFixed(3)}).`
        : `Synthetic illustrative MERRA-2 total-column water vapour (TQV) series across ${startYear}–${endYear}.`,
      series: rainSeries.map((pt, idx) => ({
        date: pt.date,
        year: pt.year,
        value: Number(
          (34.2 + idx * (nonSignificant ? 0.01 : 0.042) + rng.centeredNoise(0.65)).toFixed(2)
        ),
        secondary_value: pt.value,
      })),
      profile: null,
      grid: null,
      overpass: null,
      limitations: [
        "MERRA-2 is a reanalysis, not a direct measurement. Results describe statistical association.",
        "Seasonal averaging smooths sub-weekly synoptic monsoon surges.",
      ],
      provenance: {
        dataset_id: dataset.id,
        dataset_name: dataset.name,
        version: dataset.version,
        agency: dataset.agency,
        variable: "tqv_total_column_water_vapour",
        unit: "kg/m²",
        region_id: regionId,
        period: { start_year: startYear, end_year: endYear },
        time_resolution: "seasonal",
        method: "Modified Mann–Kendall + Spearman co-variability against JJAS precipitation",
        quality_control: "Seasonal reanalysis anomaly screening",
        limitations: [
          "MERRA-2 is a reanalysis, not a direct measurement. Results describe statistical association.",
        ],
        status: dataset.status,
        is_illustrative: true,
      },
    };
  }

  if (mechanismId === "convection") {
    const dataset = findDatasetOrThrow("gpm-imerg");
    const slopePerDecade = nonSignificant ? 0.03 : contrasting ? -0.14 : 0.18;
    const pValue = nonSignificant ? 0.365 : 0.0041;
    const relationship = nonSignificant ? 0.16 : contrasting ? -0.46 : 0.59;

    return {
      id: `ev-${analysisId}-convection`,
      analysis_id: analysisId,
      mechanism_id: "convection",
      kind: "time_series",
      variable: "Organized Mesoscale Convective Index",
      unit: "index",
      dataset_id: dataset.id,
      comparison: {
        rainfall_metric: "JJAS seasonal precipitation (mm/season)",
        relationship,
        statistic_p: pValue,
        lag_years: 0,
        overlap: { start: startYear, end: endYear },
      },
      observation_trend: {
        label: "Organized convective core index trend",
        value: slopePerDecade,
        unit: "index units",
        per_label: "per decade",
        dataset_short: "GPM IMERG",
        p_value: pValue,
        significant: !nonSignificant,
      },
      evidence_status: nonSignificant ? "unclear" : contrasting ? "contrasting" : "supporting",
      summary: nonSignificant
        ? `No statistically significant convective index trend detected across ${startYear}–${endYear} (p = ${pValue.toFixed(3)}).`
        : `Synthetic illustrative convective core index series across ${startYear}–${endYear}.`,
      series: rainSeries.map((pt, idx) => ({
        date: pt.date,
        year: pt.year,
        value: Number(
          (0.42 + idx * (nonSignificant ? 0.003 : 0.018) + rng.centeredNoise(0.14)).toFixed(2)
        ),
        secondary_value: pt.value,
      })),
      profile: null,
      grid: null,
      overpass: null,
      limitations: [
        "Verified daily intensity indices (Rx1day, SDII) are still pending daily gridded ingestion.",
        "Cross-sensor calibration differences around 2014 introduce uncertainty. Results describe statistical association.",
      ],
      provenance: {
        dataset_id: dataset.id,
        dataset_name: dataset.name,
        version: dataset.version,
        agency: dataset.agency,
        variable: "convective_index",
        unit: "index",
        region_id: regionId,
        period: { start_year: startYear, end_year: endYear },
        time_resolution: "seasonal",
        method: "Modified Mann–Kendall + Spearman co-variability against JJAS precipitation",
        quality_control: "2014 TRMM-to-GPM cross-era flagging applied",
        limitations: ["Cross-sensor calibration differences pre- and post-2014."],
        status: dataset.status,
        is_illustrative: true,
      },
    };
  }

  // Dust mechanism: uses gridded variant ONLY when dust dataset status is explicitly "verified".
  const dustDataset = findDatasetOrThrow("modis-aod");
  const isDustDatasetVerified = dustVerified || dustDataset.status === "verified";

  if (isDustDatasetVerified) {
    const pValue = nonSignificant ? 0.318 : 0.029;
    const relationship = nonSignificant ? -0.11 : -0.48;
    const slopePerDecade = nonSignificant ? 0.008 : 0.036;

    return {
      id: `ev-${analysisId}-dust-gridded`,
      analysis_id: analysisId,
      mechanism_id: "dust",
      kind: "gridded",
      variable: "Dust Aerosol Optical Depth (550 nm)",
      unit: "unitless",
      dataset_id: dustDataset.id,
      comparison: {
        rainfall_metric: "JJAS seasonal precipitation (mm/season)",
        relationship,
        statistic_p: pValue,
        lag_years: 0,
        overlap: { start: Math.max(2000, startYear), end: endYear },
      },
      observation_trend: {
        label: "Dust aerosol optical depth (550 nm) trend",
        value: slopePerDecade,
        unit: "unitless",
        per_label: "per decade",
        dataset_short: "MODIS Terra/Aqua L3",
        p_value: pValue,
        significant: !nonSignificant,
      },
      evidence_status: nonSignificant ? "unclear" : "supporting",
      summary: `Synthetic illustrative gridded MODIS Terra/Aqua L3 dust optical depth field across ${Math.max(2000, startYear)}–${endYear} (active only when dust dataset is verified).`,
      series: null,
      profile: null,
      grid: buildSyntheticDustGrid(regionId),
      overpass: null,
      limitations: [
        "Coverage starts in 2000 rather than 1998. Results describe statistical association.",
        "Bright desert surfaces introduce optical depth retrieval uncertainty.",
      ],
      provenance: {
        dataset_id: dustDataset.id,
        dataset_name: dustDataset.name,
        version: dustDataset.version,
        agency: dustDataset.agency,
        variable: "dust_aod_550nm",
        unit: "unitless",
        region_id: regionId,
        period: { start_year: Math.max(2000, startYear), end_year: endYear },
        time_resolution: "seasonal",
        method: "Gridded seasonal dust optical depth composite + Spearman co-variability",
        quality_control: "Synthetic verified gridded variant",
        limitations: ["MODIS coverage starts in 2000 rather than 1998."],
        status: "verified",
        is_illustrative: true,
      },
    };
  }

  // Default success scenario: MODIS Terra/Aqua L3 is "candidate" -> time_series, uncomputed comparison.
  return {
    id: `ev-${analysisId}-dust`,
    analysis_id: analysisId,
    mechanism_id: "dust",
    kind: "time_series",
    variable: "Dust Aerosol Optical Depth (550 nm)",
    unit: "unitless",
    dataset_id: dustDataset.id,
    comparison: {
      rainfall_metric: "JJAS seasonal precipitation (mm/season)",
      relationship: null,
      statistic_p: null,
      overlap: { start: Math.max(2000, startYear), end: endYear },
    },
    observation_trend: {
      label: "Dust aerosol optical depth (550 nm) trend",
      value: null,
      unit: "unitless",
      per_label: "per decade",
      dataset_short: "MODIS Terra/Aqua L3",
      p_value: null,
      significant: null,
    },
    evidence_status: "unclear",
    summary:
      "Comparison has not yet been computed because the MODIS Terra/Aqua L3 dust aerosol dataset remains a candidate record pending verification.",
    series: null,
    profile: null,
    grid: null,
    overpass: null,
    limitations: [
      "Candidate dataset: provenance status is Candidate until multi-decadal sensor drift screening is verified.",
      "Coverage starts in 2000 rather than 1998. Results describe statistical association.",
    ],
    provenance: {
      dataset_id: dustDataset.id,
      dataset_name: dustDataset.name,
      version: dustDataset.version,
      agency: dustDataset.agency,
      variable: "dust_aod_550nm",
      unit: "unitless",
      region_id: regionId,
      period: { start_year: Math.max(2000, startYear), end_year: endYear },
      time_resolution: "seasonal",
      method: "Candidate dataset awaiting verification before gridded dust evaluation",
      quality_control: "Pending verification",
      limitations: ["Candidate dataset not yet verified."],
      status: dustDataset.status,
      is_illustrative: true,
    },
  };
}

export function buildMockEarthcareProfile(
  analysisId: string,
  options: MockEarthcareOptions = {}
): EvidenceResult {
  const { regionId } = parseAnalysisContext(analysisId);
  const dataset = findDatasetOrThrow("earthcare-atlid");
  const effectiveStatus = options.statusOverride ?? dataset.status;
  const rng = createSeededRng(`earthcare-${regionId}`);

  const regionLocations: Record<RegionId, { location: string; lat: number; lon: number }> = {
    sahel: { location: "Central Sahel (14.65°N, 2.12°E)", lat: 14.65, lon: 2.12 },
    western: { location: "Western Sahel (14.90°N, 12.40°W)", lat: 14.9, lon: -12.4 },
    central: { location: "Central Sahel (14.65°N, 2.12°E)", lat: 14.65, lon: 2.12 },
    eastern: { location: "Eastern Sahel (13.80°N, 16.25°E)", lat: 13.8, lon: 16.25 },
  };
  const loc = regionLocations[regionId];

  const baseProfile = [
    { altitude_km: 1.0, base: 0.088, time_utc: "13:41:10" },
    { altitude_km: 2.0, base: 0.134, time_utc: "13:41:25" },
    { altitude_km: 3.0, base: 0.168, time_utc: "13:41:40" },
    { altitude_km: 4.0, base: 0.112, time_utc: "13:41:55" },
    { altitude_km: 6.0, base: 0.044, time_utc: "13:42:10" },
    { altitude_km: 8.0, base: 0.036, time_utc: "13:42:25" },
    { altitude_km: 10.0, base: 0.095, time_utc: "13:42:40" },
    { altitude_km: 12.0, base: 0.072, time_utc: "13:42:55" },
  ];

  return {
    id: `ev-${analysisId}-earthcare`,
    analysis_id: analysisId,
    mechanism_id: null,
    kind: "vertical_profile",
    variable: "355 nm Aerosol/Cloud Extinction Coefficient",
    unit: "km⁻¹",
    dataset_id: dataset.id,
    comparison: {
      rainfall_metric: "JJAS seasonal precipitation (mm/season)",
      relationship: null,
      statistic_p: null,
      overlap: { start: 2024, end: 2025 },
    },
    evidence_status: "unclear",
    summary: `Present-day (2024–2025) synthetic illustrative ESA/JAXA EarthCARE CPR/ATLID vertical profile over ${loc.location} showing lower-tropospheric dust layering near 3.2 km and convective cloud echo tops near 11.4 km.`,
    series: null,
    profile: baseProfile.map((row) => ({
      altitude_km: row.altitude_km,
      value: Number(Math.max(0.01, row.base + rng.centeredNoise(0.008)).toFixed(3)),
      time_utc: row.time_utc,
    })),
    grid: null,
    overpass: {
      date: "2025-08-14",
      lat: loc.lat,
      lon: loc.lon,
      location: loc.location,
      echo_top_km: 11.4,
      echo_top_unit: "km",
      doppler_velocity_ms: -2.6,
      doppler_velocity_unit: "m/s",
      dust_layer_km: 3.2,
      dust_layer_unit: "km",
    },
    limitations: [
      "EarthCARE describes present conditions only. It cannot establish a multi-decadal trend (1998–2025).",
      "Synthetic illustrative single-curtain vertical profile snapshot; dataset status is candidate in success mock.",
    ],
    provenance: {
      dataset_id: dataset.id,
      dataset_name: dataset.name,
      version: dataset.version,
      agency: dataset.agency,
      variable: "extinction_coefficient_355nm",
      unit: "km⁻¹",
      region_id: regionId,
      period: { start_year: 2024, end_year: 2025 },
      time_resolution: "overpass",
      method: "Along-track CPR/ATLID vertical extinction curtain retrieval",
      quality_control: "Candidate overpass fixture awaiting sample-file verification",
      limitations: ["Present-day 2024–2025 case study only."],
      status: effectiveStatus,
      is_illustrative: true,
    },
  };
}

export const MOCK_EVIDENCE_MOISTURE: EvidenceResult = buildMockEvidence(
  "ana-sahel-1998-2025",
  "moisture"
);
export const MOCK_EVIDENCE_CONVECTION: EvidenceResult = buildMockEvidence(
  "ana-sahel-1998-2025",
  "convection"
);
export const MOCK_EVIDENCE_DUST: EvidenceResult = buildMockEvidence("ana-sahel-1998-2025", "dust");
export const MOCK_EVIDENCE_DUST_GRIDDED: EvidenceResult = buildMockEvidence(
  "ana-sahel-1998-2025",
  "dust",
  { dustVerified: true }
);
export const MOCK_EVIDENCE_EARTHCARE: EvidenceResult =
  buildMockEarthcareProfile("ana-sahel-1998-2025");
