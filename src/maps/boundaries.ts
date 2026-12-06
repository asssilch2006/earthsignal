import type { StyleSpecification } from "maplibre-gl";
import { REGION_LABELS, type RegionId } from "@/lib/constants";

/**
 * Exact Cloud Brief study boundary label (non-negotiable).
 */
export const STUDY_BOX_LABEL = "Provisional study boundary" as const;

/**
 * Exact illustrative subregion split disclaimer required on every GeoJSON feature and map legend.
 */
export const SUBREGION_ILLUSTRATIVE_LABEL =
  "Illustrative subregion split: not scientifically validated" as const;

/**
 * Exact geographic context summary string.
 */
export const GEOGRAPHIC_CONTEXT_TEXT =
  "Geographic context: African Sahel, 10°N–20°N, 18°W–20°E, Sahel belt south of the Sahara" as const;

/**
 * Bioluminescence color-blind-safe chart trio mapped to the three illustrative subregions.
 */
export const SUBREGION_COLORS: Record<Exclude<RegionId, "sahel">, string> = {
  western: "#00B8FF",
  central: "#FFD166",
  eastern: "#F2F5F7",
};

export const STUDY_BOX_COLOR = "#00B8FF" as const;

export const SAHEL_INITIAL_VIEW_STATE = {
  longitude: 1,
  latitude: 15,
  zoom: 3.1,
} as const;

export interface RegionBoundary {
  id: RegionId;
  /** Human-readable region name used in text panels and map plates. */
  name: string;
  /** Keyboard selector button label beside the map ("Entire Sahel" for full study box). */
  buttonLabel: string;
  /** Feature-level label required by GeoJSON contract. */
  featureLabel: string;
  provisional: true;
  color: string;
  bounds: [west: number, south: number, east: number, north: number];
  center: [lon: number, lat: number];
}

// Cloud Brief study box: 10°N–20°N, 18°W–20°E (38° longitude span).
// Equal-longitude thirds: -18 -> -5.3333 -> 7.3333 -> 20.
const LON_MIN = -18;
const LON_MAX = 20;
const THIRD_SPAN = (LON_MAX - LON_MIN) / 3;
const SPLIT_1 = Number((LON_MIN + THIRD_SPAN).toFixed(4)); // -5.3333
const SPLIT_2 = Number((LON_MIN + THIRD_SPAN * 2).toFixed(4)); // 7.3333

export const REGION_BOUNDARIES: Record<RegionId, RegionBoundary> = {
  sahel: {
    id: "sahel",
    name: REGION_LABELS.sahel,
    buttonLabel: "Entire Sahel",
    featureLabel: STUDY_BOX_LABEL,
    provisional: true,
    color: STUDY_BOX_COLOR,
    bounds: [LON_MIN, 10, LON_MAX, 20],
    center: [1, 15],
  },
  western: {
    id: "western",
    name: REGION_LABELS.western,
    buttonLabel: REGION_LABELS.western,
    featureLabel: SUBREGION_ILLUSTRATIVE_LABEL,
    provisional: true,
    color: SUBREGION_COLORS.western,
    bounds: [LON_MIN, 10, SPLIT_1, 20],
    center: [Number(((LON_MIN + SPLIT_1) / 2).toFixed(4)), 15],
  },
  central: {
    id: "central",
    name: REGION_LABELS.central,
    buttonLabel: REGION_LABELS.central,
    featureLabel: SUBREGION_ILLUSTRATIVE_LABEL,
    provisional: true,
    color: SUBREGION_COLORS.central,
    bounds: [SPLIT_1, 10, SPLIT_2, 20],
    center: [Number(((SPLIT_1 + SPLIT_2) / 2).toFixed(4)), 15],
  },
  eastern: {
    id: "eastern",
    name: REGION_LABELS.eastern,
    buttonLabel: REGION_LABELS.eastern,
    featureLabel: SUBREGION_ILLUSTRATIVE_LABEL,
    provisional: true,
    color: SUBREGION_COLORS.eastern,
    bounds: [SPLIT_2, 10, LON_MAX, 20],
    center: [Number(((SPLIT_2 + LON_MAX) / 2).toFixed(4)), 15],
  },
};

export const MAP_REGION_ORDER: ReadonlyArray<RegionId> = [
  "sahel",
  "western",
  "central",
  "eastern",
];

