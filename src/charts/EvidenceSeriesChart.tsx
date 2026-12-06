import type { EChartsCoreOption } from "echarts";
import { ChevronDown, ChevronUp, RotateCcw, Table2, ZoomIn, ZoomOut } from "lucide-react";
import { useCallback, useId, useMemo, useRef, useState } from "react";
import { IllustrativeTag } from "@/components/domain/MockBadge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import type { EvidenceResult } from "@/types/api";
import {
  assertNonEmptySummary,
  readChartThemeColors,
  type BaseChartAccessibilityProps,
} from "./chartA11y";
import { EChart, type EChartHandle } from "./EChart";

export interface EvidenceSeriesChartProps extends BaseChartAccessibilityProps {
  evidence: EvidenceResult;
  secondaryLabel?: string;
  secondaryUnit?: string;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function resolvePointLabel(pt: { date: string; year?: number }): string {
  if (typeof pt.year === "number") return String(pt.year);
  return pt.date.slice(0, 4);
}

/**
 * Interactive dual-cue Atmospheric Investigator chart combining a seasonal bar series
 * for the atmospheric variable (aqua #00B8FF) with an optional toggleable dashed line
 * overlay for paired JJAS precipitation (gold #FFD166).
 */
export function EvidenceSeriesChart({
  title,
  unit,
  sourceLine,
  methodLine,
  summary,
  evidence,
  secondaryLabel = "JJAS seasonal precipitation",
  secondaryUnit = "mm",
}: EvidenceSeriesChartProps) {
  assertNonEmptySummary(summary, "EvidenceSeriesChart");

  const titleId = useId();
  const chartRef = useRef<EChartHandle | null>(null);
  const [tableOpen, setTableOpen] = useState(false);
  const [showRainfallOverlay, setShowRainfallOverlay] = useState(true);
  const [zoomRange, setZoomRange] = useState<{ start: number; end: number }>({
    start: 0,
    end: 100,
  });

  const series = useMemo(() => evidence.series ?? [], [evidence.series]);
  const hasSecondarySeries = useMemo(
    () => series.some((pt) => typeof pt.secondary_value === "number"),
    [series]
  );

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

  const option = useMemo<EChartsCoreOption>(() => {
    const theme = readChartThemeColors();
    const xLabels = series.map((pt) => resolvePointLabel(pt));

    const yAxes: Record<string, unknown>[] = [
      {
        type: "value",
        name: unit,
        scale: true,
        nameTextStyle: { color: theme.text, fontSize: 12, padding: [0, 0, 0, 12] },
        axisLine: { lineStyle: { color: theme.controlBorder } },
        splitLine: { lineStyle: { color: theme.decorativeBorder } },
        axisLabel: { color: theme.text, fontSize: 12 },
      },
    ];

    const chartSeries: Record<string, unknown>[] = [
      {
        name: evidence.variable,
        type: "bar",
        yAxisIndex: 0,
        barMaxWidth: 24,
        data: series.map((pt) => pt.value),
        itemStyle: {
          color: theme.series1,
          borderRadius: [3, 3, 0, 0],
        },
        animation: false,
      },
    ];

    if (hasSecondarySeries && showRainfallOverlay) {
      yAxes.push({
        type: "value",
        name: secondaryUnit,
        scale: true,
        nameTextStyle: { color: theme.series2, fontSize: 12, padding: [0, 12, 0, 0] },
        axisLine: { lineStyle: { color: theme.controlBorder } },
        splitLine: { show: false },
        axisLabel: { color: theme.text, fontSize: 12 },
      });

      chartSeries.push({
        name: secondaryLabel,
        type: "line",
        yAxisIndex: 1,
        data: series.map((pt) => pt.secondary_value ?? null),
        symbol: "circle",
        symbolSize: 6,
        connectNulls: false,
        lineStyle: { color: theme.series2, width: 2.25, type: "dashed" },
        itemStyle: { color: theme.series2 },
        animation: false,
      });
    }

    return {
      backgroundColor: theme.surface,
      animation: false,
      aria: { enabled: true },
      tooltip: {
        trigger: "axis",
        axisPointer: { type: "cross" },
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
          const pt = series[idx];
          if (!pt) return "";

          const primaryText =
            pt.value !== null ? `${pt.value.toFixed(2)} ${escapeHtml(unit)}` : "missing";
          const lines = [
            `<strong>${escapeHtml(pt.date)}</strong>`,
            `${escapeHtml(evidence.variable)}: ${primaryText}`,
          ];
          if (hasSecondarySeries && showRainfallOverlay) {
            const secText =
              pt.secondary_value !== null && pt.secondary_value !== undefined
                ? `${pt.secondary_value.toFixed(1)} ${escapeHtml(secondaryUnit)}`
                : "missing";
            lines.push(`${escapeHtml(secondaryLabel)}: ${secText}`);
          }
          return lines.join("<br/>");
        },
      },
      grid: {
        left: 16,
        right: hasSecondarySeries && showRainfallOverlay ? 24 : 20,
        top: 28,
        bottom: 36,
        containLabel: true,
      },
      xAxis: {
        type: "category",
        data: xLabels,
        axisLine: { lineStyle: { color: theme.controlBorder } },
        axisTick: { lineStyle: { color: theme.controlBorder } },
        axisLabel: { color: theme.text, fontSize: 12 },
      },
      yAxis: yAxes,
      dataZoom: [
        {
          type: "inside",
          xAxisIndex: 0,
          start: zoomRange.start,
          end: zoomRange.end,
        },
      ],
      series: chartSeries,
    };
  }, [
    evidence.variable,
    hasSecondarySeries,
    secondaryLabel,
    secondaryUnit,
    series,
    showRainfallOverlay,
    unit,
    zoomRange.end,
    zoomRange.start,
  ]);

