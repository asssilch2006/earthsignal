import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { describe, expect, it, vi } from "vitest";
import {
  AnomalyBarChart,
  ComparisonChart,
  EXTREMES_NOT_VERIFIED_MESSAGE,
  EarthcareProfileChart,
  EvidenceSeriesChart,
  ExtremeIndexChart,
  RegionalSlopeBarChart,
  StatisticCard,
  TimeSeriesChart,
  buildConfidenceBandSeries,
  computeSeasonalAnomalies,
} from "@/charts";
import { buildApiUrl } from "@/services/api/client";
import { buildMockEarthcareProfile, buildMockEvidence } from "@/services/mocks/fixtures/evidence";
import { buildMockTrendResult } from "@/services/mocks/fixtures/trend";
import type { ExtremeIndex, TrendResult } from "@/types/api";

const BASE_PROPS = {
  title: "Sahel JJAS Precipitation",
  unit: "mm/season",
  sourceLine: "NASA GPM IMERG [version to verify], NASA GES DISC / Earthdata",
  methodLine: "Theil–Sen slope with Modified Mann–Kendall significance test",
  summary: "Illustrative Sahel JJAS precipitation rises slightly between 1998 and 2025.",
};

function makeTrendWithGap(): TrendResult {
  const base = buildMockTrendResult("sahel", 2012, 2016);
  return {
    ...base,
    series: [
      { date: "2012-08-01", year: 2012, value: 410.5, anomaly: -12.3 },
      { date: "2013-08-01", year: 2013, value: null, anomaly: null },
      { date: "2014-08-01", year: 2014, value: 432.8, anomaly: 8.4 },
      { date: "2015-08-01", year: 2015, value: 445.1, anomaly: 18.2 },
      { date: "2016-08-01", year: 2016, value: 451.0, anomaly: 22.0 },
    ],
    trend_line: [
      { date: "2012-08-01", year: 2012, value: 422.8 },
      { date: "2013-08-01", year: 2013, value: 423.6 },
      { date: "2014-08-01", year: 2014, value: 424.4 },
      { date: "2015-08-01", year: 2015, value: 426.9 },
      { date: "2016-08-01", year: 2016, value: 429.0 },
    ],
    band: [
      { date: "2012-08-01", year: 2012, lower: 400.0, upper: 445.6 },
      { date: "2013-08-01", year: 2013, lower: 401.2, upper: 446.0 },
      { date: "2014-08-01", year: 2014, lower: 402.0, upper: 446.8 },
      { date: "2015-08-01", year: 2015, lower: 404.1, upper: 449.7 },
      { date: "2016-08-01", year: 2016, lower: 406.0, upper: 452.0 },
    ],
  };
}

describe("confidenceBand pure helper", () => {
  it("builds a stacked transparent lower series plus width (upper - lower) series at 15% opacity", () => {
    const [lowerSeries, widthSeries] = buildConfidenceBandSeries(
      [
        { lower: 390.5, upper: 420.5 },
        { lower: null, upper: null },
        { lower: 400, upper: 415.25 },
      ],
      "#00B8FF"
    );

    expect(lowerSeries.stack).toBe(widthSeries.stack);
    expect(lowerSeries.data).toEqual([390.5, null, 400]);
    expect(widthSeries.data).toEqual([30, null, 15.25]);
    expect(lowerSeries.lineStyle.opacity).toBe(0);
    expect(widthSeries.lineStyle.opacity).toBe(0);
    expect(widthSeries.areaStyle?.color).toBe("rgba(0, 184, 255, 0.15)");
    expect(lowerSeries.animation).toBe(false);
    expect(widthSeries.animation).toBe(false);
    expect(lowerSeries.connectNulls).toBe(false);
    expect(widthSeries.connectNulls).toBe(false);
  });
});

