/*
 * ILLUSTRATIVE MOCK DATA. NOT NASA OR ESA OUTPUT. Values are synthetic and exist only to test the interface.
 */

import { ANALYSIS_PERIOD } from "@/lib/constants";
import type { Investigation } from "@/types/api";
import { generateSyntheticSeasonalSeries, getRegionSyntheticSlope } from "./prepared";

const previewPoints = generateSyntheticSeasonalSeries(
  "sahel",
  ANALYSIS_PERIOD.startYear,
  ANALYSIS_PERIOD.endYear
).map((pt) => ({ year: pt.year, value: pt.value }));

export const MOCK_FEATURED_INVESTIGATION: Investigation = {
  id: "inv-sahel-jjas-1998-2025",
  name: "Sahel JJAS Wet-Season Precipitation & Atmospheric Co-Variability",
  region_id: "sahel",
  variable: "precipitation",
  period: {
    start_year: ANALYSIS_PERIOD.startYear,
    end_year: ANALYSIS_PERIOD.endYear,
  },
  season: { start_month: 6, end_month: 9 },
  is_featured: true,
  preview_summary:
    "Synthetic illustrative 28-season JJAS precipitation series across the Sahel study area (1998–2025, June–September) generated deterministically for interface testing.",
  preview_slope: getRegionSyntheticSlope("sahel"),
  preview_p_value: 0.0114,
  preview_series: previewPoints,
  is_illustrative: true,
};
