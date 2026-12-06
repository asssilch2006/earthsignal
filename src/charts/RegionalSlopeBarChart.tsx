import type { EChartsCoreOption } from "echarts";
import { ChevronDown, ChevronUp, Table2 } from "lucide-react";
import { useId, useMemo, useState } from "react";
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
import { EChart } from "./EChart";

export interface RegionalSlopeBarChartProps extends BaseChartAccessibilityProps {
  /** Verified regional TrendResult entries (up to 3 subregions). */
  results: TrendResult[];
  hoveredRegionId?: RegionId | null;
  onHoverRegion?: (regionId: RegionId | null) => void;
}

const REGION_BAR_COLORS: Record<string, string> = {
  western: "#00B8FF",
  central: "#FFD166",
  eastern: "#F2F5F7",
};

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function formatSignedSlope(value: number | null): string {
  if (value === null || !Number.isFinite(value)) return "—";
  if (value > 0) return `+${value.toFixed(2)}`;
  if (value < 0) return `−${Math.abs(value).toFixed(2)}`;
  return "0.00";
}

/**
 * Interactive side-by-side Sen's slope bar chart comparing verified Sahel subregions
 * with 95% confidence interval markers, synchronized hover highlighting with map and table,
 * Bioluminescence trio colors, and an accessible HTML table disclosure.
 */
