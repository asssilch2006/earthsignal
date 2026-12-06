import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { AppProviders } from "@/App";
import { appRoutes } from "@/app/router";
import { DEFAULT_DRAFT, useDraftStore } from "@/features/investigation/draftStore";
import {
  buildTrendInterpretationTemplate,
  formatSpokenSlope,
  formatSpokenUnit,
  isDatasetVerifiedStatus,
} from "@/features/trend/trendFormatting";
import { buildMockTrendResult } from "@/services/mocks/fixtures/trend";
import { server } from "@/services/mocks/server";

function renderTrendAt(initialEntry = "/workspace/trend") {
  const router = createMemoryRouter(appRoutes, { initialEntries: [initialEntry] });
  const result = render(
    <AppProviders>
      <RouterProvider router={router} />
    </AppProviders>
  );
  return { ...result, router };
}

describe("Trend Explorer formatting helpers", () => {
  it("expands abbreviated units into full spoken words for screen readers", () => {
    expect(formatSpokenUnit("mm/yr")).toBe("millimetres per year");
    expect(formatSpokenUnit("mm/season/yr")).toBe("millimetres per season per year");
    expect(formatSpokenUnit("mm/season")).toBe("millimetres per season");
    expect(formatSpokenUnit("mm")).toBe("millimetres");

    expect(formatSpokenSlope(-1.45, "mm/yr")).toBe("Sen's slope, −1.45 millimetres per year");
    expect(formatSpokenSlope(null, "mm/yr")).toBe("Sen's slope, [value] millimetres per year");
  });

  it("rejects candidate dataset status as unverified", () => {
    expect(isDatasetVerifiedStatus("candidate")).toBe(false);
    expect(isDatasetVerifiedStatus("verified")).toBe(true);
    expect(isDatasetVerifiedStatus("acquired")).toBe(true);
    expect(isDatasetVerifiedStatus("used")).toBe(true);
  });

  it("fills the exact non-causal interpretation template from trend data", () => {
    const trend = buildMockTrendResult("sahel", 1998, 2025);
    const text = buildTrendInterpretationTemplate(trend);
    expect(text).toContain("Observed:");
    expect(text).toContain("Direction: decreasing.");
    expect(text).toContain("Magnitude: −1.84 mm/season/yr.");
    expect(text).toContain("Significance:");
    expect(text).toContain("Limitations:");
    expect(text).toContain(
      "These results describe a statistical association. They are consistent with, but do not establish, a physical cause."
    );
  });
});

