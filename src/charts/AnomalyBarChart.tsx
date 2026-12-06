import type { EChartsCoreOption } from "echarts";
import { ChevronDown, ChevronUp, RotateCcw, Table2, ZoomIn, ZoomOut } from "lucide-react";
import { useCallback, useId, useMemo, useRef, useState } from "react";
import { IllustrativeTag } from "@/components/domain/MockBadge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import type { TrendResult } from "@/types/api";
import {
  assertNonEmptySummary,
  readChartThemeColors,
  type BaseChartAccessibilityProps,
} from "./chartA11y";
import { EChart, type EChartHandle } from "./EChart";

export interface AnomalyBarChartProps extends BaseChartAccessibilityProps {
  trend: TrendResult;
  /** Optional explicit unit line (e.g. "Unit: mm, Sahel 10°N–20°N, 1998–2025"). */
  unitLine?: string;
}

export interface ComputedAnomalyPoint {
  date: string;
  label: string;
  value: number | null;
  anomaly: number | null;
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
 * Derives baseline mean and signed seasonal anomalies from a TrendResult series
 * without interpolating missing seasons.
 */
export function computeSeasonalAnomalies(trend: TrendResult): {
  baselineMean: number | null;
  points: ComputedAnomalyPoint[];
  aboveCount: number;
  belowCount: number;
  missingCount: number;
} {
  const validValues = trend.series
    .map((pt) => pt.value)
    .filter((v): v is number => typeof v === "number" && Number.isFinite(v));

  const baselineMean =
    validValues.length > 0
      ? Number((validValues.reduce((sum, v) => sum + v, 0) / validValues.length).toFixed(1))
      : null;

  let aboveCount = 0;
  let belowCount = 0;
  let missingCount = 0;

  const points: ComputedAnomalyPoint[] = trend.series.map((pt) => {
    let anomaly: number | null = null;
    if (typeof pt.anomaly === "number" && Number.isFinite(pt.anomaly)) {
      anomaly = Number(pt.anomaly.toFixed(1));
    } else if (pt.value !== null && baselineMean !== null) {
      anomaly = Number((pt.value - baselineMean).toFixed(1));
    }

    if (anomaly === null) {
      missingCount += 1;
    } else if (anomaly >= 0) {
      aboveCount += 1;
    } else {
      belowCount += 1;
    }

    return {
      date: pt.date,
      label: resolvePointLabel(pt),
      value: pt.value,
      anomaly,
    };
  });

  return { baselineMean, points, aboveCount, belowCount, missingCount };
}

function formatSignedValue(value: number): string {
  if (value > 0) return `+${value.toFixed(1)}`;
  if (value < 0) return `−${Math.abs(value).toFixed(1)}`;
  return "0.0";
}

/**
 * Interactive seasonal precipitation anomaly bar chart built on ECharts.
 * Positive departures render upward in aqua (#00B8FF) and negative departures render downward in gold (#FFD166)
 * around a crisp pearl (#F2F5F7) zero baseline, paired with explicit sign text, 44px zoom controls,
 * and an accessible HTML data table disclosure.
 */
export function AnomalyBarChart({
  title,
  unit,
  unitLine,
  sourceLine,
  methodLine,
  summary,
  trend,
}: AnomalyBarChartProps) {
  assertNonEmptySummary(summary, "AnomalyBarChart");

  const titleId = useId();
  const chartRef = useRef<EChartHandle | null>(null);
  const [tableOpen, setTableOpen] = useState(false);
  const [zoomRange, setZoomRange] = useState<{ start: number; end: number }>({
    start: 0,
    end: 100,
  });

  const { baselineMean, points, aboveCount, belowCount } = useMemo(
    () => computeSeasonalAnomalies(trend),
    [trend]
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
    const xLabels = points.map((pt) => pt.label);

    const barData = points.map((pt) => {
      if (pt.anomaly === null) return null;
      const isPositive = pt.anomaly >= 0;
      return {
        value: pt.anomaly,
        itemStyle: {
          color: isPositive ? theme.series1 : theme.series2,
          borderRadius: isPositive ? [3, 3, 0, 0] : [0, 0, 3, 3],
        },
      };
    });

    return {
      backgroundColor: theme.surface,
      animation: false,
      aria: { enabled: true },
      tooltip: {
        trigger: "axis",
        axisPointer: { type: "shadow" },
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
          const pt = points[idx];
          if (!pt) return "";

          const observedText =
            pt.value !== null ? `${pt.value.toFixed(1)} ${escapeHtml(unit)}` : "missing";
          const anomalyText =
            pt.anomaly !== null
              ? `${formatSignedValue(pt.anomaly)} ${escapeHtml(unit)} (${
                  pt.anomaly >= 0 ? "above mean" : "below mean"
                })`
              : "missing";
          const meanText =
            baselineMean !== null ? `${baselineMean.toFixed(1)} ${escapeHtml(unit)}` : "—";

          return [
            `<strong>${escapeHtml(pt.date)}</strong>`,
            `Seasonal departure: ${anomalyText}`,
            `Observed total: ${observedText}`,
            `Period baseline mean: ${meanText}`,
          ].join("<br/>");
        },
      },
      grid: { left: 16, right: 20, top: 28, bottom: 36, containLabel: true },
      xAxis: {
        type: "category",
        data: xLabels,
        axisLine: { lineStyle: { color: theme.controlBorder } },
        axisTick: { lineStyle: { color: theme.controlBorder } },
        axisLabel: { color: theme.text, fontSize: 12 },
      },
      yAxis: {
        type: "value",
        name: `Anomaly (${unit})`,
        nameTextStyle: { color: theme.text, fontSize: 12, padding: [0, 0, 0, 12] },
        axisLine: { lineStyle: { color: theme.controlBorder } },
        splitLine: { lineStyle: { color: theme.decorativeBorder } },
        axisLabel: {
          color: theme.text,
          fontSize: 12,
          formatter: (val: number) => (val > 0 ? `+${val}` : String(val)),
        },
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
          name: "Seasonal anomaly",
          type: "bar",
          data: barData,
          barMaxWidth: 26,
          animation: false,
          markLine: {
            silent: true,
            symbol: ["none", "none"],
            lineStyle: { color: theme.series3, width: 1.5, type: "solid" },
            label: { show: false },
            data: [{ yAxis: 0 }],
          },
        },
      ],
    };
  }, [baselineMean, points, unit, zoomRange.end, zoomRange.start]);

  return (
    <Card tone="navy" className="border border-[#5C8A94]">
      <div role="region" aria-labelledby={titleId} className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <p className="text-sm leading-relaxed text-[#F2F5F7]">{summary}</p>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <h2 id={titleId} className="font-display text-lg font-bold text-[#F2F5F7]">
                {title}
              </h2>
              {trend.provenance.is_illustrative && <IllustrativeTag uppercase />}
            </div>

            {baselineMean !== null && (
              <span className="text-xs text-[#B5C8CE] tabular-nums">
                Baseline mean: <strong className="text-[#F2F5F7]">{baselineMean.toFixed(1)} {unit}</strong>
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#B5C8CE]">
            <span>{unitLine ?? `Unit: ${unit}`}</span>
            <span aria-hidden="true">·</span>
            <span>Source: {sourceLine}</span>
            <span aria-hidden="true">·</span>
            <span>Method: {methodLine}</span>
          </div>
        </div>

        {/* Non-color-only directional legend strip */}
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#B5C8CE] tabular-nums">
          <span className="inline-flex items-center gap-2">
            <span
              aria-hidden="true"
              className="inline-block h-3 w-3 rounded-[2px] bg-[#00B8FF]"
            />
            <span>+ Above period mean ({aboveCount} seasons)</span>
          </span>
          <span className="inline-flex items-center gap-2">
            <span
              aria-hidden="true"
              className="inline-block h-3 w-3 rounded-[2px] bg-[#FFD166]"
            />
            <span>− Below period mean ({belowCount} seasons)</span>
          </span>
          <span className="inline-flex items-center gap-2">
            <span
              aria-hidden="true"
              className="inline-block h-0.5 w-4 bg-[#F2F5F7]"
            />
            <span>0.0 {unit} baseline</span>
          </span>
        </div>

        {/* Keyboard-accessible 44px zoom controls everywhere */}
        <div
          role="group"
          aria-label="Anomaly bar chart zoom controls"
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
          heightClassName="min-h-[240px] h-[260px] sm:h-[320px]"
          onDataZoom={(start, end) =>
            setZoomRange({ start: Math.round(start), end: Math.round(end) })
          }
        />

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#3E6B75] pt-3 text-xs text-[#B5C8CE]">
          <span>Upward aqua bars (+): above period mean · Downward gold bars (−): below period mean</span>
          <Button
            variant="secondary"
            size="sm"
            aria-expanded={tableOpen}
            onClick={() => setTableOpen((prev) => !prev)}
          >
            <Table2 className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            <span>View anomaly table</span>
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
                {title}
              </caption>
              <thead className="sticky top-0 bg-[#0B2228] text-[#F2F5F7]">
                <tr>
                  <th scope="col" className="px-3 py-2 font-semibold">
                    Date
                  </th>
                  <th scope="col" className="px-3 py-2 font-semibold">
                    Observed ({unit})
                  </th>
                  <th scope="col" className="px-3 py-2 font-semibold">
                    Baseline Mean ({unit})
                  </th>
                  <th scope="col" className="px-3 py-2 font-semibold">
                    Anomaly ({unit})
                  </th>
                </tr>
              </thead>
              <tbody>
                {points.map((pt) => (
                  <tr key={pt.date} className="border-t border-[#3E6B75] text-[#F2F5F7]">
                    <th scope="row" className="px-3 py-2 font-semibold">
                      {pt.date}
                    </th>
                    <td className="px-3 py-2">
                      {pt.value !== null ? pt.value.toFixed(1) : "missing"}
                    </td>
                    <td className="px-3 py-2">
                      {baselineMean !== null ? baselineMean.toFixed(1) : "—"}
                    </td>
                    <td className="px-3 py-2">
                      {pt.anomaly !== null ? formatSignedValue(pt.anomaly) : "missing"}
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
