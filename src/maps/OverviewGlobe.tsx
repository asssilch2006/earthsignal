import { Pause, Play, RotateCcw } from "lucide-react";
import { lazy, Suspense, useEffect, useMemo, useState, type KeyboardEvent } from "react";
import { env } from "@/app/env";
import { HeroGraticuleGlobeSvg } from "@/components/icons/MissionIllustrations";
import { REGION_LABELS, SUBREGION_CAVEAT, type RegionId } from "@/lib/constants";
import {
  REGION_BOUNDARIES,
  buildGibsMapStyle,
  buildSubregionsFeatureCollection,
  checkMapLibreSupported,
  isWebGLSupported,
  regionToPolygonFeature,
} from "./boundaries";
import { loadMapLibreModule } from "./loadMapLibre";

const LazyMapLibreGlobe = lazy(async () => {
  const mod = await loadMapLibreModule();

  function MapLibreGlobeInner({
    longitude,
    latitude,
    zoom,
    activeRegion,
    onHoverRegion,
    onUserMove,
    onUnsupportedOrError,
  }: {
    longitude: number;
    latitude: number;
    zoom: number;
    activeRegion: RegionId | null;
    onHoverRegion: (id: RegionId | null) => void;
    onUserMove: (next: { longitude: number; latitude: number; zoom: number }) => void;
    onUnsupportedOrError: () => void;
  }) {
    const supported = useMemo(() => checkMapLibreSupported(mod.maplibregl), []);

    useEffect(() => {
      if (!supported) {
        onUnsupportedOrError();
      }
    }, [supported, onUnsupportedOrError]);

    const style = useMemo(
      () => buildGibsMapStyle(env.mapTileUrl, env.mapAttribution),
      []
    );
    const fullBox = useMemo(
      () => ({
        type: "FeatureCollection" as const,
        features: [regionToPolygonFeature(REGION_BOUNDARIES.sahel)],
      }),
      []
    );
    const subregions = useMemo(() => buildSubregionsFeatureCollection(), []);

    if (!supported) {
      return null;
    }

    return (
      <mod.default
        mapLib={mod.maplibregl}
        workerUrl={mod.workerUrl}
        longitude={longitude}
        latitude={latitude}
        zoom={zoom}
        onMove={(evt) => {
          onUserMove({
            longitude: evt.viewState.longitude,
            latitude: evt.viewState.latitude,
            zoom: evt.viewState.zoom,
          });
        }}
        onError={() => onUnsupportedOrError()}
        projection={{ type: "globe" }}
        mapStyle={style}
        attributionControl={false}
        interactiveLayerIds={["sahel-subregions-fill"]}
        onMouseMove={(e) => {
          const hovered = e.features?.[0]?.properties?.id as RegionId | undefined;
          onHoverRegion(hovered ?? null);
        }}
        onMouseLeave={() => onHoverRegion(null)}
        style={{ width: "100%", height: "100%" }}
      >
        <mod.Source id="sahel-subregions" type="geojson" data={subregions}>
          <mod.Layer
            id="sahel-subregions-fill"
            type="fill"
            paint={{
              "fill-color": "#00B8FF",
              "fill-opacity": [
                "case",
                ["==", ["get", "id"], activeRegion ?? ""],
                0.28,
                0.08,
              ],
            }}
          />
          <mod.Layer
            id="sahel-subregions-outline"
            type="line"
            paint={{
              "line-color": "#F2F5F7",
              "line-width": 1.2,
              "line-dasharray": [3, 2],
            }}
          />
        </mod.Source>

        <mod.Source id="sahel-box" type="geojson" data={fullBox}>
          <mod.Layer
            id="sahel-box-outline"
            type="line"
            paint={{
              "line-color": "#00B8FF",
              "line-width": 2.5,
            }}
          />
        </mod.Source>
      </mod.default>
    );
  }

  return { default: MapLibreGlobeInner };
});