describe("Trend Explorer page (/workspace/trend)", () => {
  beforeEach(() => {
    window.localStorage.removeItem("es-mock-scenario");
    useDraftStore.setState({
      draft: { ...DEFAULT_DRAFT },
      activeAnalysisId: "ana-sahel-1998-2025",
      lastRunAt: "2026-10-04T12:00:00Z",
      hasComputedTrend: true,
      selectedYear: 2025,
      hoveredRegionId: null,
      selectedSubregions: ["western", "central", "eastern"],
    });
  });

  afterEach(() => {
    window.localStorage.removeItem("es-mock-scenario");
  });

  it("renders header, workspace badge, 5-step stepper, chart, 4 stat cards, extremes fallback, interpretation, and methodology modal", async () => {
    const user = userEvent.setup();
    renderTrendAt("/workspace/trend");

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: "Monthly and JJAS seasonal precipitation" })
      ).toBeInTheDocument();
    });

    // Header & workspace badge
    expect(screen.getByRole("heading", { name: "Trend Explorer" })).toBeInTheDocument();
    expect(
      screen.getByText("Discover how environmental conditions have changed over time.")
    ).toBeInTheDocument();
    expect(screen.getByText("Featured investigation")).toBeInTheDocument();

    // Apply button stays clickable to re-run and scroll to results
    const applyBtn = document.getElementById("trend-apply-button");
    expect(applyBtn).not.toBeDisabled();
    expect(screen.getByText("Click to re-run and jump to results.")).toBeInTheDocument();

    // 5-step stepper exact labels and order
    const stepper = screen.getByRole("list", { name: "Trend investigation steps" });
    const stepItems = within(stepper).getAllByRole("listitem");
    expect(stepItems).toHaveLength(5);
    expect(stepItems[0]).toHaveTextContent("Variable: Precipitation");
    expect(stepItems[1]).toHaveTextContent("Region: Sahel");
    expect(stepItems[2]).toHaveTextContent("Period: 1998–2025");
    expect(stepItems[3]).toHaveTextContent("Time series: monthly and JJAS seasonal series computed");
    expect(stepItems[4]).toHaveTextContent(
      "Significance: modified Mann–Kendall test and Sen's slope computed"
    );

    // Chart unit line built from applied state
    expect(
      screen.getAllByText("Unit: mm, Sahel 10°N–20°N, 1998–2025").length
    ).toBeGreaterThanOrEqual(1);

    // Interactive Anomaly Bar Chart and its accessible table disclosure
    expect(
      screen.getByRole("heading", { name: "JJAS seasonal precipitation anomalies" })
    ).toBeInTheDocument();
    const anomalyTableBtn = screen.getByRole("button", { name: /View anomaly table/i });
    await user.click(anomalyTableBtn);
    expect(
      screen.getByRole("table", { name: "JJAS seasonal precipitation anomalies" })
    ).toBeInTheDocument();

    // 4 statistic cards with expanded abbreviations & full spoken units
    const metricsRegion = screen.getByRole("region", { name: "Trend summary statistics" });
    expect(within(metricsRegion).getByText("Direction")).toBeInTheDocument();
    expect(within(metricsRegion).getByText("Decreasing")).toBeInTheDocument();
    expect(within(metricsRegion).getByText("Sen's slope")).toBeInTheDocument();
    expect(
      within(metricsRegion).getByText("Sen's slope, −1.84 millimetres per season per year")
    ).toBeInTheDocument();
    expect(within(metricsRegion).getByText("MK (Mann–Kendall)")).toBeInTheDocument();
    expect(within(metricsRegion).getByText("Significant at 95%")).toBeInTheDocument();
    expect(within(metricsRegion).getByText("95% CI (confidence interval)")).toBeInTheDocument();
    expect(within(metricsRegion).getByText("[-2.62, -1.06]")).toBeInTheDocument();

    // Inline analytical breakdown metrics & datasets table
    expect(
      screen.getByRole("heading", { name: "Analytical Breakdown & Dataset Details" })
    ).toBeInTheDocument();
    expect(screen.getByText("Period baseline mean")).toBeInTheDocument();
    await waitFor(() => {
      expect(
        screen.getByRole("region", {
          name: "Analytical Breakdown & Dataset Details dataset table",
        })
      ).toBeInTheDocument();
    });

    // Extremes daily precipitation notice when extremes is null
    expect(
      screen.getByText(
        "Extreme indices require verified daily precipitation data. They cannot be calculated from monthly data."
      )
    ).toBeInTheDocument();

    // Interpretation card template & auto-generated tag
    expect(screen.getByText("Auto-generated from data")).toBeInTheDocument();
    expect(
      screen.getByText(/These results describe a statistical association\./i)
    ).toBeInTheDocument();

    // Provenance bar present
    expect(screen.getByTestId("provenance-bar")).toBeInTheDocument();

    // View methodology modal
    await user.click(screen.getByRole("button", { name: /View methodology/i }));
    expect(
      screen.getByRole("dialog", { name: /Trend Explorer methodology/i })
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Close/i }));
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
  });

  it("keeps non-MVP variables disabled with exact tooltip reason and switches badge to Custom analysis on custom URL", async () => {
    const user = userEvent.setup();
    renderTrendAt("/workspace/trend?variable=precipitation&region=central&start=2000&end=2022");

    await waitFor(() => {
      expect(screen.getByText("Custom analysis")).toBeInTheDocument();
    });

    const variableSelect = screen.getByRole("combobox", { name: "Variable" });
    await user.click(variableSelect);

    for (const label of ["Temperature", "Humidity", "Wind", "Aerosol optical depth", "NDVI"]) {
      const opt = screen.getByRole("option", { name: new RegExp(label, "i") });
      expect(opt).toHaveAttribute("aria-disabled", "true");
    }
  });

  it("updates draft region on StudyAreaMap click without applying and focuses Apply from StaleBanner", async () => {
    const user = userEvent.setup();
    const { router } = renderTrendAt("/workspace/trend");

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: "Monthly and JJAS seasonal precipitation" })
      ).toBeInTheDocument();
    });

    // Click Western Sahel button on StudyAreaMap
    const westernBtn = screen.getByRole("button", { name: /Western Sahel/i });
    await user.click(westernBtn);

    // Draft updated, URL unchanged, StaleBanner visible, Apply enabled
    expect(router.state.location.search).toBe("");
    expect(screen.getByText("Stale: apply to update.")).toBeInTheDocument();

    const applyBtn = document.getElementById("trend-apply-button");
    expect(applyBtn).not.toBeDisabled();

    // Clicking Apply inside StaleBanner focuses Apply Analysis button
    const staleApply = screen.getByRole("button", { name: "Apply" });
    await user.click(staleApply);
    expect(document.activeElement).toBe(applyBtn);
  });

  it("shows non_significant notice above the four statistic cards while rendering chart and cards", async () => {
    window.localStorage.setItem("es-mock-scenario", "non_significant");
    renderTrendAt("/workspace/trend");

    await waitFor(() => {
      expect(
        screen.getByText(
          "No statistically significant monotonic trend detected. This does not prove that no change occurred."
        )
      ).toBeInTheDocument();
    });

    expect(
      screen.getByRole("heading", { name: "Monthly and JJAS seasonal precipitation" })
    ).toBeInTheDocument();
    expect(screen.getByText("No significant trend")).toBeInTheDocument();
    expect(screen.getByText("Not significant")).toBeInTheDocument();
  });

  it("blocks success state when dataset provenance status is below verified (candidate) and keeps controls, stepper, and provenance visible", async () => {
    server.use(
      http.post("*/api/v1/analyses/trend", () => {
        const base = buildMockTrendResult("sahel", 1998, 2025);
        return HttpResponse.json({
          analysis_id: "ana-candidate",
          trend: {
            ...base,
            provenance: {
              ...base.provenance,
              status: "candidate",
            },
          },
        });
      })
    );

    renderTrendAt("/workspace/trend");

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: "This dataset has not yet been verified." })
      ).toBeInTheDocument();
    });

    expect(
      screen.queryByRole("heading", { name: "Monthly and JJAS seasonal precipitation" })
    ).not.toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "Variable" })).toBeInTheDocument();
    expect(screen.getByRole("list", { name: "Trend investigation steps" })).toBeInTheDocument();
    expect(screen.getAllByText("Blocked: dataset not verified").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByTestId("provenance-bar")).toBeInTheDocument();
  });

  it("renders ExtremeIndexChart when verified daily extremes are returned by the API", async () => {
    server.use(
      http.post("*/api/v1/analyses/trend", () => {
        const base = buildMockTrendResult("sahel", 1998, 2025);
        return HttpResponse.json({
          analysis_id: "ana-with-extremes",
          trend: {
            ...base,
            extremes: [
              {
                index: "rx1day",
                label: "Rx1day",
                unit: "mm/day",
                sens_slope: 0.44,
                p_value: 0.032,
                series: [
                  { year: 2023, value: 42.5 },
                  { year: 2024, value: 46.1 },
                ],
                threshold_note: "Maximum single-day JJAS precipitation.",
              },
            ],
          },
        });
      })
    );

    renderTrendAt("/workspace/trend");

    await waitFor(() => {
      expect(
        screen.getByRole("heading", {
          name: /Daily Extreme Precipitation Indices \(Rx1day, R95p, SDII, CDD\)/i,
        })
      ).toBeInTheDocument();
    });
    expect(screen.getByText("Maximum single-day JJAS precipitation.")).toBeInTheDocument();
  });
});
