import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { Map as MapLibreMap } from "maplibre-gl";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  AEROSOL_UNAVAILABLE_TEXT,
  AerosolLayer,
  GEOGRAPHIC_CONTEXT_TEXT,
  GeographicContext,
  MapControls,
  REGION_BOUNDARIES,
  RegionalComparisonMap,
  STUDY_BOX_LABEL,
  SUBREGION_ILLUSTRATIVE_LABEL,
  StudyAreaMap,
  buildGibsMapStyle,
  buildStudyBoxFeatureCollection,
  buildSubregionsFeatureCollection,
  canRenderAerosolLayer,
  formatRegionBounds,
} from "@/maps";
import type { EvidenceResult } from "@/types/api";

const mockMapboxOverlayCalls: Array<{ interleaved?: boolean; layers?: unknown[] }> = [];
const mockFinalize = vi.fn();

vi.mock("@deck.gl/mapbox", () => ({
  MapboxOverlay: class MockMapboxOverlay {
    options: { interleaved?: boolean; layers?: unknown[] };
    constructor(options: { interleaved?: boolean; layers?: unknown[] }) {
      this.options = options;
      mockMapboxOverlayCalls.push(options);
    }
    finalize = mockFinalize;
  },
}));

vi.mock("@deck.gl/layers", () => ({
  GridCellLayer: class MockGridCellLayer {
    props: Record<string, unknown>;
    constructor(props: Record<string, unknown>) {
      this.props = props;
    }
  },
}));

function makeDustEvidence(overrides: Partial<EvidenceResult> = {}): EvidenceResult {
  const baseStatus = overrides.provenance?.status ?? "verified";
  return {
    id: "ev-dust-grid",
    analysis_id: "ana-sahel-1998-2025",
    mechanism_id: "dust",
    kind: "gridded",
    variable: "Dust Aerosol Optical Depth (550 nm)",
    unit: "AOD",
    dataset_id: "modis-aod",
    comparison: {
      rainfall_metric: "JJAS seasonal precipitation (mm/season)",
      relationship: 0.42,
      statistic_p: 0.031,
      overlap: { start: 2000, end: 2025 },
    },
    evidence_status: "supporting",
    series: null,
    profile: null,
    grid: [
      { lat: 14.5, lon: -10.0, value: 0.48 },
      { lat: 15.2, lon: 1.5, value: 0.62 },
      { lat: 16.0, lon: 14.0, value: 0.78 },
    ],
    overpass: null,
    limitations: ["Illustrative gridded test fixture"],
    provenance: {
      dataset_id: "modis-aod",
      dataset_name: "NASA MODIS Terra/Aqua",
      version: "[version to verify]",
      agency: "NASA Earthdata",
      variable: "dust_aod_550nm",
      unit: "AOD",
      region_id: "sahel",
      period: { start_year: 2000, end_year: 2025 },
      time_resolution: "seasonal",
      method: "Gridded seasonal composite",
      quality_control: "Verified QA",
      limitations: [],
      status: baseStatus,
      is_illustrative: true,
      ...overrides.provenance,
    },
    ...overrides,
  };
}

describe("Geospatial boundaries and inline MapLibre style", () => {
  it("defines the Cloud Brief Sahel study box (10°N–20°N, 18°W–20°E) and equal-longitude thirds", () => {
    expect(REGION_BOUNDARIES.sahel.bounds).toEqual([-18, 10, 20, 20]);
    expect(formatRegionBounds(REGION_BOUNDARIES.sahel.bounds)).toBe(
      "lat 10°N–20°N, lon 18°W–20°E"
    );

    const studyBox = buildStudyBoxFeatureCollection();
    expect(studyBox.features).toHaveLength(1);
    expect(studyBox.features[0]?.properties.label).toBe(STUDY_BOX_LABEL);
    expect(studyBox.features[0]?.properties.provisional).toBe(true);

    const subregions = buildSubregionsFeatureCollection();
    expect(subregions.features).toHaveLength(3);

    const widths = (["western", "central", "eastern"] as const).map((id) => {
      const [w, s, e, n] = REGION_BOUNDARIES[id].bounds;
      expect(s).toBe(10);
      expect(n).toBe(20);
      return Number((e - w).toFixed(2));
    });
    expect(widths[0]).toBeCloseTo(12.67, 2);
    expect(widths[1]).toBeCloseTo(12.67, 2);
    expect(widths[2]).toBeCloseTo(12.67, 2);

    for (const feature of subregions.features) {
      expect(feature.properties.provisional).toBe(true);
      expect(feature.properties.label).toBe(SUBREGION_ILLUSTRATIVE_LABEL);
    }
  });

  it("builds an inline MapLibre v8 raster style with tile URL and attribution", () => {
    const url = "https://gibs.earthdata.nasa.gov/wmts/test/{z}/{y}/{x}.jpeg";
    const style = buildGibsMapStyle(url, "NASA GIBS");
    expect(style.version).toBe(8);
    expect(style.sources["nasa-gibs"]).toMatchObject({
      type: "raster",
      tiles: [url],
      attribution: "NASA GIBS",
    });
  });
});

