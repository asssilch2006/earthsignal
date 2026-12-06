import type { EChartsCoreOption } from "echarts";
import { ChevronDown, ChevronUp, RotateCcw, Table2, ZoomIn, ZoomOut } from "lucide-react";
import { useCallback, useId, useMemo, useRef, useState } from "react";
import { IllustrativeTag } from "@/components/domain/MockBadge";
import { Button } from "@/components/ui/Button";
import type { EvidenceResult } from "@/types/api";
import {
  assertNonEmptySummary,
  readChartThemeColors,
  type BaseChartAccessibilityProps,
} from "./chartA11y";
import { EChart, type EChartHandle } from "./EChart";

export interface EarthcareProfileChartProps extends BaseChartAccessibilityProps {
  /** ESA/JAXA EarthCARE vertical extinction profile evidence payload. */
  evidence: EvidenceResult;
  /** Optional explicit accessible label for the figure image (names variable, date, and location). */
  figureAriaLabel?: string;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function formatOverpassLocation(overpass: EvidenceResult["overpass"]): string {
  if (!overpass) return "Sahel study area";
  if (overpass.location) return overpass.location;
  const latDir = overpass.lat >= 0 ? "N" : "S";
  const lonDir = overpass.lon >= 0 ? "E" : "W";
  return `${Math.abs(overpass.lat).toFixed(2)}°${latDir}, ${Math.abs(overpass.lon).toFixed(2)}°${lonDir}`;
}

/**
 * Present-day (2024–2025) ESA/JAXA EarthCARE vertical-profile chart (altitude on Y axis in km,
 * along-track overpass time on X axis) with required chart accessibility contract, animation-off rule,
 * role="img" figure label naming variable/date/location, and HTML table data path.
 */
export function EarthcareProfileChart({
  title,
  unit,
  sourceLine,
  methodLine,
  summary,
  evidence,
  figureAriaLabel,
}: EarthcareProfileChartProps) {
  assertNonEmptySummary(summary, "EarthcareProfileChart");

  const titleId = useId();
  const chartRef = useRef<EChartHandle | null>(null);
  const [tableOpen, setTableOpen] = useState(false);
  const [zoomRange, setZoomRange] = useState<{ start: number; end: number }>({
    start: 0,
    end: 100,
  });
  const profile = useMemo(() => evidence.profile ?? [], [evidence.profile]);
  const hasTimestamps = useMemo(() => profile.some((pt) => Boolean(pt.time_utc)), [profile]);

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

  const resolvedAriaLabel = useMemo(() => {
    if (figureAriaLabel) return figureAriaLabel;
    const datePart = evidence.overpass?.date ?? "2024–2025 present-day overpass";
    const locationPart = formatOverpassLocation(evidence.overpass);
    return `${evidence.variable} vertical profile on ${datePart} over ${locationPart} (${unit}). ${summary}`;
  }, [evidence.overpass, evidence.variable, figureAriaLabel, summary, unit]);

  const option = useMemo<EChartsCoreOption>(() => {
    const theme = readChartThemeColors();
    const xLabels = profile.map((pt, idx) => pt.time_utc ?? `T+${idx + 1}`);
    const maxExtinction = Math.max(0.2, ...profile.map((pt) => pt.value));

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
          const pt = idx >= 0 ? profile[idx] : undefined;
          if (!pt) return "";
          const timeLine = pt.time_utc ? `<strong>${escapeHtml(pt.time_utc)} UTC</strong><br/>` : "";
          return `${timeLine}Altitude: ${pt.altitude_km.toFixed(1)} km<br/>Extinction: ${pt.value.toFixed(
            3
          )} ${escapeHtml(unit)}`;
        },
      },
      grid: { left: 16, right: 16, top: 24, bottom: 52, containLabel: true },
      xAxis: {
        type: "category",
        name: hasTimestamps ? "Overpass time (UTC)" : "Along-track sample",
        nameLocation: "middle",
        nameGap: 34,
        nameTextStyle: { color: theme.text, fontSize: 12 },
        data: xLabels,
        axisLine: { lineStyle: { color: theme.controlBorder } },
        axisLabel: { color: theme.text, fontSize: 12 },
      },
      yAxis: [
        {
          type: "value",
          name: "Altitude (km)",
          nameLocation: "middle",
          nameGap: 44,
          nameTextStyle: { color: theme.text, fontSize: 12 },
          min: 0,
          max: 14,
          axisLine: { lineStyle: { color: theme.controlBorder } },
          splitLine: { lineStyle: { color: theme.decorativeBorder } },
          axisLabel: { color: theme.text, fontSize: 12, formatter: "{value} km" },
        },
        {
          type: "value",
          name: `Extinction (${unit})`,
          nameLocation: "middle",
          nameGap: 46,
          nameTextStyle: { color: theme.series2, fontSize: 12 },
          min: 0,
          max: Number((maxExtinction * 1.25).toFixed(2)),
          axisLine: { lineStyle: { color: theme.controlBorder } },
          splitLine: { show: false },
          axisLabel: { color: theme.series2, fontSize: 12 },
        },
      ],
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
          name: "Curtain altitude (km)",
          type: "line",
          yAxisIndex: 0,
          data: profile.map((pt) => pt.altitude_km),
          symbol: "circle",
          symbolSize: 8,
          connectNulls: false,
          animation: false,
          lineStyle: { color: theme.series1, width: 2.5, type: "solid" },
          itemStyle: { color: theme.series1 },
          areaStyle: { color: "rgba(0, 184, 255, 0.12)" },
        },
        {
          name: `355 nm extinction (${unit})`,
          type: "line",
          yAxisIndex: 1,
          data: profile.map((pt) => pt.value),
          symbol: "diamond",
          symbolSize: 7,
          connectNulls: false,
          animation: false,
          lineStyle: { color: theme.series2, width: 2, type: "dashed" },
          itemStyle: { color: theme.series2 },
        },
      ],
    };
  }, [hasTimestamps, profile, unit, zoomRange.end, zoomRange.start]);

  return (
    <div role="region" aria-labelledby={titleId} className="flex flex-col gap-3">
      {/* Required accessibility header: summary first, then title, unit, source, method */}
      <div className="flex flex-col gap-1.5">
        <p className="text-xs leading-relaxed text-[#F2F5F7]">{summary}</p>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 id={titleId} className="font-display text-base font-bold text-[#F2F5F7]">
            {title}
          </h3>
          {evidence.provenance.is_illustrative && <IllustrativeTag uppercase />}
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#B5C8CE]">
          <span>Unit: {unit} (altitude in km)</span>
          <span aria-hidden="true">·</span>
          <span>Source: {sourceLine}</span>
          <span aria-hidden="true">·</span>
          <span>Method: {methodLine}</span>
        </div>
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
        ariaLabel={resolvedAriaLabel}
        heightClassName="min-h-[240px] h-[260px]"
        onDataZoom={(start, end) =>
          setZoomRange({ start: Math.round(start), end: Math.round(end) })
        }
      />

      {/* Canvas is not keyboard-navigable. The "View as table" <table> IS the keyboard and screen-reader data path. */}
      <div className="flex justify-end">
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
        <div className="overflow-x-auto rounded-[8px] border border-[#5C8A94] bg-[#04161A]">
          <table className="w-full border-collapse text-left text-xs tabular-nums">
            <caption className="bg-[#0B2228] px-3 py-2 text-left font-display text-xs font-bold text-[#F2F5F7]">
              {title}
            </caption>
            <thead className="bg-[#0B2228] text-[#F2F5F7]">
              <tr>
                {hasTimestamps && (
                  <th scope="col" className="px-3 py-2 font-semibold">
                    Time (UTC)
                  </th>
                )}
                <th scope="col" className="px-3 py-2 font-semibold">
                  Altitude (km)
                </th>
                <th scope="col" className="px-3 py-2 font-semibold">
                  Extinction ({unit})
                </th>
              </tr>
            </thead>
            <tbody>
              {profile.map((pt, idx) => (
                <tr
                  key={`${pt.altitude_km}-${pt.time_utc ?? idx}`}
                  className="border-t border-[#3E6B75] text-[#F2F5F7]"
                >
                  {hasTimestamps && (
                    <th scope="row" className="px-3 py-2 font-semibold">
                      {pt.time_utc ?? "—"}
                    </th>
                  )}
                  <td className="px-3 py-2 font-semibold">{pt.altitude_km.toFixed(1)}</td>
                  <td className="px-3 py-2">{pt.value.toFixed(3)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
