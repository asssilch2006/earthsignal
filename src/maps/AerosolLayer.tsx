import { AlertCircle, Layers } from "lucide-react";
import type { IControl, Map as MapLibreMap } from "maplibre-gl";
import { useEffect, useMemo } from "react";
import { importWithRetry } from "@/app/lazyImport";
import type { EvidenceGridCell, EvidenceResult } from "@/types/api";

export const AEROSOL_UNAVAILABLE_TEXT =
  "Aerosol layer unavailable: dataset not verified." as const;

export interface AerosolLayerProps {
  /** Active MapLibre map instance when WebGL canvas is mounted. */
  mapInstance: MapLibreMap | null;
  /** Optional dust EvidenceResult returned by the API. */
  evidence?: EvidenceResult | null;
  className?: string;
}

/**
 * Pure verification gate for the deck.gl gridded dust aerosol overlay.
 * Returns true ONLY when an EvidenceResult has kind === "gridded",
 * mechanism_id === "dust", AND provenance.status is "verified" or "used".
 */
export function canRenderAerosolLayer(
  evidence: EvidenceResult | null | undefined
): evidence is EvidenceResult {
  if (!evidence) return false;
  const isGriddedDust = evidence.kind === "gridded" && evidence.mechanism_id === "dust";
  const isDatasetVerified =
    evidence.provenance.status === "verified" || evidence.provenance.status === "used";
  return isGriddedDust && isDatasetVerified;
}

function summarizeGrid(cells: EvidenceGridCell[]): {
  count: number;
  min: number;
  max: number;
  mean: number;
} | null {
  if (cells.length === 0) return null;
  let min = Number.POSITIVE_INFINITY;
  let max = Number.NEGATIVE_INFINITY;
  let sum = 0;
  for (const cell of cells) {
    if (cell.value < min) min = cell.value;
    if (cell.value > max) max = cell.value;
    sum += cell.value;
  }
  return {
    count: cells.length,
    min,
    max,
    mean: sum / cells.length,
  };
}

function getAerosolBinColor(
  value: number,
  min: number,
  max: number
): [number, number, number, number] {
  const span = max - min;
  const norm = span > 0 ? (value - min) / span : 0.5;
  if (norm >= 0.67) {
    // High intensity: Bioluminescence coral (#FF7A59)
    return [255, 122, 89, 210];
  }
  if (norm >= 0.33) {
    // Moderate intensity: Bioluminescence gold (#FFD166)
    return [255, 209, 102, 190];
  }
  // Low intensity: Bioluminescence aqua (#00B8FF)
  return [0, 184, 255, 155];
}

/**
 * Verification-gated deck.gl gridded dust aerosol overlay attached via MapboxOverlay
 * (`interleaved: false`). Renders zero deck.gl layers and zero placeholder data unless
 * a verified/used gridded dust EvidenceResult is provided.
 */
