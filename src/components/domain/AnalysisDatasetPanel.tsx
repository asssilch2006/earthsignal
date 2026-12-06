import { Database } from "lucide-react";
import { useId } from "react";
import { IllustrativeTag } from "@/components/domain/MockBadge";
import { StatusBadge } from "@/components/domain/StatusBadge";
import { Card } from "@/components/ui/Card";
import type { Dataset } from "@/types/api";

export interface AnalyticalSummaryMetric {
  label: string;
  value: string;
  unit?: string;
  note?: string;
}

export interface AnalysisDatasetPanelProps {
  heading: string;
  description: string;
  metrics: AnalyticalSummaryMetric[];
  datasets: Dataset[];
  activeDatasetId?: string;
  isIllustrative?: boolean;
}

const ROLE_LABELS: Record<Dataset["role"], string> = {
  core: "Core",
  supporting: "Supporting",
  extension: "Extension",
};

/**
 * Inline analytical breakdown cards and detailed dataset metadata table
 * displayed directly below workspace charts.
 */
export function AnalysisDatasetPanel({
  heading,
  description,
  metrics,
  datasets,
  activeDatasetId,
  isIllustrative = false,
}: AnalysisDatasetPanelProps) {
  const headingId = useId();

  return (
    <Card tone="navy" className="border border-[#5C8A94]">
      <section aria-labelledby={headingId} className="flex flex-col gap-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Database className="h-4 w-4 shrink-0 text-[#00B8FF]" strokeWidth={1.75} aria-hidden="true" />
              <h2 id={headingId} className="font-display text-lg font-bold text-[#F2F5F7]">
                {heading}
              </h2>
              {isIllustrative && <IllustrativeTag uppercase />}
            </div>
            <p className="mt-1 text-xs leading-relaxed text-[#B5C8CE]">{description}</p>
          </div>
        </div>

        {/* Inline analytical summary metrics (<dl> grid, tabular numerals) */}
        {metrics.length > 0 && (
          <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {metrics.map((metric) => (
              <div
                key={metric.label}
                className="flex flex-col justify-between gap-1 rounded-[8px] border border-[#3E6B75] bg-[#04161A] px-3.5 py-3"
              >
                <dt className="text-xs font-semibold text-[#8FA8AF]">{metric.label}</dt>
                <dd className="m-0 flex flex-wrap items-baseline gap-1.5 tabular-nums">
                  <span className="font-display text-lg font-bold text-[#F2F5F7]">
                    {metric.value}
                  </span>
                  {metric.unit && (
                    <span className="text-xs font-medium text-[#8FA8AF]">{metric.unit}</span>
                  )}
                </dd>
                {metric.note && (
                  <p className="m-0 text-xs leading-snug text-[#B5C8CE] tabular-nums">
                    {metric.note}
                  </p>
                )}
              </div>
            ))}
          </dl>
        )}

        {/* Inline dataset details table */}
        {datasets.length > 0 && (
          <div
            tabIndex={0}
            role="region"
            aria-label={`${heading} dataset table`}
            className="overflow-x-auto rounded-[8px] border border-[#3E6B75] bg-[#04161A] focus-visible:outline-2 focus-visible:outline-[#00B8FF] focus-visible:outline-offset-2"
          >
            <table className="w-full border-collapse text-left text-xs tabular-nums">
              <caption className="border-b border-[#3E6B75] bg-[#0B2228] px-4 py-2.5 text-left font-display text-sm font-bold text-[#F2F5F7]">
                Datasets &amp; Verification Lineage
              </caption>
              <thead className="bg-[#04161A] text-[#B5C8CE]">
                <tr>
                  <th scope="col" className="px-4 py-2.5 font-semibold">
                    Dataset
                  </th>
                  <th scope="col" className="px-4 py-2.5 font-semibold">
                    Version
                  </th>
                  <th scope="col" className="px-4 py-2.5 font-semibold">
                    Agency
                  </th>
                  <th scope="col" className="px-4 py-2.5 font-semibold">
                    Period
                  </th>
                  <th scope="col" className="px-4 py-2.5 font-semibold">
                    Resolution
                  </th>
                  <th scope="col" className="px-4 py-2.5 font-semibold">
                    Role
                  </th>
                  <th scope="col" className="px-4 py-2.5 font-semibold">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody>
                {datasets.map((dataset) => {
                  const isActive = activeDatasetId === dataset.id;
                  return (
                    <tr
                      key={dataset.id}
                      className={`border-t border-[#3E6B75] text-[#F2F5F7] ${
                        isActive ? "bg-[#0B2228]" : "bg-[#04161A]"
                      }`}
                    >
                      <th scope="row" className="px-4 py-2.5 font-semibold text-[#F2F5F7]">
                        <span>{dataset.name}</span>
                        {isActive && (
                          <span className="ml-2 text-[11px] font-semibold text-[#00B8FF]">
                            · Active
                          </span>
                        )}
                      </th>
                      <td className="px-4 py-2.5 text-[#B5C8CE]">{dataset.version}</td>
                      <td className="px-4 py-2.5 text-[#B5C8CE]">{dataset.agency}</td>
                      <td className="px-4 py-2.5 text-[#F2F5F7]">
                        {dataset.temporal_coverage.start}–{dataset.temporal_coverage.end}
                      </td>
                      <td className="px-4 py-2.5 text-[#B5C8CE]">
                        {dataset.time_resolutions.join(", ")}
                      </td>
                      <td className="px-4 py-2.5 text-[#B5C8CE]">{ROLE_LABELS[dataset.role]}</td>
                      <td className="px-4 py-2.5">
                        <StatusBadge status={dataset.status} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </Card>
  );
}
