import type { EChartsCoreOption } from "echarts";
import { ChevronDown, ChevronUp, RotateCcw, Table2, ZoomIn, ZoomOut } from "lucide-react";
import { useCallback, useId, useMemo, useRef, useState } from "react";
import { IllustrativeTag } from "@/components/domain/MockBadge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Toggle } from "@/components/ui/Toggle";
import type { TrendResult } from "@/types/api";
import {
  assertNonEmptySummary,
  readChartThemeColors,
  type BaseChartAccessibilityProps,
} from "./chartA11y";
import { buildConfidenceBandSeries } from "./confidenceBand";
import { EChart, type EChartHandle } from "./EChart";

export interface TimeSeriesChartProps extends BaseChartAccessibilityProps {
  /** Trend analysis result from the EarthSignal API or illustrative fixtures. */
  trend: TrendResult;
  /** Controlled toggle state for the dashed gold trend line and 95% confidence band. */
  showTrendLine: boolean;
  /** Parent callback invoked when the user toggles the trend line switch. */
  onShowTrendLineChange: (checked: boolean) => void;
  /** Display name for the plotted variable column in the data table (e.g. "Precipitation"). */
  variableLabel?: string;
  /** Optional contextual unit line displayed above the chart (defaults to `unit`). */
  unitLine?: string;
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
 * Primary seasonal time-series chart with observations (solid aqua + circles),
 * optional parent-controlled Theil–Sen trend line (dashed gold, no markers),
 * 15%-opacity aqua 95% confidence band via stacked area, conditional 2014 TRMM -> GPM
 * marker, touch-friendly tooltips, dataZoom + keyboard zoom buttons, and accessible table.
 */
export function TimeSeriesChart({
  title,
  unit,
  sourceLine,
  methodLine,
  summary,
  trend,
  showTrendLine,
  onShowTrendLineChange,
  variableLabel = "Precipitation",
  unitLine,
}: TimeSeriesChartProps) {
  assertNonEmptySummary(summary, "TimeSeriesChart");

  const titleId = useId();
  const chartRef = useRef<EChartHandle | null>(null);
  const [tableOpen, setTableOpen] = useState(false);
  const [zoomRange, setZoomRange] = useState<{ start: number; end: number }>({
    start: 0,
    end: 100,
  });

  const rows = useMemo(() => {
    return trend.series.map((pt, idx) => {
      const line = trend.trend_line[idx] ?? null;
      const band = trend.band[idx] ?? null;
      return {
        date: pt.date,
        label: resolvePointLabel(pt),
        value: pt.value,
        anomaly: pt.anomaly ?? null,
        trendValue: line ? line.value : null,
        lower: band ? band.lower : null,
        upper: band ? band.upper : null,
      };
    });
  }, [trend.band, trend.series, trend.trend_line]);

  const hasAnyAnomaly = useMemo(() => rows.some((r) => r.anomaly !== null), [rows]);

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
    const xLabels = rows.map((r) => r.label);
    const observationValues = rows.map((r) => r.value);
    const trendValues = rows.map((r) => r.trendValue);

    // Stacked area confidence band: transparent lower series + width (upper - lower) filled at 15% aqua.
    const bandSeries = showTrendLine
      ? buildConfidenceBandSeries(
          rows.map((r) => ({ lower: r.lower, upper: r.upper })),
          theme.series1,
          {
            stackId: "sahel-ci-95",
            baseName: "95% confidence band base",
            bandName: "95% confidence band",
            opacity: 0.15,
          }
        )
      : [];

    // Omit 2014 marker entirely when breakpoint_2014 is null; never claim a break without data.
    const showBreakpoint2014 =
      trend.breakpoint_2014 !== null && xLabels.includes("2014");

    return {
      backgroundColor: theme.surface,
      animation: false,
      aria: { enabled: true },
      tooltip: {
        trigger: "axis",
        triggerOn: "mousemove|click",
        alwaysShowContent: false,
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
          const row = idx >= 0 ? rows[idx] : undefined;
          if (!row) return "";

          const lines: string[] = [
            `<strong>${escapeHtml(row.date)}</strong>`,
            `${escapeHtml(variableLabel)}: ${
              row.value !== null ? `${row.value.toFixed(1)} ${escapeHtml(unit)}` : "missing"
            }`,
          ];

          if (row.anomaly !== null) {
            const sign = row.anomaly >= 0 ? "+" : "";
            lines.push(`Anomaly: ${sign}${row.anomaly.toFixed(1)} ${escapeHtml(unit)}`);
          }

          if (showTrendLine && row.trendValue !== null) {
            lines.push(`Trend line: ${row.trendValue.toFixed(1)} ${escapeHtml(unit)}`);
          }

          return lines.join("<br/>");
        },
      },
      legend: {
        top: 4,
        right: 8,
        textStyle: { color: theme.text, fontSize: 12 },
        data: showTrendLine ? ["Observations", "Trend line"] : ["Observations"],
      },
      grid: { left: 16, right: 20, top: 44, bottom: 72, containLabel: true },
      xAxis: {
        type: "category",
        data: xLabels,
        axisLine: { lineStyle: { color: theme.controlBorder } },
        axisTick: { lineStyle: { color: theme.controlBorder } },
        axisLabel: { color: theme.text, fontSize: 12 },
      },
      yAxis: {
        type: "value",
        name: unit,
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
        {
          type: "slider",
          xAxisIndex: 0,
          height: 22,
          bottom: 12,
          start: zoomRange.start,
          end: zoomRange.end,
          borderColor: theme.controlBorder,
          backgroundColor: theme.bg,
          fillerColor: "rgba(0, 184, 255, 0.15)",
          handleStyle: { color: theme.series1, borderColor: theme.text },
          textStyle: { color: theme.text, fontSize: 12 },
        },
      ],
      series: [
        ...bandSeries,
        ...(showTrendLine
          ? [
              {
                name: "Trend line",
                type: "line",
                data: trendValues,
                symbol: "none",
                showSymbol: false,
                connectNulls: false,
                animation: false,
                lineStyle: { color: theme.series2, width: 2, type: "dashed" },
                itemStyle: { color: theme.series2 },
              },
            ]
          : []),
        {
          name: "Observations",
          type: "line",
          data: observationValues,
          symbol: "circle",
          symbolSize: 7,
          connectNulls: false,
          animation: false,
          lineStyle: { color: theme.series1, width: 2.5, type: "solid" },
          itemStyle: { color: theme.series1 },
          ...(showBreakpoint2014
            ? {
                markLine: {
                  silent: true,
                  symbol: "none",
                  animation: false,
                  data: [
                    {
                      xAxis: "2014",
                      lineStyle: {
                        color: theme.series3,
                        type: "dashed",
                        width: 1.5,
                      },
                      label: {
                        formatter: "TRMM → GPM transition",
                        color: theme.text,
                        backgroundColor: theme.surface,
                        padding: [2, 6],
                        fontSize: 12,
                        position: "insideEndTop",
                      },
                    },
                  ],
                },
              }
            : {}),
        },
      ],
    };
  }, [rows, showTrendLine, trend.breakpoint_2014, unit, variableLabel, zoomRange.end, zoomRange.start]);

  return (
    <Card tone="navy" className="border border-[#5C8A94]">
      <div role="region" aria-labelledby={titleId} className="flex flex-col gap-4">
        {/* Required accessibility header: summary sentence first, then title, unit, source, method */}
        <div className="flex flex-col gap-2">
          <p className="text-sm leading-relaxed text-[#F2F5F7]">{summary}</p>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <h2 id={titleId} className="font-display text-lg font-bold text-[#F2F5F7]">
                {title}
              </h2>
              {trend.provenance.is_illustrative && <IllustrativeTag uppercase />}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Toggle
                label="Show trend line"
                checked={showTrendLine}
                onCheckedChange={onShowTrendLineChange}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#B5C8CE]">
            <span>Unit: {unitLine ?? unit}</span>
            <span aria-hidden="true">·</span>
            <span>Source: {sourceLine}</span>
            <span aria-hidden="true">·</span>
            <span>Method: {methodLine}</span>
          </div>
        </div>

        {/* Keyboard-accessible 44px zoom controls outside the canvas (shown everywhere) */}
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
          ariaLabel={`${title} (${unit}). ${summary}`}
          heightClassName="min-h-[240px] h-[280px] sm:h-[360px]"
          onDataZoom={(start, end) =>
            setZoomRange({ start: Math.round(start), end: Math.round(end) })
          }
        />

        {/* Canvas is not keyboard-navigable. The "View as table" <table> IS the keyboard and screen-reader data path. */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#3E6B75] pt-3 text-xs text-[#B5C8CE]">
          <span>
            Series: Aqua solid line with circles (observations) · Gold dashed line (trend) · 15%
            aqua band (95% CI)
            {trend.breakpoint_2014 !== null ? " · Pearl dashed line (2014 TRMM → GPM transition)" : ""}
          </span>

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
          <div className="max-h-72 overflow-x-auto rounded-[8px] border border-[#5C8A94] bg-[#04161A]">
            <table className="w-full border-collapse text-left text-xs tabular-nums">
              <caption className="bg-[#0B2228] px-3 py-2 text-left font-display text-xs font-bold text-[#F2F5F7]">
                {title}
              </caption>
              <thead className="sticky top-0 bg-[#0B2228] text-[#F2F5F7]">
                <tr>
                  <th scope="col" className="px-3 py-2 font-semibold">
                    Date
                  </th>
                  <th scope="col" className="px-3 py-2 font-semibold">
                    {variableLabel} ({unit})
                  </th>
                  {hasAnyAnomaly && (
                    <th scope="col" className="px-3 py-2 font-semibold">
                      Anomaly ({unit})
                    </th>
                  )}
                  <th scope="col" className="px-3 py-2 font-semibold">
                    Trend ({unit})
                  </th>
                  <th scope="col" className="px-3 py-2 font-semibold">
                    95% confidence band ({unit})
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.date} className="border-t border-[#3E6B75] text-[#F2F5F7]">
                    <th scope="row" className="px-3 py-2 font-semibold">
                      {row.date}
                    </th>
                    <td className="px-3 py-2">
                      {row.value !== null ? row.value.toFixed(1) : "missing"}
                    </td>
                    {hasAnyAnomaly && (
                      <td className="px-3 py-2">
                        {row.anomaly !== null
                          ? `${row.anomaly >= 0 ? "+" : ""}${row.anomaly.toFixed(1)}`
                          : "missing"}
                      </td>
                    )}
                    <td className="px-3 py-2">
                      {row.trendValue !== null ? row.trendValue.toFixed(1) : "missing"}
                    </td>
                    <td className="px-3 py-2">
                      {row.lower !== null && row.upper !== null
                        ? `${row.lower.toFixed(1)} – ${row.upper.toFixed(1)}`
                        : "missing"}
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