export function OverviewGlobe() {
  const [webglReady, setWebglReady] = useState(() => isWebGLSupported());
  const [paused, setPaused] = useState(() => {
    if (typeof window !== "undefined" && typeof window.matchMedia === "function") {
      return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    }
    return false;
  });
  const [rotationOffset, setRotationOffset] = useState(0);
  const [latitude, setLatitude] = useState(15);
  const [zoom, setZoom] = useState(1.7);
  const [activeRegion, setActiveRegion] = useState<RegionId | null>(null);

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const handleChange = (evt: MediaQueryListEvent) => {
      if (evt.matches) {
        setPaused(true);
      }
    };
    mq.addEventListener("change", handleChange);
    return () => mq.removeEventListener("change", handleChange);
  }, []);

  useEffect(() => {
    if (paused || !webglReady) return;
    const timer = window.setInterval(() => {
      setRotationOffset((prev) => (prev + 0.35) % 360);
    }, 80);
    return () => window.clearInterval(timer);
  }, [paused, webglReady]);

  function handleKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      setRotationOffset((prev) => prev - 8);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      setRotationOffset((prev) => prev + 8);
    }
  }

  return (
    <div className="relative flex h-[320px] flex-col justify-between overflow-hidden rounded-[12px] border border-[#5C8A94] bg-[#04161A] p-3 sm:h-[360px]">
      <div
        role="slider"
        tabIndex={0}
        aria-label="Interactive globe centered on the Sahel study area. Use Left or Right arrow keys to rotate."
        aria-valuemin={-180}
        aria-valuemax={180}
        aria-valuenow={Math.round(rotationOffset)}
        onKeyDown={handleKeyDown}
        className="relative h-full w-full overflow-hidden rounded-[8px]"
      >
        {webglReady ? (
          <Suspense
            fallback={
              <HeroGraticuleGlobeSvg
                rotationDeg={rotationOffset}
                paused={paused}
                activeSubregion={activeRegion}
                onSelectSubregion={(id) => setActiveRegion(id)}
              />
            }
          >
            <LazyMapLibreGlobe
              longitude={1 + rotationOffset}
              latitude={latitude}
              zoom={zoom}
              activeRegion={activeRegion}
              onHoverRegion={setActiveRegion}
              onUserMove={(next) => {
                setPaused(true);
                setRotationOffset(next.longitude - 1);
                setLatitude(next.latitude);
                setZoom(next.zoom);
              }}
              onUnsupportedOrError={() => setWebglReady(false)}
            />
          </Suspense>
        ) : (
          <HeroGraticuleGlobeSvg
            rotationDeg={rotationOffset}
            paused={paused}
            activeSubregion={activeRegion}
            onSelectSubregion={(id) => setActiveRegion(id)}
          />
        )}
      </div>

      {/* Interactive overlay HUD */}
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="rounded-[8px] border border-[#3E6B75] bg-[#0B2228] px-2.5 py-1 font-medium text-[#F2F5F7]">
            {activeRegion ? REGION_LABELS[activeRegion] : "Full study area"} · {SUBREGION_CAVEAT}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setRotationOffset((prev) => prev - 8)}
            aria-label="Rotate globe west"
            className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-[8px] border border-[#5C8A94] bg-[#0B2228] px-2.5 py-1 text-xs font-medium text-[#F2F5F7] hover:border-[#00B8FF] xl:min-h-[36px] xl:min-w-[36px]"
          >
            ←
          </button>
          <button
            type="button"
            onClick={() => setRotationOffset((prev) => prev + 8)}
            aria-label="Rotate globe east"
            className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-[8px] border border-[#5C8A94] bg-[#0B2228] px-2.5 py-1 text-xs font-medium text-[#F2F5F7] hover:border-[#00B8FF] xl:min-h-[36px] xl:min-w-[36px]"
          >
            →
          </button>
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            aria-label={paused ? "Play globe rotation" : "Pause globe rotation"}
            className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-[8px] border border-[#5C8A94] bg-[#0B2228] px-2.5 py-1 text-xs font-medium text-[#F2F5F7] hover:border-[#00B8FF] xl:min-h-[36px]"
          >
            {paused ? (
              <>
                <Play className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                <span>Play</span>
              </>
            ) : (
              <>
                <Pause className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                <span>Pause</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              setRotationOffset(0);
              setLatitude(15);
              setZoom(1.7);
              setActiveRegion(null);
            }}
            aria-label="Reset globe view to Full study area"
            className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center gap-1 rounded-[8px] border border-[#5C8A94] bg-[#0B2228] px-2.5 py-1 text-xs font-medium text-[#F2F5F7] hover:border-[#00B8FF] xl:min-h-[36px]"
          >
            <RotateCcw className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span>Reset</span>
          </button>
        </div>
      </div>
    </div>
  );
}