describe("Chart required summary guard in dev", () => {
  it("throws in dev when summary is empty or whitespace across chart components", () => {
    const consoleErrorSpy = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const trend = makeTrendWithGap();
    const earthcare = buildMockEarthcareProfile("ana-sahel-1998-2025");

    try {
      expect(() =>
        render(
          <TimeSeriesChart
            {...BASE_PROPS}
            summary=""
            trend={trend}
            showTrendLine
            onShowTrendLineChange={vi.fn()}
          />
        )
      ).toThrow(/summary/i);

      expect(() =>
        render(<ComparisonChart {...BASE_PROPS} summary="   " results={[trend]} />)
      ).toThrow(/summary/i);

      expect(() =>
        render(
          <MemoryRouter>
            <ExtremeIndexChart {...BASE_PROPS} summary="" extremes={null} />
          </MemoryRouter>
        )
      ).toThrow(/summary/i);

      expect(() =>
        render(<EarthcareProfileChart {...BASE_PROPS} summary="" evidence={earthcare} />)
      ).toThrow(/summary/i);
    } finally {
      consoleErrorSpy.mockRestore();
    }
  });
});

describe("TimeSeriesChart accessibility, zoom controls, and table parity", () => {
  it("exposes exact plotted values and 'missing' gaps in the toggled HTML table with title caption", async () => {
    const user = userEvent.setup();
    const onToggleTrend = vi.fn();
    const trend = makeTrendWithGap();

    render(
      <TimeSeriesChart
        {...BASE_PROPS}
        trend={trend}
        showTrendLine
        onShowTrendLineChange={onToggleTrend}
        variableLabel="Precipitation"
      />
    );

    const region = screen.getByRole("region", { name: BASE_PROPS.title });
    expect(region).toBeInTheDocument();
    expect(screen.getByText(BASE_PROPS.summary)).toBeInTheDocument();
    expect(screen.getByText(`Unit: ${BASE_PROPS.unit}`)).toBeInTheDocument();
    expect(screen.getByText(`Source: ${BASE_PROPS.sourceLine}`)).toBeInTheDocument();

    // External keyboard zoom controls
    expect(screen.getByRole("button", { name: "Zoom in" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Zoom out" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Reset zoom" })).toBeInTheDocument();

    // Controlled trend toggle
    await user.click(screen.getByRole("switch", { name: "Show trend line" }));
    expect(onToggleTrend).toHaveBeenCalledWith(false);

    // Table toggle exposes exact same numbers and "missing" for null
    const tableBtn = screen.getByRole("button", { name: /View as table/i });
    expect(tableBtn).toHaveAttribute("aria-expanded", "false");
    await user.click(tableBtn);
    expect(tableBtn).toHaveAttribute("aria-expanded", "true");

    const table = screen.getByRole("table", { name: BASE_PROPS.title });
    expect(table).toBeInTheDocument();
    expect(
      within(table).getByRole("columnheader", { name: "Precipitation (mm/season)" })
    ).toBeInTheDocument();

    // Verify exact plotted numbers and missing value
    expect(within(table).getByText("410.5")).toBeInTheDocument();
    expect(within(table).getByText("432.8")).toBeInTheDocument();
    expect(within(table).getByText("445.1")).toBeInTheDocument();
    expect(within(table).getByText("451.0")).toBeInTheDocument();
    const missingCells = within(table).getAllByText("missing");
    expect(missingCells.length).toBeGreaterThanOrEqual(1);
  });
});

describe("ComparisonChart 3-series cap, multi-cue legend buttons, and table", () => {
  it("throws when passed 4 series", () => {
    const consoleErrorSpy = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const fourSeries = [
      buildMockTrendResult("sahel", 2020, 2025),
      buildMockTrendResult("western", 2020, 2025),
      buildMockTrendResult("central", 2020, 2025),
      buildMockTrendResult("eastern", 2020, 2025),
    ];

    try {
      expect(() => render(<ComparisonChart {...BASE_PROPS} results={fourSeries} />)).toThrow(
        /maximum of 3 series/i
      );
    } finally {
      consoleErrorSpy.mockRestore();
    }
  });

  it("renders interactive legend buttons with non-color cues and matching HTML table values", async () => {
    const user = userEvent.setup();
    const threeSeries = [
      buildMockTrendResult("western", 2022, 2025),
      buildMockTrendResult("central", 2022, 2025),
      buildMockTrendResult("eastern", 2022, 2025),
    ];

    render(<ComparisonChart {...BASE_PROPS} results={threeSeries} />);

    const westernLegendBtn = screen.getByRole("button", { name: /Western Sahel/i });
    expect(westernLegendBtn).toHaveAttribute("aria-pressed", "true");
    await user.click(westernLegendBtn);
    expect(westernLegendBtn).toHaveAttribute("aria-pressed", "false");

    await user.click(screen.getByRole("button", { name: /View as table/i }));
    const table = screen.getByRole("table", { name: BASE_PROPS.title });
    const firstVal = threeSeries[0]?.series[0]?.value;
    expect(firstVal).not.toBeNull();
    if (firstVal !== null && firstVal !== undefined) {
      expect(within(table).getByText(firstVal.toFixed(1))).toBeInTheDocument();
    }
  });
});

