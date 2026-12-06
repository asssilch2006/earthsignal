export const ANALYSIS_PERIOD = {
  startYear: 1998,
  endYear: 2025,
  seasonLabel: "JJAS (June–September)",
} as const;

export type RegionId = "sahel" | "western" | "central" | "eastern";
export type MechanismSlug = "moisture" | "convection" | "dust";
export type VariableId =
  | "precipitation"
  | "temperature"
  | "humidity"
  | "wind"
  | "aod"
  | "ndvi";

export const REGION_LABELS: Record<RegionId, string> = {
  sahel: "Full study area",
  western: "Western Sahel",
  central: "Central Sahel",
  eastern: "Eastern Sahel",
};

export const SUBREGION_IDS: ReadonlyArray<Exclude<RegionId, "sahel">> = [
  "western",
  "central",
  "eastern",
];

export const SUBREGION_CAVEAT = "Provisional subregion split (not validated)";

export const TAB_LABELS = {
  trend: "Trend Explorer",
  atmosphere: "Atmospheric Investigator",
  regional: "Regional Comparison",
} as const;

export const VARIABLE_OPTIONS: Array<{
  id: VariableId;
  label: string;
  unit: string;
  enabled: boolean;
  disabledReason?: string;
}> = [
  { id: "precipitation", label: "Precipitation", unit: "mm/season", enabled: true },
  {
    id: "temperature",
    label: "Temperature",
    unit: "°C",
    enabled: false,
    disabledReason: "Not available in MVP; requires verified surface temperature series.",
  },
  {
    id: "humidity",
    label: "Specific Humidity",
    unit: "g/kg",
    enabled: false,
    disabledReason: "Evaluated in Atmospheric Investigator as a co-variability mechanism.",
  },
  {
    id: "wind",
    label: "850 hPa Wind",
    unit: "m/s",
    enabled: false,
    disabledReason: "Not available in MVP regional trend endpoint.",
  },
  {
    id: "aod",
    label: "Aerosol Optical Depth",
    unit: "unitless",
    enabled: false,
    disabledReason: "Candidate dataset not yet verified for multi-decadal trend scoring.",
  },
  {
    id: "ndvi",
    label: "Vegetation Index (NDVI)",
    unit: "index",
    enabled: false,
    disabledReason: "Not available in MVP trend comparison.",
  },
];

export const NON_SIGNIFICANT_MESSAGE =
  "No statistically significant monotonic trend detected. This does not prove that no change occurred.";

export const MECHANISM_TABS: Array<{
  slug: MechanismSlug;
  label: string;
  shortLabel: string;
}> = [
  { slug: "moisture", label: "Low-Level Atmospheric Moisture Flux", shortLabel: "Moisture" },
  { slug: "convection", label: "Organized Mesoscale Convection", shortLabel: "Convection" },
  {
    slug: "dust",
    label: "Dust–radiation interaction (candidate mechanism)",
    shortLabel: "Dust",
  },
];

export interface GlossaryItem {
  term: string;
  plainExplanation: string;
}

export const GLOSSARY_ITEMS: GlossaryItem[] = [
  {
    term: "Modified Mann–Kendall test",
    plainExplanation:
      "A non-parametric rank test that checks whether values tend to rise or fall over time while adjusting for year-to-year autocorrelation (Hamed & Rao, 1998).",
  },
  {
    term: "Theil–Sen slope",
    plainExplanation:
      "The median rate of change calculated across every pair of years in the window. It resists distortion from single extreme wet or dry seasons.",
  },
  {
    term: "p-value",
    plainExplanation:
      "How compatible the observed sequence is with a null hypothesis of no monotonic trend. A value below 0.05 is treated as statistically significant; a higher value does not prove absence of change.",
  },
  {
    term: "Spearman rank correlation (ρ)",
    plainExplanation:
      "Measures how consistently two variables move together in the same or opposite order across years without assuming a straight-line relationship.",
  },
  {
    term: "2014 TRMM → GPM transition",
    plainExplanation:
      "In 2014, Earth-observation precipitation transitioned from the TRMM sensor era to GPM IMERG. EarthSignal marks 2014 explicitly so cross-sensor differences stay transparent.",
  },
  {
    term: "Provisional subregion split",
    plainExplanation:
      "Western, Central, and Eastern Sahel boundaries are exploratory geographic splits awaiting domain-expert validation.",
  },
];

export const ATTRIBUTION_FOOTER =
  "NASA Space Apps Challenge 2026 · Data: NASA Earthdata, NASA GES DISC, NASA GIBS. EarthCARE: ESA/JAXA.";