describe("StudyAreaMap WebGL fallback and keyboard accessibility", () => {
  it("renders the text fallback list with region labels, bounds, and provisional notes when WebGL is unsupported", () => {
    const onSelect = vi.fn();
    render(
      <StudyAreaMap
        selectedRegionId="sahel"
        onRegionSelect={onSelect}
        webglSupportedOverride={false}
      />
    );

    expect(
      screen.getByRole("region", { name: "Map of the Sahel study area and subregions" })
    ).toBeInTheDocument();
    expect(screen.getByText(GEOGRAPHIC_CONTEXT_TEXT)).toBeInTheDocument();

    const fallback = screen.getByTestId("study-map-text-fallback");
    expect(fallback).toHaveTextContent("Entire Sahel");
    expect(fallback).toHaveTextContent("Western Sahel");
    expect(fallback).toHaveTextContent("Central Sahel");
    expect(fallback).toHaveTextContent("Eastern Sahel");
    expect(fallback).toHaveTextContent("lat 10°N–20°N, lon 18°W–20°E");
    expect(fallback).toHaveTextContent("lat 10°N–20°N, lon 18°W–5.3°W");
    expect(fallback).toHaveTextContent(STUDY_BOX_LABEL);
    expect(fallback).toHaveTextContent(SUBREGION_ILLUSTRATIVE_LABEL);
    expect(screen.getByText(AEROSOL_UNAVAILABLE_TEXT)).toBeInTheDocument();
  });

  it("supports keyboard Enter selection, focus highlighting, and Selected marker across all regions including Entire Sahel", async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    const onHover = vi.fn();

    render(
      <StudyAreaMap
        selectedRegionId="western"
        onRegionSelect={onSelect}
        onHoverRegion={onHover}
        webglSupportedOverride={false}
      />
    );

    const entireBtn = screen.getByRole("button", { name: /Entire Sahel/i });
    const westernBtn = screen.getByRole("button", { name: /Western Sahel/i });
    const centralBtn = screen.getByRole("button", { name: /Central Sahel/i });
    const easternBtn = screen.getByRole("button", { name: /Eastern Sahel/i });

    expect(westernBtn).toHaveAttribute("aria-pressed", "true");
    expect(westernBtn).toHaveTextContent("Selected");
    expect(entireBtn).toHaveAttribute("aria-pressed", "false");

    // Focus highlights the region
    fireEvent.focus(centralBtn);
    expect(onHover).toHaveBeenCalledWith("central");
    expect(centralBtn).toHaveAttribute("data-highlighted", "true");

    // Keyboard Enter selects Central Sahel
    act(() => {
      centralBtn.focus();
    });
    await user.keyboard("{Enter}");
    expect(onSelect).toHaveBeenCalledWith("central");

    // Clicking Entire Sahel selects "sahel"
    await user.click(entireBtn);
    expect(onSelect).toHaveBeenCalledWith("sahel");

    // Clicking Eastern Sahel selects "eastern"
    await user.click(easternBtn);
    expect(onSelect).toHaveBeenCalledWith("eastern");
  });
});

describe("RegionalComparisonMap statuses and draft region selection", () => {
  it("renders per-region status pills with text and invokes onRegionClick when a subregion is selected", async () => {
    const user = userEvent.setup();
    const onRegionClick = vi.fn();

    render(
      <RegionalComparisonMap
        comparedRegions={["western", "central"]}
        selectedRegionId="central"
        regionStatuses={{
          western: "insufficient_observations",
          central: "computed",
          eastern: "dataset_not_verified",
        }}
        onRegionClick={onRegionClick}
        webglSupportedOverride={false}
      />
    );

    expect(
      screen.getByRole("region", { name: "Map of the Sahel study area and subregions" })
    ).toBeInTheDocument();

    const westernBtn = screen.getByRole("button", { name: /Western Sahel/i });
    const centralBtn = screen.getByRole("button", { name: /Central Sahel/i });
    const easternBtn = screen.getByRole("button", { name: /Eastern Sahel/i });

    expect(westernBtn).toHaveTextContent("Insufficient observations");
    expect(centralBtn).toHaveTextContent("Computed");
    expect(centralBtn).toHaveTextContent("Selected");
    expect(easternBtn).toHaveTextContent("Dataset not verified");

    // Click and keyboard Enter trigger onRegionClick with the subregion ID
    await user.click(westernBtn);
    expect(onRegionClick).toHaveBeenCalledWith("western");

    act(() => {
      easternBtn.focus();
    });
    await user.keyboard("{Enter}");
    expect(onRegionClick).toHaveBeenCalledWith("eastern");
  });

  it("renders Not yet computed status when a subregion has no computed result", () => {
    render(
      <RegionalComparisonMap
        regionStatuses={{
          western: "not_yet_computed",
          central: "computed",
        }}
        onRegionClick={vi.fn()}
        webglSupportedOverride={false}
      />
    );

    expect(screen.getByRole("button", { name: /Western Sahel/i })).toHaveTextContent(
      "Not yet computed"
    );
    expect(screen.getByRole("button", { name: /Eastern Sahel/i })).toHaveTextContent(
      "Not yet computed"
    );
  });
});

