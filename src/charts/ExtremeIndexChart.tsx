import type { EChartsCoreOption } from "echarts";
import { ChevronDown, ChevronUp, Circle, RotateCcw, Table2, ZoomIn, ZoomOut } from "lucide-react";
import { useCallback, useId, useMemo, useRef, useState } from "react";
import { EmptyState } from "@/components/domain/EmptyState";
import { IllustrativeTag } from "@/components/domain/MockBadge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import type { ExtremeIndex } from "@/types/api";
import {
  assertNonEmptySummary,
  readChartThemeColors,
  type BaseChartAccessibilityProps,
} from "./chartA11y";
import { EChart, type EChartHandle } from "./EChart";

export const EXTREMES_NOT_VERIFIED_MESSAGE =
  "Extreme indices require verified daily data. They cannot be calculated from monthly data." as const;

const INDEX_DEFAULT_LABELS: Record<ExtremeIndex["index"], string> = {
  rx1day: "Rx1day (Max 1-day precipitation)",
  r95p: "R95p (Very wet days total)",
  sdii: "SDII (Simple daily intensity index)",
  cdd: "CDD (Consecutive dry days)",
};

export interface ExtremeIndexChartProps extends BaseChartAccessibilityProps {
  /** Daily extreme precipitation indices; null renders the dataset_not_verified state. */
  extremes: ExtremeIndex[] | null;
  isIllustrative?: boolean;
  onSeeDatasetStatus?: () => void;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

/**
 * Single-axis daily extreme precipitation index chart.
 * Rx1day, R95p, SDII, and CDD carry incompatible physical units and are NEVER plotted on one axis:
 * users switch one index at a time via a semantic radio group.
 * When `extremes` is null, renders the `dataset_not_verified` state with the exact daily-data caveat.
 */
export function ExtremeIndexChart({
  title,
  unit,
  sourceLine,
  methodLine,
  summary,
  extremes,
  isIllustrative = true,
  onSeeDatasetStatus,
}: ExtremeIndexChartProps) {
  assertNonEmptySummary(summary, "ExtremeIndexChart");

  const titleId = useId();
  const radioGroupName = useId();
  const chartRef = useRef<EChartHandle | null>(null);
  const [selectedIndexKey, setSelectedIndexKey] = useState<ExtremeIndex["index"] | null>(null);
  const [tableOpen, setTableOpen] = useState(false);
  const [zoomRange, setZoomRange] = useState<{ start: number; end: number }>({
    start: 0,
    end: 100,
  });

  const applyZoomRange = useCallback((nextStart: number, nextEnd: number) => {
    const clampedStart = Math.max(0, Math.min(90, Math.round(nextStart)));
    const clampedEnd = Math.min(100, Math.max(clampedStart + 10, Math.round(nextEnd)));
    setZoomRange({ start: clampedStart, end: clampedEnd });
    chartRef.current?.dispatchAction({
      type: "dataZoom",
      start: clampedStart,
      end: clampedEnd,
    });
  }, []);

  const handleZoomIn = useCallback(() => {
    const span = zoomRange.end - zoomRange.start;
    if (span <= 15) return;
    const step = Math.max(5, span * 0.15);
    applyZoomRange(zoomRange.start + step, zoomRange.end - step);
  }, [applyZoomRange, zoomRange.end, zoomRange.start]);

  const handleZoomOut = useCallback(() => {
    const span = zoomRange.end - zoomRange.start;
    const step = Math.max(10, span * 0.2);
    applyZoomRange(zoomRange.start - step, zoomRange.end + step);
  }, [applyZoomRange, zoomRange.end, zoomRange.start]);

  const handleResetZoom = useCallback(() => {
    setZoomRange({ start: 0, end: 100 });
    chartRef.current?.dispatchAction({ type: "restore" });
  }, []);

  const activeIndex = useMemo<ExtremeIndex | null>(() => {
    if (!extremes || extremes.length === 0) return null;
    if (selectedIndexKey) {
      const found = extremes.find((item) => item.index === selectedIndexKey);
      if (found) return found;
    }
    return extremes[0] ?? null;
  }, [extremes, selectedIndexKey]);

  const activeLabel = activeIndex
    ? (activeIndex.label ?? INDEX_DEFAULT_LABELS[activeIndex.index])
    : "";
  const activeUnit = activeIndex?.unit ?? unit;

  const option = useMemo<EChartsCoreOption>(() => {
    const theme = readChartThemeColors();
    if (!activeIndex) {
      return { backgroundColor: theme.surface, animation: false, aria: { enabled: true }, series: [] };
    }

    const years = activeIndex.series.map((pt) => String(pt.year));
    const values = activeIndex.series.map((pt) => pt.value);

    return {
      backgroundColor: theme.surface,
      animation: false,
      aria: { enabled: true },
      tooltip: {
        trigger: "axis",
        triggerOn: "mousemove|click",
        confine: true,
        backgroundColor: theme.surface,
        borderColor: theme.controlBorder,
        borderWidth: 1,
        textStyle: {
          color: theme.text,
          fontSize: 12,
          fontFamily: "Inter Variable, Inter, sans-serif",
        },
        formatter: (params: unknown) => {
          const list = Array.isArray(params) ? params : [params];
          const first = list[0] as { dataIndex?: number } | undefined;
          const idx = typeof first?.dataIndex === "number" ? first.dataIndex : -1;
          const pt = idx >= 0 ? activeIndex.series[idx] : undefined;
          if (!pt) return "";
          const valText =
            pt.value !== null ? `${pt.value.toFixed(1)} ${escapeHtml(activeUnit)}` : "missing";
          return `<strong>${escapeHtml(pt.date ?? String(pt.year))}</strong><br/>${escapeHtml(
            activeLabel
          )}: ${valText}`;
        },
      },
      grid: { left: 16, right: 20, top: 32, bottom: 36, containLabel: true },
      xAxis: {
        type: "category",
        data: years,
        axisLine: { lineStyle: { color: theme.controlBorder } },
        axisTick: { lineStyle: { color: theme.controlBorder } },
        axisLabel: { color: theme.text, fontSize: 12 },
      },
      yAxis: {
        type: "value",
        name: activeUnit,
        nameTextStyle: { color: theme.text, fontSize: 12, padding: [0, 0, 0, 12] },
        axisLine: { lineStyle: { color: theme.controlBorder } },
        splitLine: { lineStyle: { color: theme.decorativeBorder } },
        axisLabel: { color: theme.text, fontSize: 12 },
      },
      dataZoom: [
        {
          type: "inside",
          xAxisIndex: 0,
          start: zoomRange.start,
          end: zoomRange.end,
        },
      ],
      series: [
        {
          name: activeLabel,
          type: "line",
          data: values,
          symbol: "circle",
          symbolSize: 7,
          connectNulls: false,
          animation: false,
          lineStyle: { color: theme.series1, width: 2.5, type: "solid" },
          itemStyle: { color: theme.series1 },
        },
      ],
    };
  }, [activeIndex, activeLabel, activeUnit, zoomRange.end, zoomRange.start]);

  if (!activeIndex || !extremes || extremes.length === 0) {
    return (
      <Card tone="navy" className="border border-[#5C8A94]">
        <div
          role="region"
          aria-labelledby={titleId}
          data-state="dataset_not_verified"
          className="flex flex-col gap-4"
        >
          <div className="flex flex-col gap-1.5">
            <p className="text-sm leading-relaxed text-[#F2F5F7]">{summary}</p>
            <h2 id={titleId} className="font-display text-lg font-bold text-[#F2F5F7]">
              {title}
            </h2>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#B5C8CE]">
              <span>Unit: {unit}</span>
              <span aria-hidden="true">·</span>
              <span>Source: {sourceLine}</span>
              <span aria-hidden="true">·</span>
              <span>Method: {methodLine}</span>
            </div>
          </div>

          <EmptyState
            icon={<Circle className="h-5 w-5 text-[#8FA8AF]" strokeWidth={1.75} />}
            heading="Dataset not verified for daily extreme indices."
            message={EXTREMES_NOT_VERIFIED_MESSAGE}
            actionLabel="See dataset status."
            onAction={onSeeDatasetStatus}
            actionHref={onSeeDatasetStatus ? undefined : "/"}
          />
        </div>
      </Card>
    );
  }

  return (
    <Card tone="navy" className="border border-[#5C8A94]">
      <div role="region" aria-labelledby={titleId} className="flex flex-col gap-4">
        {/* Required accessibility header: summary first, then title, unit, source, method */}
        <div className="flex flex-col gap-2">
          <p className="text-sm leading-relaxed text-[#F2F5F7]">{summary}</p>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <h2 id={titleId} className="font-display text-lg font-bold text-[#F2F5F7]">
                {title}
              </h2>
              {isIllustrative && <IllustrativeTag uppercase />}
            </div>
            <span className="text-xs font-semibold text-[#F2F5F7] tabular-nums">
              Theil–Sen: {activeIndex.sens_slope >= 0 ? "+" : ""}
              {activeIndex.sens_slope.toFixed(2)} {activeUnit}/yr (p ={" "}
              {activeIndex.p_value.toFixed(3)})
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#B5C8CE]">
            <span>Unit: {activeUnit}</span>
            <span aria-hidden="true">·</span>
            <span>Source: {sourceLine}</span>
            <span aria-hidden="true">·</span>
            <span>Method: {methodLine}</span>
          </div>
        </div>

        {/* Single-index radio selector so incompatible units are never plotted on one axis */}
        <fieldset className="flex flex-wrap items-center gap-2 border-0 p-0">
          <legend className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#B5C8CE]">
            Select extreme precipitation index (one unit per chart)
          </legend>
          {extremes.map((item) => {
            const checked = item.index === activeIndex.index;
            const labelText = item.label ?? INDEX_DEFAULT_LABELS[item.index];
            return (
              <label
                key={item.index}
                className={`inline-flex min-h-[44px] cursor-pointer items-center gap-1 rounded-[8px] border pl-1 pr-3 py-1 text-xs font-semibold ${
                  checked
                    ? "border-2 border-[#00B8FF] bg-[#04161A] text-[#F2F5F7]"
                    : "border-[#5C8A94] bg-[#04161A] text-[#B5C8CE] hover:border-[#00B8FF] hover:text-[#F2F5F7]"
                }`}
              >
                <span className="relative inline-flex h-11 w-11 shrink-0 items-center justify-center">
                  <input
                    type="radio"
                    name={radioGroupName}
                    value={item.index}
                    checked={checked}
                    onChange={() => setSelectedIndexKey(item.index)}
                    className="absolute inset-0 h-11 w-11 cursor-pointer appearance-none rounded-[8px] focus-visible:outline-2 focus-visible:outline-[#00B8FF] focus-visible:outline-offset-2"
                  />
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none flex h-4 w-4 items-center justify-center rounded-full border-2 ${
                      checked ? "border-[#00B8FF]" : "border-[#5C8A94]"
                    }`}
                  >
                    {checked && <span className="h-2 w-2 rounded-full bg-[#00B8FF]" />}
                  </span>
                </span>
                <span>
                  {labelText} ({item.unit})
                </span>
              </label>
            );
          })}
        </fieldset>

        {/* Keyboard-accessible 44px zoom controls everywhere */}
        <div
          role="group"
          aria-label="Chart zoom controls"
          className="flex flex-wrap items-center justify-between gap-2"
        >
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={handleZoomIn}
              className="min-h-[44px] min-w-[44px] xl:min-h-[44px] xl:min-w-[44px]"
            >
              <ZoomIn className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span>Zoom in</span>
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={handleZoomOut}
              className="min-h-[44px] min-w-[44px] xl:min-h-[44px] xl:min-w-[44px]"
            >
              <ZoomOut className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span>Zoom out</span>
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={handleResetZoom}
              className="min-h-[44px] min-w-[44px] xl:min-h-[44px] xl:min-w-[44px]"
            >
              <RotateCcw className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span>Reset zoom</span>
            </Button>
          </div>
          <span className="text-xs text-[#B5C8CE] tabular-nums">
            Visible window: {zoomRange.start}%–{zoomRange.end}%
          </span>
        </div>

        <EChart
          ref={chartRef}
          option={option}
          ariaLabel={`${title} — ${activeLabel} (${activeUnit}). ${summary}`}
          heightClassName="min-h-[240px] h-[260px] sm:h-[300px]"
          onDataZoom={(start, end) =>
            setZoomRange({ start: Math.round(start), end: Math.round(end) })
          }
        />

        {/* Threshold note + View as table disclosure */}
        {/* Canvas is not keyboard-navigable. The "View as table" <table> IS the keyboard and screen-reader data path. */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#3E6B75] pt-3 text-xs text-[#B5C8CE]">
          <p className="m-0">
            <strong className="text-[#F2F5F7]">Threshold note:</strong> {activeIndex.threshold_note}
          </p>

          <Button
            variant="secondary"
            size="sm"
            aria-expanded={tableOpen}
            onClick={() => setTableOpen((prev) => !prev)}
          >
            <Table2 className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            <span>View as table</span>
            {tableOpen ? (
              <ChevronUp className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            ) : (
              <ChevronDown className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            )}
          </Button>
        </div>

        {tableOpen && (
          <div className="max-h-64 overflow-x-auto rounded-[8px] border border-[#5C8A94] bg-[#04161A]">
            <table className="w-full border-collapse text-left text-xs tabular-nums">
              <caption className="bg-[#0B2228] px-3 py-2 text-left font-display text-xs font-bold text-[#F2F5F7]">
                {title} — {activeLabel}
              </caption>
              <thead className="sticky top-0 bg-[#0B2228] text-[#F2F5F7]">
                <tr>
                  <th scope="col" className="px-3 py-2 font-semibold">
                    Year
                  </th>
                  <th scope="col" className="px-3 py-2 font-semibold">
                    {activeLabel} ({activeUnit})
                  </th>
                </tr>
              </thead>
              <tbody>
                {activeIndex.series.map((pt) => (
                  <tr key={pt.year} className="border-t border-[#3E6B75] text-[#F2F5F7]">
                    <th scope="row" className="px-3 py-2 font-semibold">
                      {pt.year}
                    </th>
                    <td className="px-3 py-2">
                      {pt.value !== null ? pt.value.toFixed(1) : "missing"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </Card>
  );
}
