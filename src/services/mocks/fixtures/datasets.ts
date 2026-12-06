/*
 * ILLUSTRATIVE MOCK DATA. NOT NASA OR ESA OUTPUT. Values are synthetic and exist only to test the interface.
 */

import type { Dataset } from "@/types/api";

export const MOCK_DATASETS: Dataset[] = [
  {
    id: "gpm-imerg",
    name: "GPM IMERG Final V07",
    version: "V07 (to verify)",
    agency: "NASA GES DISC / Earthdata",
    status: "verified",
    variables: ["precipitation"],
    temporal_coverage: { start: 1998, end: 2025 },
    spatial_coverage: "Full study area (10°N–20°N, 18°W–20°E)",
    time_resolutions: ["seasonal", "monthly"],
    role: "core",
    notes:
      "Primary JJAS seasonal and monthly precipitation fixture across 1998–2025 (status is a mock setting).",
  },
  {
    id: "merra-2",
    name: "MERRA-2",
    version: "[version to verify]",
    agency: "NASA GES DISC / Earthdata",
    status: "verified",
    variables: ["tqv_total_column_water_vapour", "moisture_flux_850hpa"],
    temporal_coverage: { start: 1998, end: 2025 },
    spatial_coverage: "Full study area (10°N–20°N, 18°W–20°E)",
    time_resolutions: ["seasonal", "monthly"],
    role: "supporting",
    notes:
      "Atmospheric reanalysis fields supporting total-column water vapour co-variability checks (status is a mock setting).",
  },
  {
    id: "modis-aod",
    name: "MODIS Terra/Aqua L3",
    version: "[version to verify]",
    agency: "NASA Earthdata",
    status: "candidate",
    variables: ["dust_aod_550nm"],
    temporal_coverage: { start: 2000, end: 2025 },
    spatial_coverage: "Full study area (10°N–20°N, 18°W–20°E)",
    time_resolutions: ["seasonal", "monthly"],
    role: "supporting",
    notes:
      "Candidate aerosol optical depth fixture pending verification before gridded dust evaluation (status is a mock setting).",
  },
  {
    id: "earthcare-atlid",
    name: "EarthCARE CPR/ATLID",
    version: "[version to verify]",
    agency: "ESA / JAXA",
    status: "candidate",
    variables: ["extinction_coefficient_355nm"],
    temporal_coverage: { start: 2024, end: 2025 },
    spatial_coverage: "Along-track vertical curtain overpass (14.65°N, 2.12°E)",
    time_resolutions: ["daily"],
    role: "extension",
    notes:
      "Present-day (2024–2025) vertical cloud-aerosol overpass fixture; cannot establish a 1998–2025 trend (status is a mock setting).",
  },
];

export const MOCK_DATASETS_NOT_VERIFIED: Dataset[] = MOCK_DATASETS.map((dataset) =>
  dataset.id === "gpm-imerg"
    ? {
        ...dataset,
        status: "candidate",
      }
    : dataset
);

export function findDatasetOrThrow(id: string): Dataset {
  const found = MOCK_DATASETS.find((d) => d.id === id);
  if (!found) {
    throw new Error(`Dataset ${id} missing from MOCK_DATASETS`);
  }
  return found;
}
