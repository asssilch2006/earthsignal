/*
 * ILLUSTRATIVE MOCK DATA. NOT NASA OR ESA OUTPUT. Values are synthetic and exist only to test the interface.
 */

import { ANALYSIS_PERIOD, type RegionId } from "@/lib/constants";
import type { Region, RegionalAnalysisResponse } from "@/types/api";
import { buildMockTrendResult } from "./trend";

/**
 * Four provisional Region records covering 10°N–20°N, 18°W–20°E.
 * Western, Central, and Eastern subregions are equal-longitude thirds (illustrative split).
 */
export const MOCK_REGIONS: Region[] = [
  {
    id: "sahel",
    label: "Full study area",
    bounds: { lat_min: 10, lat_max: 20, lon_min: -18, lon_max: 20 },
    provisional: true,
    geometry_note: "illustrative split",
  },
  {
    id: "western",
    label: "Western Sahel",
    bounds: { lat_min: 10, lat_max: 20, lon_min: -18, lon_max: -5.33 },
    provisional: true,
    geometry_note: "illustrative split",
  },
  {
    id: "central",
    label: "Central Sahel",
    bounds: { lat_min: 10, lat_max: 20, lon_min: -5.33, lon_max: 7.33 },
    provisional: true,
    geometry_note: "illustrative split",
  },
  {
    id: "eastern",
    label: "Eastern Sahel",
    bounds: { lat_min: 10, lat_max: 20, lon_min: 7.33, lon_max: 20 },
    provisional: true,
    geometry_note: "illustrative split",
  },
];

function parsePeriodFromAnalysisId(analysisId: string): {
  startYear: number;
  endYear: number;
} {
  const match = /^ana-(?:sahel|western|central|eastern)-(\d{4})-(\d{4})$/.exec(analysisId);
  if (match) {
    const startYear = Math.max(ANALYSIS_PERIOD.startYear, Number.parseInt(match[1]!, 10));
    const endYear = Math.min(ANALYSIS_PERIOD.endYear, Number.parseInt(match[2]!, 10));
    if (endYear >= startYear) {
      return { startYear, endYear };
    }
  }
  return {
    startYear: ANALYSIS_PERIOD.startYear,
    endYear: ANALYSIS_PERIOD.endYear,
  };
}

export function buildMockRegionalComparison(
  analysisId: string,
  regionIds: RegionId[],
  options?: {
    partialFailure?: boolean;
    failedRegionId?: RegionId;
    nonSignificant?: boolean;
  }
): RegionalAnalysisResponse {
  const partialFailure = options?.partialFailure ?? false;
  const failedRegionId = options?.failedRegionId ?? "central";
  const nonSignificant = options?.nonSignificant ?? false;
  const { startYear, endYear } = parsePeriodFromAnalysisId(analysisId);

  return {
    results: regionIds.map((regionId) => {
      if (partialFailure && regionId === failedRegionId) {
        const regionLabel =
          MOCK_REGIONS.find((r) => r.id === regionId)?.label ?? regionId;
        return {
          region_id: regionId,
          error: {
            code: "INSUFFICIENT_OBSERVATIONS",
            message: `Too few valid observations for reliable comparison in ${regionLabel}.`,
            retryable: false,
            details: { http_status: 422 },
          },
        };
      }
      return buildMockTrendResult(regionId, startYear, endYear, {
        analysisId,
        nonSignificant,
      });
    }),
  };
}