  return (
    <Card tone="navy" className="border border-[#3E6B75] bg-[#04161A]">
      <div role="region" aria-labelledby={titleId} className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <p className="text-sm leading-relaxed text-[#F2F5F7]">{summary}</p>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <h3 id={titleId} className="font-display text-base font-bold text-[#F2F5F7]">
                {title}
              </h3>
              {evidence.provenance.is_illustrative && <IllustrativeTag uppercase />}
            </div>

            {hasSecondarySeries && (
              <button
                type="button"
                role="switch"
                aria-checked={showRainfallOverlay}
                onClick={() => setShowRainfallOverlay((prev) => !prev)}
                className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-[8px] border border-[#5C8A94] bg-[#0B2228] px-3 py-1.5 text-xs font-semibold text-[#F2F5F7] hover:border-[#00B8FF] focus-visible:outline-2 focus-visible:outline-[#00B8FF] focus-visible:outline-offset-2"
              >
                <span
                  aria-hidden="true"
                  className={`inline-block h-3 w-3 rounded-[2px] border ${
                    showRainfallOverlay
                      ? "border-[#FFD166] bg-[#FFD166]"
                      : "border-[#5C8A94] bg-transparent"
                  }`}
                />
                <span>Show JJAS rainfall overlay</span>
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#B5C8CE]">
            <span>Unit: {unit}</span>
            <span aria-hidden="true">·</span>
            <span>Source: {sourceLine}</span>
            <span aria-hidden="true">·</span>
            <span>Method: {methodLine}</span>
          </div>
        </div>

        {/* Non-color-only legend */}
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#B5C8CE]">
          <span className="inline-flex items-center gap-2">
            <span aria-hidden="true" className="inline-block h-3 w-3 rounded-[2px] bg-[#00B8FF]" />
            <span>Bars: {evidence.variable} ({unit})</span>
          </span>
          {hasSecondarySeries && showRainfallOverlay && (
            <span className="inline-flex items-center gap-2">
              <span
                aria-hidden="true"
                className="inline-block w-5 border-t-2 border-dashed border-[#FFD166]"
              />
              <span>Dashed line: {secondaryLabel} ({secondaryUnit})</span>
            </span>
          )}
        </div>

        {/* Keyboard-accessible 44px zoom controls everywhere */}
        <div
          role="group"
          aria-label="Atmospheric series zoom controls"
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
          ariaLabel={`${title} (${unit}). ${summary}`}
          heightClassName="min-h-[240px] h-[260px] sm:h-[310px]"
          onDataZoom={(start, end) =>
            setZoomRange({ start: Math.round(start), end: Math.round(end) })
          }
        />

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#3E6B75] pt-3 text-xs text-[#B5C8CE]">
          <span>
            Seasonal bars ({unit})
            {hasSecondarySeries && showRainfallOverlay
              ? ` paired with dashed ${secondaryLabel} (${secondaryUnit})`
              : ""}
          </span>
          <Button
            variant="secondary"
            size="sm"
            aria-expanded={tableOpen}
            onClick={() => setTableOpen((prev) => !prev)}
          >
            <Table2 className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            <span>View series table</span>
            {tableOpen ? (
              <ChevronUp className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            ) : (
              <ChevronDown className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            )}
          </Button>
        </div>

        {tableOpen && (
          <div className="max-h-64 overflow-x-auto rounded-[8px] border border-[#5C8A94] bg-[#0B2228]">
            <table className="w-full border-collapse text-left text-xs tabular-nums">
              <caption className="bg-[#04161A] px-3 py-2 text-left font-display text-xs font-bold text-[#F2F5F7]">
                {title}
              </caption>
              <thead className="sticky top-0 bg-[#04161A] text-[#F2F5F7]">
                <tr>
                  <th scope="col" className="px-3 py-2 font-semibold">
                    Date
                  </th>
                  <th scope="col" className="px-3 py-2 font-semibold">
                    {evidence.variable} ({unit})
                  </th>
                  {hasSecondarySeries && (
                    <th scope="col" className="px-3 py-2 font-semibold">
                      {secondaryLabel} ({secondaryUnit})
                    </th>
                  )}
                </tr>
              </thead>
              <tbody>
                {series.map((pt) => (
                  <tr key={pt.date} className="border-t border-[#3E6B75] text-[#F2F5F7]">
                    <th scope="row" className="px-3 py-2 font-semibold">
                      {pt.date}
                    </th>
                    <td className="px-3 py-2">
                      {pt.value !== null ? pt.value.toFixed(2) : "missing"}
                    </td>
                    {hasSecondarySeries && (
                      <td className="px-3 py-2">
                        {pt.secondary_value !== null && pt.secondary_value !== undefined
                          ? pt.secondary_value.toFixed(1)
                          : "missing"}
                      </td>
                    )}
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
