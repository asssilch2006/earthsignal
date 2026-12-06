import { hexToRgba } from "./chartA11y";

export interface ConfidenceBandPoint {
  lower: number | null;
  upper: number | null;
}

export interface ConfidenceBandOptions {
  /** Stack group identifier uniting the transparent lower series and width series. */
  stackId?: string;
  baseName?: string;
  bandName?: string;
  /** Fill opacity for the shaded confidence envelope (default 0.15 = 15%). */
  opacity?: number;
}

export interface ConfidenceBandSeriesItem {
  name: string;
  type: "line";
  stack: string;
  data: Array<number | null>;
  symbol: "none";
  connectNulls: false;
  silent: true;
  animation: false;
  lineStyle: { opacity: 0; width: 0 };
  itemStyle?: { opacity: 0 };
  areaStyle?: { color: string };
  tooltip: { show: false };
}

/**
 * Pure helper that constructs ECharts stacked-area series for a 95% confidence band.
 *
 * Implementation note (stacked area technique):
 * ECharts does not provide a native [lower, upper] range-area series. We represent the
 * band as two stacked line series sharing `stackId`:
 *   1. A transparent lower-bound baseline series (`lower`, no stroke, no fill).
 *   2. A width series (`upper - lower`, clamped to >= 0) stacked directly above the baseline
 *      and filled at 15% opacity of the specified Bioluminescence color (`rgba(..., 0.15)`).
 * Missing/null intervals emit `null` in both series with `connectNulls: false` so gaps stay honest.
 */
export function buildConfidenceBandSeries(
  bandData: ReadonlyArray<ConfidenceBandPoint | null | undefined>,
  color: string,
  options: ConfidenceBandOptions = {}
): [ConfidenceBandSeriesItem, ConfidenceBandSeriesItem] {
  const stackId = options.stackId ?? "confidence-band";
  const baseName = options.baseName ?? "95% confidence band lower";
  const bandName = options.bandName ?? "95% confidence band";
  const opacity = options.opacity ?? 0.15;

  const lowerData: Array<number | null> = [];
  const widthData: Array<number | null> = [];

  for (const pt of bandData) {
    if (!pt || pt.lower === null || pt.upper === null) {
      lowerData.push(null);
      widthData.push(null);
    } else {
      const lower = Number(pt.lower.toFixed(4));
      const width = Number(Math.max(0, pt.upper - pt.lower).toFixed(4));
      lowerData.push(lower);
      widthData.push(width);
    }
  }

  const lowerSeries: ConfidenceBandSeriesItem = {
    name: baseName,
    type: "line",
    stack: stackId,
    data: lowerData,
    symbol: "none",
    connectNulls: false,
    silent: true,
    animation: false,
    lineStyle: { opacity: 0, width: 0 },
    itemStyle: { opacity: 0 },
    tooltip: { show: false },
  };

  const widthSeries: ConfidenceBandSeriesItem = {
    name: bandName,
    type: "line",
    stack: stackId,
    data: widthData,
    symbol: "none",
    connectNulls: false,
    silent: true,
    animation: false,
    lineStyle: { opacity: 0, width: 0 },
    areaStyle: { color: hexToRgba(color, opacity) },
    tooltip: { show: false },
  };

  return [lowerSeries, widthSeries];
}
