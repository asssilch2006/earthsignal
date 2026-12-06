import { AlertTriangle, Check } from "lucide-react";
import type { Map as MapLibreMap } from "maplibre-gl";
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { env } from "@/app/env";
import { Card } from "@/components/ui/Card";
import type { RegionId } from "@/lib/constants";
import type { EvidenceResult } from "@/types/api";
import { AerosolLayer } from "./AerosolLayer";
import {
  MAP_REGION_ORDER,
  REGION_BOUNDARIES,
  SAHEL_INITIAL_VIEW_STATE,
  STUDY_BOX_COLOR,
  STUDY_BOX_LABEL,
  SUBREGION_COLORS,
  SUBREGION_ILLUSTRATIVE_LABEL,
  buildGibsMapStyle,
  buildStudyBoxFeatureCollection,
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

export interface StudyAreaMapProps {
  /** Currently selected region (e.g. draft region); shown with a 3px outline and "Selected" marker. */
  selectedRegionId: RegionId;
  /** Optional currently applied region for contextual summary text. */
  appliedRegionId?: RegionId;
  /** Called when the user selects a region via keyboard button or map click. */
  onRegionSelect: (id: RegionId) => void;
  hoveredRegionId?: RegionId | null;
  onHoverRegion?: (id: RegionId | null) => void;
  /** Optional dust EvidenceResult passed to the verification-gated AerosolLayer. */
  aerosolEvidence?: EvidenceResult | null;
  /** Compact vertical height suitable for inline placement on Trend Explorer. */
  compact?: boolean;
  /** Whether to render the verification-gated AerosolLayer footer (defaults to true). */
  showAerosolLayer?: boolean;
  /** Optional override used in tests to exercise WebGL vs fallback rendering deterministically. */
  webglSupportedOverride?: boolean;
}

interface MapCanvasProps {
  selectedRegionId: RegionId;
  highlightedRegionId: RegionId | null;
  onRegionSelect: (id: RegionId) => void;
  onHighlightRegion: (id: RegionId | null) => void;
  onMapReady: (map: MapLibreMap | null) => void;
  onUnsupportedOrError: () => void;
}

const SUBREGION_SWATCH_CLASSES: Record<RegionId, string> = {
  sahel: "border-[#00B8FF] bg-[#00B8FF]/10",
  western: "border-[#00B8FF] bg-[#00B8FF]/20",
  central: "border-[#FFD166] bg-[#FFD166]/20",
  eastern: "border-[#F2F5F7] bg-[#F2F5F7]/20",
};

const LazyStudyMapCanvas = lazy(async () => {
  const mod = await loadMapLibreModule();

  function StudyMapCanvasInner({
    selectedRegionId,
    highlightedRegionId,
    onRegionSelect,
    onHighlightRegion,
    onMapReady,
    onUnsupportedOrError,
  }: MapCanvasProps) {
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
    const studyBox = useMemo(() => buildStudyBoxFeatureCollection(), []);
    const subregions = useMemo(() => buildSubregionsFeatureCollection(), []);

    if (!supported) {
      return null;
    }

    const sahelSelected = selectedRegionId === "sahel";
    const sahelHighlighted = highlightedRegionId === "sahel";

    return (
      <mod.default
        mapLib={mod.maplibregl}
        workerUrl={mod.workerUrl}
        initialViewState={SAHEL_INITIAL_VIEW_STATE}
        mapStyle={style}
        attributionControl={false}
        keyboard
        interactiveLayerIds={["sahel-subregions-fill"]}
        onLoad={(evt) => {
          const instance = evt.target;
          mapInstanceRef.current = instance;
          onMapReady(instance);
        }}
        onError={() => {
          onUnsupportedOrError();
        }}
        onMouseMove={(evt) => {
          const id = evt.features?.[0]?.properties?.id as RegionId | undefined;
          onHighlightRegion(id ?? null);
        }}
        onMouseLeave={() => onHighlightRegion(null)}
        onClick={(evt) => {
          const id = evt.features?.[0]?.properties?.id as RegionId | undefined;
          if (id) {
            onRegionSelect(id);
          }
        }}
        style={{ width: "100%", height: "100%" }}
      >
        <mod.AttributionControl position="bottom-right" compact={false} />

        {/* Study box polygon: #00B8FF outline 2px (3px selected), fill 8% opacity */}
        <mod.Source id="sahel-study-box" type="geojson" data={studyBox}>
          <mod.Layer
            id="sahel-study-box-fill"
            type="fill"
            paint={{
              "fill-color": STUDY_BOX_COLOR,
              "fill-opacity": sahelHighlighted ? 0.14 : 0.08,
            }}
          />
          <mod.Layer
            id="sahel-study-box-outline"
            type="line"
            paint={{
              "line-color": STUDY_BOX_COLOR,
              "line-width": sahelSelected ? 3 : 2,
            }}
          />
        </mod.Source>

        {/* Equal-longitude illustrative subregions: Western #00B8FF, Central #FFD166, Eastern #F2F5F7 */}
        <mod.Source id="sahel-subregions" type="geojson" data={subregions}>
          <mod.Layer
            id="sahel-subregions-fill"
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
                "case",
                ["==", ["get", "id"], highlightedRegionId ?? ""],
                0.34,
                0.2,
              ],
            }}
          />
          <mod.Layer
            id="sahel-subregions-outline"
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
                ["==", ["get", "id"], selectedRegionId],
                3,
                ["==", ["get", "id"], highlightedRegionId ?? ""],
                2.5,
                2,
              ],
            }}
          />
        </mod.Source>

        {/* Study boundary label on semi-opaque #04161A 80% dark plate */}
        <mod.Marker longitude={1} latitude={20} anchor="bottom">
          <div className="pointer-events-none flex items-center gap-1.5 rounded-[4px] border border-[#00B8FF] bg-[#04161A]/80 px-2 py-0.5 text-xs font-semibold text-[#F2F5F7]">
            <span>{STUDY_BOX_LABEL}</span>
            {sahelSelected && (
              <span className="rounded-[3px] bg-[#00B8FF] px-1 text-xs font-bold text-[#0A0A0A]">
                Selected
              </span>
            )}
          </div>
        </mod.Marker>

        {/* Subregion centroid labels on semi-opaque #04161A 80% dark plates (>= 4.5:1 contrast) */}
        {(["western", "central", "eastern"] as const).map((id) => {
          const region = REGION_BOUNDARIES[id];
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

  return { default: StudyMapCanvasInner };
});

function StudyAreaTextFallback({
  selectedRegionId,
  highlightedRegionId,
}: {
  selectedRegionId: RegionId;
  highlightedRegionId: RegionId | null;
}) {
  return (
    <div
      data-testid="study-map-text-fallback"
      className="flex h-full flex-col gap-3 rounded-[8px] border border-[#3E6B75] bg-[#04161A] p-4"
    >
      <div className="flex flex-col gap-1">
        <p className="font-display text-sm font-bold text-[#F2F5F7]">
          Text geographic reference (WebGL map unavailable)
        </p>
        <p className="text-xs text-[#B5C8CE]">
          Every Sahel study boundary and illustrative subregion coordinate range is listed below.
          Use the region buttons beside this panel to select or highlight any region.
        </p>
      </div>

      <ul className="flex flex-col gap-2">
        {MAP_REGION_ORDER.map((id) => {
          const region = REGION_BOUNDARIES[id];
          const isSelected = selectedRegionId === id;
          const isHighlighted = highlightedRegionId === id;
          return (
            <li
              key={id}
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
                    className={`inline-block h-3 w-3 rounded-[2px] border-2 ${SUBREGION_SWATCH_CLASSES[id]}`}
                    aria-hidden="true"
                  />
                  <span>{region.buttonLabel}</span>
                </span>
                {isSelected && (
                  <span className="rounded-[4px] bg-[#00B8FF] px-1.5 py-0.5 text-xs font-bold text-[#0A0A0A]">
                    Selected
                  </span>
                )}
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
 * Interactive Sahel Study Area Map with NASA GIBS raster basemap, Cloud Brief study box
 * (10°N–20°N, 18°W–20°E), illustrative equal-longitude subregions, keyboard region buttons,
 * HTML legend, WebGL text fallback, and verification-gated deck.gl AerosolLayer.
 */
export function StudyAreaMap({
  selectedRegionId,
  appliedRegionId,
  onRegionSelect,
  hoveredRegionId,
  onHoverRegion,
  aerosolEvidence = null,
  compact = false,
  showAerosolLayer = true,
  webglSupportedOverride,
}: StudyAreaMapProps) {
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

  const selectedBoundary = REGION_BOUNDARIES[selectedRegionId];
  const appliedBoundary = appliedRegionId ? REGION_BOUNDARIES[appliedRegionId] : null;

  return (
    <Card tone="cream" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="font-display text-lg font-bold text-[#F2F5F7]">
            Study Area &amp; Provisional Subregions
          </h2>
          {/* Text summary paragraph above the map for screen-reader and visual orientation */}
          <p className="mt-1 text-xs leading-relaxed text-[#B5C8CE]">
            The Sahel study area spans 10°N–20°N, 18°W–20°E ({STUDY_BOX_LABEL}) and is partitioned
            into three equal-longitude placeholder zones—Western, Central, and Eastern Sahel (
            {SUBREGION_ILLUSTRATIVE_LABEL}). Selected region:{" "}
            <strong className="text-[#F2F5F7]">{selectedBoundary.buttonLabel}</strong>
            {appliedBoundary && appliedBoundary.id !== selectedBoundary.id
              ? ` (applied analysis: ${appliedBoundary.buttonLabel})`
              : ""}
            .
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

      {/* Map region landmark + two-column split (map left, keyboard buttons + HTML legend right) */}
      <div
        role="region"
        aria-label="Map of the Sahel study area and subregions"
        className="grid grid-cols-1 gap-4 lg:grid-cols-12"
      >
        <div
          className={`${
            compact ? "min-h-[220px]" : "min-h-[300px]"
          } overflow-hidden rounded-[8px] border border-[#5C8A94] bg-[#04161A] lg:col-span-7`}
        >
          {showInteractiveMap ? (
            <div className={`${compact ? "h-[240px]" : "h-[340px]"} w-full`}>
              <Suspense
                fallback={
                  <StudyAreaTextFallback
                    selectedRegionId={selectedRegionId}
                    highlightedRegionId={effectiveHighlight}
                  />
                }
              >
                <LazyStudyMapCanvas
                  selectedRegionId={selectedRegionId}
                  highlightedRegionId={effectiveHighlight}
                  onRegionSelect={onRegionSelect}
                  onHighlightRegion={handleHighlight}
                  onMapReady={setMapInstance}
                  onUnsupportedOrError={handleUnsupportedOrError}
                />
              </Suspense>
            </div>
          ) : (
            <StudyAreaTextFallback
              selectedRegionId={selectedRegionId}
              highlightedRegionId={effectiveHighlight}
            />
          )}
        </div>

        {/* Keyboard & screen-reader region selector + HTML legend beside the map */}
        <div className="flex flex-col gap-3 lg:col-span-5">
          <div
            role="group"
            aria-label="Select study area or subregion"
            className="flex flex-col gap-2 rounded-[10px] border border-[#3E6B75] bg-[#04161A] p-3"
          >
            <div className="font-display text-xs font-bold uppercase tracking-wider text-[#F2F5F7]">
              Regions (keyboard &amp; click selection)
            </div>
            <div className="flex flex-col gap-2">
              {MAP_REGION_ORDER.map((id) => {
                const region = REGION_BOUNDARIES[id];
                const isSelected = selectedRegionId === id;
                const isHighlighted = effectiveHighlight === id;

                return (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={isSelected}
                    data-region-id={id}
                    data-highlighted={isHighlighted ? "true" : "false"}
                    onClick={() => onRegionSelect(id)}
                    onMouseEnter={() => handleHighlight(id)}
                    onMouseLeave={() => handleHighlight(null)}
                    onFocus={() => handleHighlight(id)}
                    onBlur={() => handleHighlight(null)}
                    className={`flex min-h-[44px] w-full cursor-pointer items-center justify-between gap-2 rounded-[8px] border px-3 py-2 text-left text-xs transition-colors focus-visible:outline-2 focus-visible:outline-[#00B8FF] focus-visible:outline-offset-2 ${
                      isSelected
                        ? "border-2 border-[#00B8FF] bg-[#0B2228] text-[#F2F5F7]"
                        : isHighlighted
                          ? "border-[#00B8FF] bg-[#0B2228] text-[#F2F5F7]"
                          : "border-[#5C8A94] bg-[#0B2228] text-[#F2F5F7] hover:border-[#00B8FF]"
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <span
                        className={`inline-block h-3.5 w-4 shrink-0 rounded-[2px] border-2 ${SUBREGION_SWATCH_CLASSES[id]}`}
                        aria-hidden="true"
                      />
                      <span className="flex flex-col">
                        <span className="font-semibold text-[#F2F5F7]">{region.buttonLabel}</span>
                        <span className="text-xs text-[#8FA8AF] tabular-nums">
                          {formatRegionBounds(region.bounds)}
                        </span>
                      </span>
                    </span>

                    {isSelected && (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-[4px] bg-[#00B8FF] px-2 py-0.5 text-xs font-bold text-[#0A0A0A]">
                        <Check className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                        <span>Selected</span>
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <MapLegend showStudyBox showSubregions />
        </div>
      </div>

      {/* Verification-gated deck.gl AerosolLayer */}
      {showAerosolLayer && <AerosolLayer mapInstance={mapInstance} evidence={aerosolEvidence} />}
    </Card>
  );
}