export function AerosolLayer({
  mapInstance,
  evidence = null,
  className = "",
}: AerosolLayerProps) {
  const active = canRenderAerosolLayer(evidence);
  const gridCells = useMemo<EvidenceGridCell[]>(
    () => (active && Array.isArray(evidence.grid) ? evidence.grid : []),
    [active, evidence]
  );
  const stats = useMemo(() => summarizeGrid(gridCells), [gridCells]);

  useEffect(() => {
    if (!active || !mapInstance) {
      return;
    }

    let cancelled = false;
    let overlayInstance: (IControl & { finalize?: () => void }) | null = null;

    async function mountDeckOverlay() {
      try {
        const [{ MapboxOverlay }, { GridCellLayer }] = await Promise.all([
          importWithRetry(() => import("@deck.gl/mapbox")),
          importWithRetry(() => import("@deck.gl/layers")),
        ]);

        if (cancelled || !mapInstance) {
          return;
        }

        const minVal = stats?.min ?? 0;
        const maxVal = stats?.max ?? 1;

        const dustLayer = new GridCellLayer<EvidenceGridCell>({
          id: "earthsignal-dust-aerosol-grid",
          data: gridCells,
          extruded: false,
          cellSize: 55_000,
          pickable: false,
          getPosition: (cell) => [cell.lon, cell.lat],
          getFillColor: (cell) => getAerosolBinColor(cell.value, minVal, maxVal),
        });

        const overlay = new MapboxOverlay({
          interleaved: false,
          layers: [dustLayer],
        });

        overlayInstance = overlay;
        mapInstance.addControl(overlay);
      } catch {
        // Keep the accessible text summary and legend visible if WebGL overlay modules fail to load.
      }
    }

    void mountDeckOverlay();

    return () => {
      cancelled = true;
      if (overlayInstance) {
        try {
          mapInstance.removeControl(overlayInstance);
        } catch {
          // Map instance may already be disposed during unmount
        }
        overlayInstance.finalize?.();
      }
    };
  }, [active, gridCells, mapInstance, stats]);

  if (!active) {
    return (
      <div
        role="status"
        className={`flex items-start gap-2 rounded-[8px] border border-[#3E6B75] bg-[#04161A] px-3 py-2 text-xs text-[#B5C8CE] ${className}`}
      >
        <AlertCircle
          className="mt-0.5 h-4 w-4 shrink-0 text-[#FFD166]"
          strokeWidth={1.75}
          aria-hidden="true"
        />
        <span>{AEROSOL_UNAVAILABLE_TEXT}</span>
      </div>
    );
  }

  const unitLabel = evidence.unit || "unitless";
  const lowThreshold = stats ? stats.min + (stats.max - stats.min) / 3 : 0;
  const highThreshold = stats ? stats.min + ((stats.max - stats.min) * 2) / 3 : 1;

  return (
    <div
      role="status"
      aria-label="Gridded dust aerosol overlay legend and summary"
      className={`flex flex-col gap-2.5 rounded-[10px] border border-[#5C8A94] bg-[#04161A] p-3 text-xs text-[#B5C8CE] ${className}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 font-display text-xs font-bold text-[#F2F5F7]">
          <Layers className="h-4 w-4 text-[#00B8FF]" strokeWidth={1.75} aria-hidden="true" />
          <span>{evidence.variable}</span>
        </span>
        <span className="rounded-[6px] border border-[#3E6B75] bg-[#0B2228] px-2 py-0.5 text-xs font-medium text-[#2DFFD0]">
          {evidence.provenance.dataset_name} ({evidence.provenance.status})
        </span>
      </div>

      {/* Discrete Bioluminescence legend swatches with units */}
      <div className="flex flex-wrap items-center gap-3 tabular-nums">
        <span className="inline-flex items-center gap-1.5">
          <span
            className="inline-block h-3 w-3 rounded-[2px] border border-[#00B8FF] bg-[#00B8FF]"
            aria-hidden="true"
          />
          <span>
            Low{stats ? ` (${stats.min.toFixed(2)}–${lowThreshold.toFixed(2)} ${unitLabel})` : ` (${unitLabel})`}
          </span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            className="inline-block h-3 w-3 rounded-[2px] border border-[#FFD166] bg-[#FFD166]"
            aria-hidden="true"
          />
          <span>
            Moderate{stats ? ` (${lowThreshold.toFixed(2)}–${highThreshold.toFixed(2)} ${unitLabel})` : ` (${unitLabel})`}
          </span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            className="inline-block h-3 w-3 rounded-[2px] border border-[#FF7A59] bg-[#FF7A59]"
            aria-hidden="true"
          />
          <span>
            High{stats ? ` (${highThreshold.toFixed(2)}–${stats.max.toFixed(2)} ${unitLabel})` : ` (${unitLabel})`}
          </span>
        </span>
      </div>

      {/* Accessible text summary for screen-reader and non-visual users */}
      <p className="text-xs leading-relaxed text-[#B5C8CE] tabular-nums">
        {stats
          ? `Gridded dust aerosol summary (${evidence.provenance.dataset_name}, ${evidence.provenance.period.start_year}–${evidence.provenance.period.end_year}): ${stats.count} grid cells across the Sahel study area ranging from ${stats.min.toFixed(2)} to ${stats.max.toFixed(2)} ${unitLabel} (mean ${stats.mean.toFixed(2)} ${unitLabel}).`
          : `Gridded dust aerosol layer is active (${evidence.provenance.dataset_name}, unit: ${unitLabel}), with no grid cells returned for the current filter.`}
      </p>
    </div>
  );
}