describe("StatisticCard semantics, null placeholder, significance chips, and state gating", () => {
  it("renders '[value]' when value is null inside a <dl>/<dt>/<dd> block", () => {
    const { container } = render(
      <StatisticCard
        label="Theil–Sen Slope"
        value={null}
        unit="mm/year"
        method="Theil–Sen median slope"
        state="success"
        significant={false}
      />
    );

    const dl = container.querySelector("dl");
    expect(dl).not.toBeNull();
    expect(dl?.querySelector("dt")).toHaveTextContent("Theil–Sen Slope");
    const dd = dl?.querySelector("dd");
    expect(dd).toHaveTextContent("[value]");
    expect(dd).toHaveTextContent("mm/year");
    expect(dd).toHaveTextContent("Not significant");
  });

  it("displays Significant at 95% when significant is true and delegates non-success states to StateView", () => {
    const { rerender } = render(
      <StatisticCard
        label="Theil–Sen Slope"
        value={2.45}
        unit="mm/year"
        method="Theil–Sen median slope"
        state="success"
        significant
        formatValue={(v) => `+${v.toFixed(2)}`}
      />
    );

    expect(screen.getByText("+2.45")).toBeInTheDocument();
    expect(screen.getByText("Significant at 95%")).toBeInTheDocument();

    rerender(
      <StatisticCard
        label="Theil–Sen Slope"
        value={2.45}
        unit="mm/year"
        method="Theil–Sen median slope"
        state="no_data"
      />
    );

    expect(screen.queryByText("+2.45")).not.toBeInTheDocument();
    expect(
      screen.getByText(/No verified data for this variable and period\./i)
    ).toBeInTheDocument();
  });
});

describe("ExtremeIndexChart not-verified fallback and single-unit radio selector", () => {
  it("renders dataset_not_verified state with exact daily-data message when extremes is null", () => {
    render(
      <MemoryRouter>
        <ExtremeIndexChart {...BASE_PROPS} extremes={null} />
      </MemoryRouter>
    );

    expect(screen.getByText(EXTREMES_NOT_VERIFIED_MESSAGE)).toBeInTheDocument();
    expect(screen.getByRole("region", { name: BASE_PROPS.title })).toHaveAttribute(
      "data-state",
      "dataset_not_verified"
    );
  });

  it("switches single-unit index charts via radio group and displays threshold note + table", async () => {
    const user = userEvent.setup();
    const extremes: ExtremeIndex[] = [
      {
        index: "rx1day",
        label: "Rx1day",
        unit: "mm/day",
        sens_slope: 0.42,
        p_value: 0.041,
        series: [
          { year: 2023, value: 44.2 },
          { year: 2024, value: 48.6 },
        ],
        threshold_note: "Maximum single-day JJAS rainfall total per season.",
      },
      {
        index: "cdd",
        label: "CDD",
        unit: "days",
        sens_slope: -0.15,
        p_value: 0.28,
        series: [
          { year: 2023, value: 11.0 },
          { year: 2024, value: 9.5 },
        ],
        threshold_note: "Maximum consecutive dry days (< 1 mm/day) within JJAS.",
      },
    ];

    render(
      <MemoryRouter>
        <ExtremeIndexChart {...BASE_PROPS} title="Daily Extreme Indices" extremes={extremes} />
      </MemoryRouter>
    );

    expect(screen.getByText("Maximum single-day JJAS rainfall total per season.")).toBeInTheDocument();
    expect(screen.getByText("Unit: mm/day")).toBeInTheDocument();

    await user.click(screen.getByRole("radio", { name: /CDD \(days\)/i }));
    expect(
      screen.getByText("Maximum consecutive dry days (< 1 mm/day) within JJAS.")
    ).toBeInTheDocument();
    expect(screen.getByText("Unit: days")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /View as table/i }));
    const table = screen.getByRole("table", { name: /Daily Extreme Indices — CDD/i });
    expect(within(table).getByText("11.0")).toBeInTheDocument();
    expect(within(table).getByText("9.5")).toBeInTheDocument();
  });
});

