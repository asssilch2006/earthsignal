import * as CollapsiblePrimitive from "@radix-ui/react-collapsible";
import { ChevronDown, Diamond } from "lucide-react";
import { useState } from "react";
import { StatusBadge } from "@/components/domain/StatusBadge";
import { getRegionLabel } from "@/lib/utils";
import type { Provenance } from "@/types/api";

export interface ProvenanceBarProps {
  /** Provenance metadata record attached to a trend, evidence, or report API response. */
  provenance: Provenance;
  /** Optional initial expanded state (defaults to false / collapsed). */
  defaultOpen?: boolean;
  /** Optional deprecated prop kept for compatibility. */
  onCream?: boolean;
}

/**
 * Collapsible dataset provenance footer. Collapsed by default into a single summary line
 * (dataset name, version, agency, unit, method, status) with permanent diamond + "Illustrative mock data"
 * badge whenever `is_illustrative` is true. Expanding reveals period, time resolution, quality control, and limitations.
 */
export function ProvenanceBar({ provenance, defaultOpen = false }: ProvenanceBarProps) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <CollapsiblePrimitive.Root
      open={open}
      onOpenChange={setOpen}
      data-testid="provenance-bar"
      className="rounded-[12px] border border-[#3E6B75] bg-[#04161A] text-xs text-[#8FA8AF]"
    >
      <div className="flex flex-col gap-3 px-4 py-3 md:flex-row md:flex-wrap md:items-center md:justify-between">
        <div className="flex min-w-0 flex-col gap-1.5 md:flex-row md:flex-wrap md:items-center md:gap-x-2.5 md:gap-y-1">
          <span className="font-semibold text-[#F2F5F7] break-words">
            <span className="font-semibold text-[#8FA8AF] md:hidden">Dataset: </span>
            {provenance.dataset_name} ({provenance.version})
          </span>
          <span aria-hidden="true" className="hidden md:inline">·</span>
          <span className="text-[#B5C8CE] break-words">
            <span className="font-semibold text-[#8FA8AF] md:hidden">Agency: </span>
            {provenance.agency}
          </span>
          <span aria-hidden="true" className="hidden md:inline">·</span>
          <span className="text-[#B5C8CE] break-words">
            <span className="font-semibold text-[#8FA8AF] md:hidden">Units: </span>
            {provenance.unit}
          </span>
          <span aria-hidden="true" className="hidden md:inline">·</span>
          <span className="break-words">
            <span className="font-semibold text-[#8FA8AF] md:hidden">Method: </span>
            {provenance.method}
          </span>
          <div className="flex flex-wrap items-center gap-2 pt-0.5 md:pt-0">
            <span className="font-semibold text-[#8FA8AF] md:hidden">Status:</span>
            <StatusBadge status={provenance.status} />
            {provenance.is_illustrative && (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#FFD166] bg-[#0B2228] px-2.5 py-0.5 text-xs font-semibold text-[#FFD166] whitespace-nowrap">
                <Diamond className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                <span>Illustrative mock data</span>
              </span>
            )}
          </div>
        </div>

        <CollapsiblePrimitive.Trigger asChild>
          <button
            type="button"
            className="inline-flex min-h-[44px] min-w-[44px] w-full shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-[8px] border border-[#5C8A94] bg-[#0B2228] px-3 py-2 text-xs font-semibold text-[#F2F5F7] hover:border-[#00B8FF] focus-visible:outline-2 focus-visible:outline-[#00B8FF] focus-visible:outline-offset-2 whitespace-nowrap md:w-auto xl:min-h-[36px] xl:py-1"
          >
            <span>{open ? "Hide provenance" : "Provenance details"}</span>
            <ChevronDown
              className={`es-chevron h-3.5 w-3.5 shrink-0 text-[#B5C8CE] ${
                open ? "rotate-180" : ""
              }`}
              strokeWidth={1.75}
              aria-hidden="true"
            />
          </button>
        </CollapsiblePrimitive.Trigger>
      </div>

      <CollapsiblePrimitive.Content forceMount asChild>
        <div className="es-expander-grid" data-open={open ? "true" : "false"}>
          <div className="es-expander-inner">
            {open && (
              <div className="border-t border-[#3E6B75] bg-[#0B2228] px-4 py-3 text-xs text-[#B5C8CE]">
                <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <div>
                    <dt className="font-semibold uppercase tracking-wider text-[#8FA8AF]">
                      Region &amp; Period
                    </dt>
                    <dd className="mt-0.5 text-[#F2F5F7] tabular-nums">
                      {getRegionLabel(provenance.region_id)} ({provenance.period.start_year}–
                      {provenance.period.end_year})
                    </dd>
                  </div>
                  <div>
                    <dt className="font-semibold uppercase tracking-wider text-[#8FA8AF]">
                      Time resolution
                    </dt>
                    <dd className="mt-0.5 capitalize text-[#F2F5F7]">
                      {provenance.time_resolution}
                    </dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="font-semibold uppercase tracking-wider text-[#8FA8AF]">
                      Quality control
                    </dt>
                    <dd className="mt-0.5 text-[#F2F5F7]">{provenance.quality_control}</dd>
                  </div>
                </dl>

                {provenance.limitations.length > 0 && (
                  <div className="mt-3 border-t border-[#3E6B75] pt-2.5">
                    <p className="font-semibold uppercase tracking-wider text-[#8FA8AF]">
                      Limitations
                    </p>
                    <ul className="mt-1 list-disc space-y-1 pl-5 text-[#B5C8CE]">
                      {provenance.limitations.map((lim) => (
                        <li key={lim}>{lim}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </CollapsiblePrimitive.Content>
    </CollapsiblePrimitive.Root>
  );
}
