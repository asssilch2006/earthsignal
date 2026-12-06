import {
  AlertOctagon,
  AlertTriangle,
  Check,
  CheckCircle2,
  Clock,
} from "lucide-react";
import type { Map as MapLibreMap } from "maplibre-gl";
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { env } from "@/app/env";
import { Card } from "@/components/ui/Card";
import { SUBREGION_IDS, type RegionId } from "@/lib/constants";
import {
  REGION_BOUNDARIES,
  SAHEL_INITIAL_VIEW_STATE,
  STUDY_BOX_COLOR,
  SUBREGION_COLORS,
  SUBREGION_ILLUSTRATIVE_LABEL,
  buildGibsMapStyle,
  buildSubregionsFeatureCollection,
  checkMapLibreSupported,
  formatRegionBounds,
  getGibsDevWarning,
  isWebGLSupported,
} from "./boundaries";
import { GeographicContext } from "./GeographicContext";
import { loadMapLibreModule } from "./loadMapLibre";
import { MapControls } from "./MapControls";
import { MapLegend } from "./MapLegend";

export type SubregionId = Exclude<RegionId, "sahel">;

export type RegionalSubregionStatus =
  | "computed"
  | "not_yet_computed"
  | "dataset_not_verified"
  | "insufficient_observations";

export interface RegionalComparisonMapProps {
  /** Subregions currently active in the regional comparison view. */
  comparedRegions?: SubregionId[];
  /** Currently selected draft region — highlighted with 3px outline and "Selected" marker. */
  selectedRegionId?: RegionId;
  /** Per-region explicit status pills (icon + text, never color alone). */
  regionStatuses: Partial<Record<SubregionId, RegionalSubregionStatus>>;
  hoveredRegionId?: RegionId | null;
  onHoverRegion?: (id: RegionId | null) => void;
  /** Invoked when a subregion is clicked or activated via keyboard to set the draft region. */
  onRegionClick: (id: SubregionId) => void;
  /** Optional override used in tests to exercise WebGL vs fallback rendering deterministically. */
  webglSupportedOverride?: boolean;
}

const SUBREGION_SWATCH_CLASSES: Record<SubregionId, string> = {
  western: "border-[#00B8FF] bg-[#00B8FF]/20",
  central: "border-[#FFD166] bg-[#FFD166]/20",
  eastern: "border-[#F2F5F7] bg-[#F2F5F7]/20",
};

const SUBREGION_OUTLINE_ONLY_CLASSES: Record<SubregionId, string> = {
  western: "border-[#00B8FF] bg-transparent",
  central: "border-[#FFD166] bg-transparent",
  eastern: "border-[#F2F5F7] bg-transparent",
};

