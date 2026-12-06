import type { EChartsCoreOption } from "echarts";
import { ChevronDown, ChevronUp, RotateCcw, Table2, ZoomIn, ZoomOut } from "lucide-react";
import { useCallback, useId, useMemo, useRef, useState } from "react";
import { IllustrativeTag } from "@/components/domain/MockBadge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import type { RegionId } from "@/lib/constants";
import { getRegionLabel } from "@/lib/utils";
import type { TrendResult } from "@/types/api";
import {
  assertNonEmptySummary,
  readChartThemeColors,
  type BaseChartAccessibilityProps,
} from "./chartA11y";
import { EChart, type EChartHandle } from "./EChart";

export interface ComparisonChartProps extends BaseChartAccessibilityProps {
  /** Up to 3 regional TrendResult series. Throws if more than 3 series are supplied. */
  results: TrendResult[];
  hoveredRegionId?: RegionId | null;
  onHoverRegion?: (regionId: RegionId | null) => void;
}

interface SeriesCue {
  lineType: "solid" | "dashed" | "dotted";
  lineLabel: string;
  symbol: "circle" | "rect" | "triangle";
  symbolLabel: string;
  color: string;
}

// Non-color-first encoding: line style + marker shape come first; Bioluminescence chart trio
// (aqua #00B8FF, gold #FFD166, pearl #F2F5F7) is the third cue. Lilac and mint are excluded.
const SERIES_CUES: readonly [SeriesCue, SeriesCue, SeriesCue] = [
  {
    lineType: "solid",
    lineLabel: "solid line",
    symbol: "circle",
    symbolLabel: "circle marker",
    color: "#00B8FF",
  },
  {
    lineType: "dashed",
    lineLabel: "dashed line",
    symbol: "rect",
    symbolLabel: "square marker",
    color: "#FFD166",
  },
  {
    lineType: "dotted",
    lineLabel: "dotted line",
    symbol: "triangle",
    symbolLabel: "triangle marker",
    color: "#F2F5F7",
  },
];

