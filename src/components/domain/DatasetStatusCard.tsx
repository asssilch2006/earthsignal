import { StatusBadge } from "@/components/domain/StatusBadge";
import type { Dataset } from "@/types/api";

export { DATASET_STATUS_META as STATUS_META, StatusBadge as DatasetStatusPill } from "@/components/domain/StatusBadge";

export interface DatasetStatusCardProps {
  /** Dataset record from the EarthSignal datasets API. */
  dataset: Dataset;
  /** Render compact header-only variant when true. */
  compact?: boolean;
}

/**
 * Displays a dataset registry record with agency, version, temporal/spatial coverage,
 * and its API-sourced StatusBadge.
 */
export function DatasetStatusCard({ dataset, compact = false }: DatasetStatusCardProps) {
  return (
    <div
      className={`surface-subcard flex flex-col gap-2 ${compact ? "p-3" : "p-4"}`}
      data-testid={`dataset-card-${dataset.id}`}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <p className="font-display text-sm font-semibold leading-snug text-[#F2F5F7] break-words">
            {dataset.name}
          </p>
          <p className="mt-0.5 text-xs text-[#8FA8AF] break-words">
            {dataset.agency} · {dataset.version}
          </p>
        </div>
        <StatusBadge status={dataset.status} />
      </div>

      {!compact && (
        <>
          <p className="text-sm leading-relaxed text-[#B5C8CE]">{dataset.notes}</p>
          <div className="flex flex-wrap gap-x-4 gap-y-1 border-t border-[#3E6B75] pt-2 text-xs text-[#8FA8AF] tabular-nums">
            <span>
              Coverage: {dataset.temporal_coverage.start}–{dataset.temporal_coverage.end}
            </span>
            <span>Grid: {dataset.spatial_coverage}</span>
          </div>
        </>
      )}
    </div>
  );
}