function RegionStatusPill({ status }: { status: RegionalSubregionStatus }) {
  if (status === "computed") {
    return (
      <span className="inline-flex items-center gap-1 rounded-[6px] border border-[#2DFFD0] bg-[#04161A] px-2 py-0.5 text-xs font-semibold text-[#2DFFD0]">
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
        <span>Computed</span>
      </span>
    );
  }
  if (status === "dataset_not_verified") {
    return (
      <span className="inline-flex items-center gap-1 rounded-[6px] border border-[#FFD166] bg-[#04161A] px-2 py-0.5 text-xs font-semibold text-[#FFD166]">
        <AlertTriangle className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
        <span>Dataset not verified</span>
      </span>
    );
  }
  if (status === "insufficient_observations") {
    return (
      <span className="inline-flex items-center gap-1 rounded-[6px] border border-[#FF7A59] bg-[#04161A] px-2 py-0.5 text-xs font-semibold text-[#FF7A59]">
        <AlertOctagon className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
        <span>Insufficient observations</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-[6px] border border-[#5C8A94] bg-[#04161A] px-2 py-0.5 text-xs font-semibold text-[#B5C8CE]">
      <Clock className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
      <span>Not yet computed</span>
    </span>
  );
}

interface RegionalCanvasProps {
  selectedRegionId?: RegionId;
  highlightedRegionId: RegionId | null;
  regionStatuses: Partial<Record<SubregionId, RegionalSubregionStatus>>;
  onHighlightRegion: (id: RegionId | null) => void;
  onRegionClick: (id: SubregionId) => void;
  onMapReady: (map: MapLibreMap | null) => void;
  onUnsupportedOrError: () => void;
}

const LazyRegionalMapCanvas = lazy(async () => {
  const mod = await loadMapLibreModule();

  function RegionalMapCanvasInner({
    selectedRegionId,
    highlightedRegionId,
    regionStatuses,
    onHighlightRegion,
    onRegionClick,
    onMapReady,
    onUnsupportedOrError,
  }: RegionalCanvasProps) {
    const mapInstanceRef = useRef<MapLibreMap | null>(null);
    const supported = useMemo(() => checkMapLibreSupported(mod.maplibregl), []);

    useEffect(() => {
      if (!supported) {
        onUnsupportedOrError();
      }
    }, [supported, onUnsupportedOrError]);

    useEffect(() => {
      return () => {
        onMapReady(null);
      };
    }, [onMapReady]);

    const style = useMemo(
      () => buildGibsMapStyle(env.mapTileUrl, env.mapAttribution),
      []
    );
    const subregions = useMemo(() => buildSubregionsFeatureCollection(), []);

    const fillOpacityFor = (id: SubregionId): number => {
      const status = regionStatuses[id] ?? "not_yet_computed";
      if (status === "not_yet_computed") return 0;
      return highlightedRegionId === id ? 0.34 : 0.2;
    };

    if (!supported) {
      return null;
    }

    return (
      <mod.default
        mapLib={mod.maplibregl}
        workerUrl={mod.workerUrl}
        initialViewState={SAHEL_INITIAL_VIEW_STATE}
        mapStyle={style}
        attributionControl={false}
        keyboard
        interactiveLayerIds={["regional-subregions-fill"]}
        onLoad={(evt) => {
          const instance = evt.target;
          mapInstanceRef.current = instance;
          onMapReady(instance);
        }}
        onError={() => {
          onUnsupportedOrError();
        }}
        onMouseMove={(evt) => {
          const id = evt.features?.[0]?.properties?.id as SubregionId | undefined;
          onHighlightRegion(id ?? null);
        }}
        onMouseLeave={() => onHighlightRegion(null)}
        onClick={(evt) => {
          const id = evt.features?.[0]?.properties?.id as SubregionId | undefined;
          if (id) {
            onRegionClick(id);
          }
        }}
        style={{ width: "100%", height: "100%" }}
      >
        <mod.AttributionControl position="bottom-right" compact={false} />

        <mod.Source id="regional-subregions" type="geojson" data={subregions}>
          <mod.Layer
            id="regional-subregions-fill"
            type="fill"
            paint={{
              "fill-color": [
                "match",
                ["get", "id"],
                "western",
                SUBREGION_COLORS.western,
                "central",
                SUBREGION_COLORS.central,
                "eastern",
                SUBREGION_COLORS.eastern,
                STUDY_BOX_COLOR,
              ],
              "fill-opacity": [
                "match",
                ["get", "id"],
                "western",
                fillOpacityFor("western"),
                "central",
                fillOpacityFor("central"),
                "eastern",
                fillOpacityFor("eastern"),
                0,
              ],
            }}
          />
          <mod.Layer
            id="regional-subregions-outline"
            type="line"
            paint={{
              "line-color": [
                "match",
                ["get", "id"],
                "western",
                SUBREGION_COLORS.western,
                "central",
                SUBREGION_COLORS.central,
                "eastern",
                SUBREGION_COLORS.eastern,
                STUDY_BOX_COLOR,
              ],
              "line-opacity": 1,
              "line-width": [
                "case",
                ["==", ["get", "id"], selectedRegionId ?? ""],
                3,
                ["==", ["get", "id"], highlightedRegionId ?? ""],
                2.5,
                2,
              ],
            }}
          />
        </mod.Source>

        {/* Subregion centroid labels on semi-opaque #04161A 80% dark plates */}
        {SUBREGION_IDS.map((id) => {
          const region = REGION_BOUNDARIES[id];
          const status = regionStatuses[id] ?? "not_yet_computed";
          const isSelected = selectedRegionId === id;
          const isHighlighted = highlightedRegionId === id;
          return (
            <mod.Marker
              key={id}
              longitude={region.center[0]}
              latitude={region.center[1]}
              anchor="center"
            >
              <div
                className={`pointer-events-none flex flex-col items-center gap-0.5 rounded-[4px] border bg-[#04161A]/80 px-2 py-1 text-center text-xs font-semibold text-[#F2F5F7] ${
                  isSelected || isHighlighted ? "border-[#00B8FF]" : "border-[#5C8A94]"
                }`}
              >
                <span>{region.name}</span>
                {status === "not_yet_computed" && (
                  <span className="text-xs font-medium text-[#B5C8CE]">Not yet computed</span>
                )}
                {isSelected && (
                  <span className="rounded-[3px] bg-[#00B8FF] px-1 text-xs font-bold text-[#0A0A0A]">
                    Selected
                  </span>
                )}
              </div>
            </mod.Marker>
          );
        })}
      </mod.default>
    );
  }

  return { default: RegionalMapCanvasInner };
});

function RegionalMapTextFallback({
  selectedRegionId,
  highlightedRegionId,
  regionStatuses,
}: {
  selectedRegionId?: RegionId;
  highlightedRegionId: RegionId | null;
  regionStatuses: Partial<Record<SubregionId, RegionalSubregionStatus>>;
}) {
  return (
    <div
      data-testid="regional-map-text-fallback"
      className="flex h-full flex-col gap-3 rounded-[8px] border border-[#3E6B75] bg-[#04161A] p-4"
    >
      <div className="flex flex-col gap-1">
        <p className="font-display text-sm font-bold text-[#F2F5F7]">
          Subregion geographic reference (WebGL map unavailable)
        </p>
        <p className="text-xs text-[#B5C8CE]">
          Illustrative equal-longitude thirds of the 10°N–20°N, 18°W–20°E Sahel study area. Use the
          subregion buttons beside this list to set the draft region.
        </p>
      </div>

      <ul className="flex flex-col gap-2">
        {SUBREGION_IDS.map((id) => {
          const region = REGION_BOUNDARIES[id];
          const status = regionStatuses[id] ?? "not_yet_computed";
          const isSelected = selectedRegionId === id;
          const isHighlighted = highlightedRegionId === id;

          const isUncomputed = status === "not_yet_computed";

          return (
            <li
              key={id}
              data-region-id={id}
              data-fill-state={isUncomputed ? "none" : "filled"}
              className={`rounded-[8px] border p-3 text-xs ${
                isSelected
                  ? "border-2 border-[#00B8FF] bg-[#0B2228]"
                  : isHighlighted
                    ? "border-[#00B8FF] bg-[#0B2228]"
                    : "border-[#3E6B75] bg-[#0B2228]"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 font-display font-bold text-[#F2F5F7]">
                  <span
                    className={`inline-block h-3 w-3 rounded-[2px] border-2 ${
                      isUncomputed
                        ? SUBREGION_OUTLINE_ONLY_CLASSES[id]
                        : SUBREGION_SWATCH_CLASSES[id]
                    }`}
                    aria-hidden="true"
                  />
                  <span>{region.name}</span>
                </span>
                <RegionStatusPill status={status} />
              </div>
              <p className="mt-1 font-mono text-xs text-[#B5C8CE] tabular-nums">
                {formatRegionBounds(region.bounds)}
              </p>
              <p className="mt-0.5 text-xs text-[#FFD166]">{region.featureLabel}</p>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/**
 * Interactive Regional Comparison Map for Tab C showing the three illustrative Sahel subregions
 * with Bioluminescence swatches, explicit per-region status pills (icon + text), keyboard buttons,
 * HTML legend, and WebGL text fallback. Selecting a subregion calls `onRegionClick` to set the draft region.
 */
export function RegionalComparisonMap({
  comparedRegions = [],
  selectedRegionId,
  regionStatuses,
  hoveredRegionId,
  onHoverRegion,
  onRegionClick,
  webglSupportedOverride,
}: RegionalComparisonMapProps) {
  const [mapInstance, setMapInstance] = useState<MapLibreMap | null>(null);
  const [mapFailed, setMapFailed] = useState(false);
  const [localHighlight, setLocalHighlight] = useState<RegionId | null>(null);

  const webglAvailable = useMemo(() => {
    if (typeof webglSupportedOverride === "boolean") {
      return webglSupportedOverride;
    }
    return isWebGLSupported();
  }, [webglSupportedOverride]);

  const showInteractiveMap = webglAvailable && !mapFailed;
  const effectiveHighlight = hoveredRegionId !== undefined ? hoveredRegionId : localHighlight;
  const gibsWarning = getGibsDevWarning();

  const handleHighlight = useCallback(
    (id: RegionId | null) => {
      setLocalHighlight(id);
      onHoverRegion?.(id);
    },
    [onHoverRegion]
  );

  const handleUnsupportedOrError = useCallback(() => {
    setMapFailed(true);
    setMapInstance(null);
  }, []);

  const handleZoomIn = useCallback(() => {
    const reduced =
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    mapInstance?.zoomIn({ duration: reduced ? 0 : 250 });
  }, [mapInstance]);

  const handleZoomOut = useCallback(() => {
    const reduced =
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    mapInstance?.zoomOut({ duration: reduced ? 0 : 250 });
  }, [mapInstance]);

  const handleResetView = useCallback(() => {
    if (!mapInstance) return;
    const prefersReducedMotion =
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const target = {
      center: [SAHEL_INITIAL_VIEW_STATE.longitude, SAHEL_INITIAL_VIEW_STATE.latitude] as [
        number,
        number,
      ],
      zoom: SAHEL_INITIAL_VIEW_STATE.zoom,
    };
    if (prefersReducedMotion) {
      mapInstance.jumpTo(target);
    } else {
      mapInstance.easeTo({ ...target, duration: 350 });
    }
  }, [mapInstance]);

  return (
    <Card tone="cream" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="font-display text-lg font-bold text-[#F2F5F7]">
            Sahel Subregion Map
          </h2>
          {/* Text summary paragraph above the map */}
          <p className="mt-1 text-xs leading-relaxed text-[#B5C8CE]">
            Displays Western, Central, and Eastern Sahel as equal-longitude thirds of the
            10°N–20°N, 18°W–20°E Sahel study area ({SUBREGION_ILLUSTRATIVE_LABEL}). Select a
            subregion on the map or via the list beside it to set the draft region and open Trend
            Explorer.
          </p>
        </div>

        <MapControls
          onZoomIn={handleZoomIn}
          onZoomOut={handleZoomOut}
          onResetView={handleResetView}
          disabled={!showInteractiveMap || !mapInstance}
        />
      </div>

      <GeographicContext />

      {gibsWarning && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-[8px] border border-[#FFD166] bg-[#04161A] px-3 py-2 text-xs text-[#FFD166]"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          <span>Dev basemap notice: {gibsWarning}</span>
        </div>
      )}

      {/* Map region landmark + two-column split (map left, subregion buttons + statuses + legend right) */}
      <div
        role="region"
        aria-label="Map of the Sahel study area and subregions"
        className="grid grid-cols-1 gap-4 lg:grid-cols-12"
      >
        <div className="min-h-[280px] overflow-hidden rounded-[8px] border border-[#5C8A94] bg-[#04161A] lg:col-span-7">
          {showInteractiveMap ? (
            <div className="h-[340px] w-full">
              <Suspense
                fallback={
                  <RegionalMapTextFallback
                    selectedRegionId={selectedRegionId}
                    highlightedRegionId={effectiveHighlight}
                    regionStatuses={regionStatuses}
                  />
                }
              >
                <LazyRegionalMapCanvas
                  selectedRegionId={selectedRegionId}
                  highlightedRegionId={effectiveHighlight}
                  regionStatuses={regionStatuses}
                  onHighlightRegion={handleHighlight}
                  onRegionClick={onRegionClick}
                  onMapReady={setMapInstance}
                  onUnsupportedOrError={handleUnsupportedOrError}
                />
              </Suspense>
            </div>
          ) : (
            <RegionalMapTextFallback
              selectedRegionId={selectedRegionId}
              highlightedRegionId={effectiveHighlight}
              regionStatuses={regionStatuses}
            />
          )}
        </div>

        <div className="flex flex-col gap-3 lg:col-span-5">
          <div
            role="group"
            aria-label="Subregions and comparison statuses"
            className="flex flex-col gap-2 rounded-[10px] border border-[#3E6B75] bg-[#04161A] p-3"
          >
            <div className="font-display text-xs font-bold uppercase tracking-wider text-[#F2F5F7]">
              Subregions &amp; status (select to set draft region)
            </div>

            <div className="flex flex-col gap-2">
              {SUBREGION_IDS.map((id) => {
                const region = REGION_BOUNDARIES[id];
                const status = regionStatuses[id] ?? "not_yet_computed";
                const isSelected = selectedRegionId === id;
                const isHighlighted = effectiveHighlight === id;
                const isCompared = comparedRegions.includes(id);
                const isUncomputed = status === "not_yet_computed";

                return (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={isSelected}
                    data-region-id={id}
                    data-fill-state={isUncomputed ? "none" : "filled"}
                    data-highlighted={isHighlighted ? "true" : "false"}
                    onClick={() => onRegionClick(id)}
                    onMouseEnter={() => handleHighlight(id)}
                    onMouseLeave={() => handleHighlight(null)}
                    onFocus={() => handleHighlight(id)}
                    onBlur={() => handleHighlight(null)}
                    className={`flex min-h-[44px] w-full cursor-pointer flex-col gap-1.5 rounded-[8px] border px-3 py-2.5 text-left text-xs transition-colors focus-visible:outline-2 focus-visible:outline-[#00B8FF] focus-visible:outline-offset-2 ${
                      isSelected
                        ? "border-2 border-[#00B8FF] bg-[#0B2228] text-[#F2F5F7]"
                        : isHighlighted
                          ? "border-[#00B8FF] bg-[#0B2228] text-[#F2F5F7]"
                          : "border-[#5C8A94] bg-[#0B2228] text-[#F2F5F7] hover:border-[#00B8FF]"
                    }`}
                  >
                    <div className="flex w-full flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2">
                        <span
                          className={`inline-block h-3.5 w-4 shrink-0 rounded-[2px] border-2 ${
                            isUncomputed
                              ? SUBREGION_OUTLINE_ONLY_CLASSES[id]
                              : SUBREGION_SWATCH_CLASSES[id]
                          }`}
                          aria-hidden="true"
                        />
                        <span className="font-semibold text-[#F2F5F7]">{region.name}</span>
                      </span>

                      {isSelected && (
                        <span className="inline-flex items-center gap-1 rounded-[4px] bg-[#00B8FF] px-1.5 py-0.5 text-xs font-bold text-[#0A0A0A]">
                          <Check className="h-3 w-3" strokeWidth={2} aria-hidden="true" />
                          <span>Selected</span>
                        </span>
                      )}
                    </div>

                    <span className="font-mono text-xs text-[#B5C8CE] tabular-nums">
                      {formatRegionBounds(region.bounds)}
                    </span>
                    <span className="text-xs text-[#FFD166]">{region.featureLabel}</span>

                    <div className="flex w-full flex-wrap items-center justify-between gap-2 pt-0.5">
                      <RegionStatusPill status={status} />
                      <span className="text-xs text-[#8FA8AF] tabular-nums">
                        {isCompared ? "In comparison" : "Not in comparison"}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <MapLegend showStudyBox={false} showSubregions />
        </div>
      </div>
    </Card>
  );
}