function formatCoordinate(value: number, positiveHemisphere: string, negativeHemisphere: string): string {
  const abs = Math.abs(value);
  const formatted = Number.isInteger(abs) ? String(abs) : abs.toFixed(1);
  return `${formatted}°${value >= 0 ? positiveHemisphere : negativeHemisphere}`;
}

/**
 * Formats geographic bounding coordinates into an accessible coordinate range,
 * e.g. "lat 10°N–20°N, lon 18°W–5.3°W".
 */
export function formatRegionBounds(
  bounds: [west: number, south: number, east: number, north: number]
): string {
  const [west, south, east, north] = bounds;
  const latRange = `${formatCoordinate(south, "N", "S")}–${formatCoordinate(north, "N", "S")}`;
  const lonRange = `${formatCoordinate(west, "E", "W")}–${formatCoordinate(east, "E", "W")}`;
  return `lat ${latRange}, lon ${lonRange}`;
}

export interface RegionPolygonFeature {
  type: "Feature";
  properties: {
    id: RegionId;
    name: string;
    label: string;
    provisional: true;
    color: string;
  };
  geometry: {
    type: "Polygon";
    coordinates: number[][][];
  };
}

export function regionToPolygonFeature(region: RegionBoundary): RegionPolygonFeature {
  const [w, s, e, n] = region.bounds;
  return {
    type: "Feature",
    properties: {
      id: region.id,
      name: region.name,
      label: region.featureLabel,
      provisional: true,
      color: region.color,
    },
    geometry: {
      type: "Polygon",
      coordinates: [
        [
          [w, s],
          [e, s],
          [e, n],
          [w, n],
          [w, s],
        ],
      ],
    },
  };
}

export function buildStudyBoxFeatureCollection() {
  return {
    type: "FeatureCollection" as const,
    features: [regionToPolygonFeature(REGION_BOUNDARIES.sahel)],
  };
}

export function buildSubregionsFeatureCollection() {
  return {
    type: "FeatureCollection" as const,
    features: (["western", "central", "eastern"] as const).map((id) =>
      regionToPolygonFeature(REGION_BOUNDARIES[id])
    ),
  };
}

/**
 * Builds an inline MapLibre v8 style specification with a NASA GIBS raster source.
 * Tile URL and attribution come directly from build-time environment variables.
 */
export function buildGibsMapStyle(tileUrl: string, attribution: string): StyleSpecification {
  return {
    version: 8,
    sources: {
      "nasa-gibs": {
        type: "raster",
        tiles: [tileUrl],
        tileSize: 256,
        attribution,
      },
    },
    layers: [
      {
        id: "background-base",
        type: "background",
        paint: {
          "background-color": "#04161A",
        },
      },
      {
        id: "nasa-gibs-raster",
        type: "raster",
        source: "nasa-gibs",
        paint: {
          "raster-opacity": 0.9,
          "raster-saturation": -0.2,
        },
      },
    ],
  };
}

/**
 * Returns any build-time NASA GIBS WMTS verification warning in development mode.
 */
export function getGibsDevWarning(): string | null {
  if (!import.meta.env.DEV) {
    return null;
  }
  if (typeof __GIBS_VERIFY_WARNING__ === "string" && __GIBS_VERIFY_WARNING__.trim().length > 0) {
    return __GIBS_VERIFY_WARNING__;
  }
  return null;
}

/**
 * Checks whether WebGL is supported in the current browser runtime.
 */
export function isWebGLSupported(): boolean {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return false;
  }
  try {
    const canvas = document.createElement("canvas");
    return Boolean(
      canvas.getContext("webgl2") ||
        canvas.getContext("webgl") ||
        canvas.getContext("experimental-webgl")
    );
  } catch {
    return false;
  }
}

/**
 * Evaluates MapLibre GL's `supported()` API when available alongside WebGL context support.
 */
export function checkMapLibreSupported(maplibregl?: unknown): boolean {
  if (
    maplibregl &&
    typeof maplibregl === "object" &&
    "supported" in maplibregl &&
    typeof (maplibregl as { supported?: unknown }).supported === "function"
  ) {
    try {
      const result = (maplibregl as { supported: () => boolean }).supported();
      if (!result) return false;
    } catch {
      return false;
    }
  }
  return isWebGLSupported();
}