describe("MapControls and GeographicContext", () => {
  it("renders real labelled buttons for Zoom in, Zoom out, and Reset view", async () => {
    const user = userEvent.setup();
    const onZoomIn = vi.fn();
    const onZoomOut = vi.fn();
    const onResetView = vi.fn();

    render(
      <>
        <GeographicContext />
        <MapControls
          onZoomIn={onZoomIn}
          onZoomOut={onZoomOut}
          onResetView={onResetView}
        />
      </>
    );

    expect(screen.getByText(GEOGRAPHIC_CONTEXT_TEXT)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Zoom in" }));
    await user.click(screen.getByRole("button", { name: "Zoom out" }));
    await user.click(screen.getByRole("button", { name: "Reset view" }));

    expect(onZoomIn).toHaveBeenCalledTimes(1);
    expect(onZoomOut).toHaveBeenCalledTimes(1);
    expect(onResetView).toHaveBeenCalledTimes(1);
  });
});

describe("AerosolLayer verification gate", () => {
  beforeEach(() => {
    mockMapboxOverlayCalls.length = 0;
    mockFinalize.mockClear();
  });

  it("blocks rendering for missing, candidate, non-gridded, or non-dust evidence", () => {
    expect(canRenderAerosolLayer(null)).toBe(false);
    expect(
      canRenderAerosolLayer(
        makeDustEvidence({
          provenance: { ...makeDustEvidence().provenance, status: "candidate" },
        })
      )
    ).toBe(false);
    expect(canRenderAerosolLayer(makeDustEvidence({ kind: "time_series" }))).toBe(false);
    expect(canRenderAerosolLayer(makeDustEvidence({ mechanism_id: "moisture" }))).toBe(false);
    expect(canRenderAerosolLayer(makeDustEvidence())).toBe(true);
    expect(
      canRenderAerosolLayer(
        makeDustEvidence({
          provenance: { ...makeDustEvidence().provenance, status: "used" },
        })
      )
    ).toBe(true);
  });

  it("renders unavailable notice and mounts zero deck.gl overlays when dataset is not verified", () => {
    const addControl = vi.fn();
    const removeControl = vi.fn();
    const mockMap = {
      addControl,
      removeControl,
    } as unknown as MapLibreMap;

    const candidateDust = makeDustEvidence({
      provenance: { ...makeDustEvidence().provenance, status: "candidate" },
    });

    render(<AerosolLayer mapInstance={mockMap} evidence={candidateDust} />);

    expect(screen.getByText(AEROSOL_UNAVAILABLE_TEXT)).toBeInTheDocument();
    expect(addControl).not.toHaveBeenCalled();
    expect(mockMapboxOverlayCalls).toHaveLength(0);
  });

  it("mounts MapboxOverlay with interleaved: false and renders unit legend + summary when gridded dust is verified", async () => {
    const addControl = vi.fn();
    const removeControl = vi.fn();
    const mockMap = {
      addControl,
      removeControl,
    } as unknown as MapLibreMap;

    const verifiedDust = makeDustEvidence({
      provenance: { ...makeDustEvidence().provenance, status: "verified" },
    });

    const { unmount } = render(<AerosolLayer mapInstance={mockMap} evidence={verifiedDust} />);

    expect(screen.queryByText(AEROSOL_UNAVAILABLE_TEXT)).not.toBeInTheDocument();
    expect(screen.getByText(/Dust Aerosol Optical Depth/i)).toBeInTheDocument();
    expect(screen.getByText(/3 grid cells across the Sahel study area/i)).toBeInTheDocument();
    expect(screen.getByText(/0\.48 to 0\.78 AOD/i)).toBeInTheDocument();

    await waitFor(() => {
      expect(addControl).toHaveBeenCalledTimes(1);
    });

    expect(mockMapboxOverlayCalls).toHaveLength(1);
    expect(mockMapboxOverlayCalls[0]?.interleaved).toBe(false);
    expect(mockMapboxOverlayCalls[0]?.layers).toHaveLength(1);

    unmount();
    expect(removeControl).toHaveBeenCalledTimes(1);
    expect(mockFinalize).toHaveBeenCalledTimes(1);
  });
});