export function RegionalSlopeBarChart({
  title,
  unit,
  sourceLine,
  methodLine,
  summary,
  results,
  hoveredRegionId = null,
  onHoverRegion,
}: RegionalSlopeBarChartProps) {
  assertNonEmptySummary(summary, "RegionalSlopeBarChart");

  const titleId = useId();
  const [tableOpen, setTableOpen] = useState(false);

  const items = useMemo(
    () =>
      results.map((trend, idx) => {
        const fallbackColors = ["#00B8FF", "#FFD166", "#F2F5F7"];
        const color = REGION_BAR_COLORS[trend.region_id] ?? fallbackColors[idx % 3] ?? "#00B8FF";
        return {
          trend,
          label: getRegionLabel(trend.region_id),
          color,
        };
      }),
    [results]
  );

  const option = useMemo<EChartsCoreOption>(() => {
    const theme = readChartThemeColors();
    const labels = items.map((item) => item.label);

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
          const item = items[idx];
          if (!item) return "";
          const { trend } = item;
          const ciText = trend.ci
            ? `[${trend.ci.lower.toFixed(2)}, ${trend.ci.upper.toFixed(2)}] ${escapeHtml(unit)}`
            : "—";
          const pText = trend.p_value !== null ? trend.p_value.toFixed(4) : "—";
          const sigText = trend.significant ? "Significant at 95%" : "Not significant";

          return [
            `<strong>${escapeHtml(item.label)}</strong>`,
            `Sen's slope: ${formatSignedSlope(trend.sens_slope)} ${escapeHtml(unit)}`,
            `95% CI: ${ciText}`,
            `p-value: ${pText} (${sigText})`,
          ].join("<br/>");
        },
      },
      grid: { left: 16, right: 24, top: 32, bottom: 32, containLabel: true },
      xAxis: {
        type: "category",
        data: labels,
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
        axisLabel: {
          color: theme.text,
          fontSize: 12,
          formatter: (val: number) => (val > 0 ? `+${val}` : String(val)),
        },
      },
      series: [
        {
          name: "Sen's slope",
          type: "bar",
          barMaxWidth: 54,
          animation: false,
          label: {
            show: true,
            position: "top",
            color: theme.text,
            fontSize: 12,
            formatter: (params: { dataIndex?: number }) => {
              const item = typeof params.dataIndex === "number" ? items[params.dataIndex] : undefined;
              if (!item) return "";
              const sigMark = item.trend.significant ? " *" : "";
              return `${formatSignedSlope(item.trend.sens_slope)}${sigMark}`;
            },
          },
          markLine: {
            silent: true,
            symbol: ["none", "none"],
            lineStyle: { color: theme.series3, width: 1.5, type: "solid" },
            label: { show: false },
            data: [{ yAxis: 0 }],
          },
          data: items.map((item) => {
            const isHighlighted = hoveredRegionId === item.trend.region_id;
            const isDimmed = hoveredRegionId !== null && !isHighlighted;
            const val = item.trend.sens_slope;
            return {
              name: item.label,
              value: val,
              itemStyle: {
                color: item.color,
                opacity: isDimmed ? 0.45 : 1,
                borderColor: isHighlighted ? "#F2F5F7" : item.color,
                borderWidth: isHighlighted ? 2 : 0,
                borderRadius: val !== null && val >= 0 ? [4, 4, 0, 0] : [0, 0, 4, 4],
              },
            };
          }),
        },
        {
          name: "95% CI upper",
          type: "scatter",
          symbol: "rect",
          symbolSize: [18, 3],
          animation: false,
          itemStyle: { color: theme.text },
          data: items.map((item) => item.trend.ci?.upper ?? null),
        },
        {
          name: "95% CI lower",
          type: "scatter",
          symbol: "rect",
          symbolSize: [18, 3],
          animation: false,
          itemStyle: { color: theme.text },
          data: items.map((item) => item.trend.ci?.lower ?? null),
        },
      ],
    };
  }, [hoveredRegionId, items, unit]);

  const anyIllustrative = results.some((r) => r.provenance.is_illustrative);

  return (
    <Card tone="navy" className="border border-[#5C8A94]">
      <div role="region" aria-labelledby={titleId} className="flex flex-col gap-4">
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

        <EChart
          option={option}
          ariaLabel={`${title} (${unit}). ${summary}`}
          heightClassName="min-h-[240px] h-[280px]"
          onPointHover={(name) => {
            if (!onHoverRegion) return;
            if (!name) {
              onHoverRegion(null);
              return;
            }
            const matched = items.find((item) => item.label === name);
            onHoverRegion(matched ? matched.trend.region_id : null);
          }}
        />

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#3E6B75] pt-3 text-xs text-[#B5C8CE]">
          <span>* Asterisk indicates Modified Mann–Kendall p &lt; 0.05 (95% significance) · Horizontal ticks mark 95% CI bounds</span>
          <Button
            variant="secondary"
            size="sm"
            aria-expanded={tableOpen}
            onClick={() => setTableOpen((prev) => !prev)}
          >
            <Table2 className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            <span>View slope table</span>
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
                    Region
                  </th>
                  <th scope="col" className="px-3 py-2 font-semibold">
                    Sen&apos;s slope ({unit})
                  </th>
                  <th scope="col" className="px-3 py-2 font-semibold">
                    95% CI ({unit})
                  </th>
                  <th scope="col" className="px-3 py-2 font-semibold">
                    p-value
                  </th>
                  <th scope="col" className="px-3 py-2 font-semibold">
                    Significance
                  </th>
                </tr>
              </thead>
              <tbody>
                {items.map(({ trend, label }) => (
                  <tr key={trend.region_id} className="border-t border-[#3E6B75] text-[#F2F5F7]">
                    <th scope="row" className="px-3 py-2 font-semibold">
                      {label}
                    </th>
                    <td className="px-3 py-2">{formatSignedSlope(trend.sens_slope)}</td>
                    <td className="px-3 py-2">
                      {trend.ci
                        ? `[${trend.ci.lower.toFixed(2)}, ${trend.ci.upper.toFixed(2)}]`
                        : "—"}
                    </td>
                    <td className="px-3 py-2">
                      {trend.p_value !== null ? trend.p_value.toFixed(4) : "—"}
                    </td>
                    <td className="px-3 py-2">
                      {trend.significant ? "Significant at 95%" : "Not significant"}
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