describe("AnomalyBarChart, RegionalSlopeBarChart, EvidenceSeriesChart, and buildApiUrl", () => {
  it("computes seasonal anomalies without interpolating missing gaps and exposes them in the anomaly table", async () => {
    const user = userEvent.setup();
    const trend = makeTrendWithGap();
    const computed = computeSeasonalAnomalies(trend);
    expect(computed.missingCount).toBe(1);
    expect(computed.aboveCount).toBe(3);
    expect(computed.belowCount).toBe(1);

    render(
      <AnomalyBarChart
        {...BASE_PROPS}
        title="Sahel Seasonal Anomalies"
        unit="mm"
        trend={trend}
      />
    );

    expect(screen.getByRole("heading", { name: "Sahel Seasonal Anomalies" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Zoom in" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /View anomaly table/i }));
    const table = screen.getByRole("table", { name: "Sahel Seasonal Anomalies" });
    expect(within(table).getByText("−12.3")).toBeInTheDocument();
    expect(within(table).getByText("+22.0")).toBeInTheDocument();
    expect(within(table).getAllByText("missing").length).toBeGreaterThanOrEqual(2);
  });

  it("renders RegionalSlopeBarChart with accessible slope table disclosure", async () => {
    const user = userEvent.setup();
    const results = [
      buildMockTrendResult("western", 1998, 2025),
      buildMockTrendResult("central", 1998, 2025),
    ];

    render(
      <RegionalSlopeBarChart
        {...BASE_PROPS}
        title="Sub-regional Slope Comparison"
        unit="mm/season/yr"
        results={results}
      />
    );

    await user.click(screen.getByRole("button", { name: /View slope table/i }));
    const table = screen.getByRole("table", { name: "Sub-regional Slope Comparison" });
    expect(within(table).getByText("Western Sahel")).toBeInTheDocument();
    expect(within(table).getByText("Central Sahel")).toBeInTheDocument();
  });

  it("renders EvidenceSeriesChart with rainfall overlay switch and series table", async () => {
    const user = userEvent.setup();
    const moisture = buildMockEvidence("ana-sahel-1998-2025", "moisture");

    render(
      <EvidenceSeriesChart
        {...BASE_PROPS}
        title="Moisture Co-Variability"
        unit="kg/m²"
        evidence={moisture}
      />
    );

    const overlaySwitch = screen.getByRole("switch", { name: /Show JJAS rainfall overlay/i });
    expect(overlaySwitch).toHaveAttribute("aria-checked", "true");
    await user.click(overlaySwitch);
    expect(overlaySwitch).toHaveAttribute("aria-checked", "false");

    await user.click(screen.getByRole("button", { name: /View series table/i }));
    const table = screen.getByRole("table", { name: "Moisture Co-Variability" });
    expect(within(table).getByText(moisture.series![0]!.date)).toBeInTheDocument();
  });

  it("deduplicates /api/v1 prefix in buildApiUrl while preserving relative paths", () => {
    expect(buildApiUrl("", "/api/v1/datasets")).toBe("/api/v1/datasets");
    expect(buildApiUrl("http://localhost:8000", "/api/v1/datasets")).toBe(
      "http://localhost:8000/api/v1/datasets"
    );
    expect(buildApiUrl("http://localhost:8000/api/v1", "/api/v1/analyses/trend")).toBe(
      "http://localhost:8000/api/v1/analyses/trend"
    );
    expect(buildApiUrl("http://localhost:8000/api/v1/", "/api/v1/datasets")).toBe(
      "http://localhost:8000/api/v1/datasets"
    );
  });
});