function LegendSwatch({ cue }: { cue: SeriesCue }) {
  const dashArray =
    cue.lineType === "dashed" ? "6 3" : cue.lineType === "dotted" ? "2 3" : undefined;

  return (
    <svg width="34" height="14" viewBox="0 0 34 14" aria-hidden="true" className="shrink-0">
      <line
        x1="1"
        y1="7"
        x2="33"
        y2="7"
        stroke={cue.color}
        strokeWidth="2.25"
        strokeDasharray={dashArray}
      />
      {cue.symbol === "circle" && <circle cx="17" cy="7" r="3.5" fill={cue.color} />}
      {cue.symbol === "rect" && <rect x="13.5" y="3.5" width="7" height="7" fill={cue.color} />}
      {cue.symbol === "triangle" && <polygon points="17,2.5 21.5,11 12.5,11" fill={cue.color} />}
    </svg>
  );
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
 * Multi-line comparison chart supporting at most 3 series with distinct line style,
 * marker shape, and Bioluminescence chart trio color, interactive HTML legend buttons,
 * and an accessible HTML data table disclosure.
 */
export function ComparisonChart({
  title,
  unit,
  sourceLine,
  methodLine,
  summary,
  results,
  hoveredRegionId = null,
  onHoverRegion,
}: ComparisonChartProps) {
  assertNonEmptySummary(summary, "ComparisonChart");

  if (results.length > 3) {
    throw new Error(
      `ComparisonChart supports a maximum of 3 series; received ${results.length} series.`
    );
  }

  const titleId = useId();
  const chartRef = useRef<EChartHandle | null>(null);
  const [tableOpen, setTableOpen] = useState(false);
  const [hiddenSeriesIds, setHiddenSeriesIds] = useState<string[]>([]);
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

  const toggleSeries = (seriesKey: string) => {
    setHiddenSeriesIds((prev) =>
      prev.includes(seriesKey) ? prev.filter((id) => id !== seriesKey) : [...prev, seriesKey]
    );
  };

  const seriesMeta = useMemo(() => {
    const regionCueIndex: Partial<Record<RegionId, number>> = {
      western: 0,
      central: 1,
      eastern: 2,
    };
    return results.map((trend, idx) => {
      const mappedIdx = regionCueIndex[trend.region_id];
      const cue = SERIES_CUES[mappedIdx ?? idx] ?? SERIES_CUES[0];
      return {
        key: trend.id || `${trend.region_id}-${idx}`,
        trend,
        label: getRegionLabel(trend.region_id),
        cue,
      };
    });
  }, [results]);

  const xLabels = useMemo(
    () => results[0]?.series.map((pt) => resolvePointLabel(pt)) ?? [],
    [results]
  );

  const option = useMemo<EChartsCoreOption>(() => {
    const theme = readChartThemeColors();
    const visibleItems = seriesMeta.filter((item) => !hiddenSeriesIds.includes(item.key));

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
          const dateLabel = results[0]?.series[idx]?.date ?? xLabels[idx] ?? "";
          if (!dateLabel) return "";

          const lines: string[] = [`<strong>${escapeHtml(dateLabel)}</strong>`];
          for (const item of visibleItems) {
            const pt = item.trend.series[idx];
            const valText =
              pt && pt.value !== null
                ? `${pt.value.toFixed(1)} ${escapeHtml(unit)}`
                : "missing";
            lines.push(`${escapeHtml(item.label)}: ${valText}`);
          }
          return lines.join("<br/>");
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
      ],
      series: visibleItems.map((item) => {
        const isHighlighted = hoveredRegionId === item.trend.region_id;
        return {
          name: item.label,
          type: "line",
          data: item.trend.series.map((p) => p.value),
          symbol: item.cue.symbol,
          symbolSize: isHighlighted ? 9 : 7,
          connectNulls: false,
          animation: false,
          lineStyle: {
            color: item.cue.color,
            type: item.cue.lineType,
            width: isHighlighted ? 3.5 : hoveredRegionId ? 1.5 : 2.25,
          },
          itemStyle: { color: item.cue.color },
        };
      }),
    };
  }, [hiddenSeriesIds, hoveredRegionId, results, seriesMeta, unit, xLabels, zoomRange.end, zoomRange.start]);

  const anyIllustrative = results.some((r) => r.provenance.is_illustrative);

  return (
    <Card tone="navy" className="border border-[#5C8A94]">
      <div role="region" aria-labelledby={titleId} className="flex flex-col gap-4">
        {/* Required accessibility header: summary first, then title, unit, source, method */}
        <div className="flex flex-col gap-2">
          <p className="text-sm leading-relaxed text-[#F2F5F7]">{summary}</p>

          <div className="flex flex-wrap items-center gap-2">
            <h2 id={titleId} className="font-display text-lg font-bold text-[#F2F5F7]">
              {title}
            </h2>
            {anyIllustrative && <IllustrativeTag uppercase />}
          </div>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#B5C8CE]">
            <span>Unit: {unit}</span>
            <span aria-hidden="true">·</span>
            <span>Source: {sourceLine}</span>
            <span aria-hidden="true">·</span>
            <span>Method: {methodLine}</span>
          </div>
        </div>

        {/* Interactive HTML legend: real toggle buttons with line-style + marker samples (not color alone) */}
        <div
          role="group"
          aria-label="Toggle comparison series visibility"
          className="flex flex-wrap items-center gap-2"
        >
          {seriesMeta.map((item) => {
            const isVisible = !hiddenSeriesIds.includes(item.key);
            return (
              <button
                key={item.key}
                type="button"
                aria-pressed={isVisible}
                onClick={() => toggleSeries(item.key)}
                onMouseEnter={() => onHoverRegion?.(item.trend.region_id)}
                onMouseLeave={() => onHoverRegion?.(null)}
                onFocus={() => onHoverRegion?.(item.trend.region_id)}
                onBlur={() => onHoverRegion?.(null)}
                className={`inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center gap-2 rounded-[8px] border px-3 py-1.5 text-xs font-semibold focus-visible:outline-2 focus-visible:outline-[#00B8FF] focus-visible:outline-offset-2 ${
                  isVisible
                    ? "border-[#5C8A94] bg-[#04161A] text-[#F2F5F7] hover:border-[#00B8FF]"
                    : "border-[#3E6B75] bg-[#0B2228] text-[#8FA8AF] line-through"
                }`}
              >
                <LegendSwatch cue={item.cue} />
                <span>{item.label}</span>
                <span className="sr-only">
                  ({item.cue.lineLabel}, {item.cue.symbolLabel})
                </span>
              </button>
            );
          })}
        </div>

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
          ariaLabel={`${title} (${unit}). ${summary}`}
          heightClassName="min-h-[240px] h-[260px] sm:h-[340px]"
          onDataZoom={(start, end) =>
            setZoomRange({ start: Math.round(start), end: Math.round(end) })
          }
          onPointHover={(seriesName) => {
            if (!onHoverRegion) return;
            if (!seriesName) {
              onHoverRegion(null);
              return;
            }
            const matched = seriesMeta.find((s) => s.label === seriesName);
            onHoverRegion(matched ? matched.trend.region_id : null);
          }}
        />

        {/* Canvas is not keyboard-navigable. The "View as table" <table> IS the keyboard and screen-reader data path. */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#3E6B75] pt-3 text-xs text-[#B5C8CE]">
          <span>
            {seriesMeta
              .map((s) => `${s.label}: ${s.cue.lineLabel}, ${s.cue.symbolLabel}`)
              .join(" · ")}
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

        {tableOpen && results[0] && (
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
                  {seriesMeta.map((item) => (
                    <th key={item.key} scope="col" className="px-3 py-2 font-semibold">
                      {item.label} ({unit})
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {results[0].series.map((row, idx) => (
                  <tr key={row.date} className="border-t border-[#3E6B75] text-[#F2F5F7]">
                    <th scope="row" className="px-3 py-2 font-semibold">
                      {row.date}
                    </th>
                    {seriesMeta.map((item) => {
                      const pt = item.trend.series[idx];
                      return (
                        <td key={item.key} className="px-3 py-2">
                          {pt && pt.value !== null ? pt.value.toFixed(1) : "missing"}
                        </td>
                      );
                    })}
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
