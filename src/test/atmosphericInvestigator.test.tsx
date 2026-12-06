import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { AppProviders } from "@/App";
import { appRoutes } from "@/app/router";
import {
  formatContradictoryEvidence,
  formatRainfallComparisonLine,
  formatSupportingObservationLine,
} from "@/features/atmosphere/atmosphereFormatting";
import { DEFAULT_DRAFT, useDraftStore } from "@/features/investigation/draftStore";
import { setActiveMockScenario } from "@/services/api/client";
import { buildMockEarthcareProfile, buildMockEvidence } from "@/services/mocks/fixtures/evidence";
import { MOCK_MECHANISMS } from "@/services/mocks/fixtures/mechanisms";
import { server } from "@/services/mocks/server";

function renderAtmosphereAt(initialEntry: string) {
  const router = createMemoryRouter(appRoutes, { initialEntries: [initialEntry] });
  const result = render(
    <AppProviders>
      <RouterProvider router={router} />
    </AppProviders>
  );
  return { ...result, router };
}

describe("Atmospheric Investigator — Page, Controls, Five-Section Cards, EarthCARE & 7 States", () => {
  beforeEach(() => {
    setActiveMockScenario(null);
    useDraftStore.setState({
      draft: { ...DEFAULT_DRAFT },
      activeAnalysisId: "ana-sahel-1998-2025",
      computedTrendIds: ["ana-sahel-1998-2025"],
      lastRunAt: "2026-10-04T12:00:00Z",
      hasComputedTrend: true,
      selectedYear: 2025,
      hoveredRegionId: null,
      selectedSubregions: ["western", "central", "eastern"],
    });
  });

  afterEach(() => {
    setActiveMockScenario(null);
  });

  it("formats supporting observation placeholders, rainfall comparison, and contradictory evidence cleanly", () => {
    const moistureMech = MOCK_MECHANISMS.find((m) => m.slug === "moisture")!;
    const dustMech = MOCK_MECHANISMS.find((m) => m.slug === "dust")!;
    const moistureEv = buildMockEvidence("ana-sahel-1998-2025", "moisture");
    const dustEv = buildMockEvidence("ana-sahel-1998-2025", "dust");

    expect(formatSupportingObservationLine(moistureMech, moistureEv)).toContain(
      "Total-column water vapour (TQV) trend: +0.42 kg/m² per decade, MERRA-2, p = 0.0012."
    );
    expect(formatSupportingObservationLine(dustMech, dustEv)).toContain(
      "[value] [unit] per decade, MODIS Terra/Aqua L3, p = [p-value]."
    );
    expect(formatRainfallComparisonLine(moistureEv, false)).toBe("Not yet computed.");
    expect(formatRainfallComparisonLine(moistureEv, true)).toContain("Spearman ρ = 0.68");
    expect(formatContradictoryEvidence(dustMech, dustEv, true)).toBe("Not yet evaluated.");
    expect(formatContradictoryEvidence(moistureMech, moistureEv, false)).toBe("Not yet evaluated.");
    expect(formatContradictoryEvidence(moistureMech, moistureEv, true)).toContain(
      "If rainfall decreases while TQV increases"
    );
  });

  it("renders header, breadcrumb ← Trend Explorer, shared control bar, 3-tab ARIA tablist, 5-section Moisture card, EarthCARE block, Interpretation card, and Generate Evidence Report", async () => {
    renderAtmosphereAt("/workspace/atmosphere?variable=precipitation&region=sahel&start=1998&end=2025");

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { level: 1, name: "Atmospheric Investigator" })
      ).toBeInTheDocument();
    });
    expect(
      screen.getByText(
        "Investigate the atmospheric conditions associated with observed environmental changes."
      )
    ).toBeInTheDocument();

    // Breadcrumb includes ← Trend Explorer
    const breadcrumb = screen.getByRole("navigation", { name: "Breadcrumb" });
    const trendCrumb = within(breadcrumb).getByRole("link", { name: /← Trend Explorer/i });
    expect(trendCrumb.getAttribute("href")).toContain("/workspace/trend");

    // Shared control bar present
    expect(screen.getByRole("combobox", { name: "Variable" })).toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "Region" })).toBeInTheDocument();

    // Exactly 3 mechanism sub-tabs: Moisture, Convection, Dust (no soil moisture / NDVI / surface energy)
    const tablist = screen.getByRole("tablist", { name: "Candidate atmospheric mechanisms" });
    const tabs = within(tablist).getAllByRole("tab");
    expect(tabs).toHaveLength(3);
    expect(tabs.map((t) => t.textContent)).toEqual([
      expect.stringContaining("Moisture"),
      expect.stringContaining("Convection"),
      expect.stringContaining("Dust"),
    ]);
    expect(screen.queryByText(/Soil Moisture/i)).not.toBeInTheDocument();

    // Wait for Moisture 5-section evidence card
    await waitFor(() => {
      expect(
        screen.getByRole("heading", { level: 3, name: "Proposed mechanism" })
      ).toBeInTheDocument();
    });
    await waitFor(() => {
      expect(screen.getByRole("button", { name: /Apply Analysis/i })).toBeInTheDocument();
    });
    expect(
      screen.getByRole("heading", { level: 3, name: "Supporting observations" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 3, name: "Contradictory evidence" })
    ).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 3, name: "Limitations" })).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 3, name: "Confidence label" })
    ).toBeInTheDocument();

    // Exact Clausius-Clapeyron moisture copy & rubric note
    expect(
      screen.getByText(/Warmer air can hold more water vapour at saturation/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/MERRA-2 is a reanalysis, not a direct measurement/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText("Confidence follows the documented evidence rubric.")
    ).toBeInTheDocument();
    expect(screen.getAllByLabelText("Confidence: Inconclusive").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Inconclusive, pending rubric").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Supporting").length).toBeGreaterThan(0);

    // Interactive Atmospheric Co-Variability chart and inline metrics panel
    expect(
      screen.getByRole("heading", {
        level: 3,
        name: /Total-column water vapour \(TQV\) vs JJAS precipitation \(1998–2025\)/i,
      })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Supporting Observation Metrics & Dataset Details" })
    ).toBeInTheDocument();

    // EarthCARE overpass block with permanent gold warning note ABOVE the card;
    // in success scenario EarthCARE is candidate (not verified), so it renders its honest not-verified state.
    expect(
      screen.getByRole("heading", { level: 2, name: "EarthCARE overpass (present-day case study)" })
    ).toBeInTheDocument();
    const warningNote = screen.getByRole("note");
    expect(warningNote).toHaveTextContent("Warning:");
    expect(warningNote).toHaveTextContent(
      "EarthCARE describes present conditions only. It cannot establish a multi-decadal trend (1998–2025)."
    );
    expect(
      screen.getByText(
        "EarthCARE dataset not yet verified. This case study appears once a sample file is opened and inspected."
      )
    ).toBeInTheDocument();

    // Auto-generated Interpretation card + Generate Evidence Report (no "Add to report")
    expect(
      screen.getByText(
        "Auto-generated from the evidence cards above. Results are consistent with, but do not establish, the proposed mechanisms."
      )
    ).toBeInTheDocument();
    const reportLinks = screen.getAllByRole("link", { name: /Generate Evidence Report/i });
    expect(reportLinks.length).toBeGreaterThanOrEqual(1);
    expect(reportLinks[reportLinks.length - 1]!.getAttribute("href")).toContain("/report");
    expect(screen.queryByRole("button", { name: /Add to report/i })).not.toBeInTheDocument();
  }, 15_000);

  it("renders EarthCARE vertical profile figure, metadata <dl>, and View as table toggle when EarthCARE dataset is verified", async () => {
    const user = userEvent.setup();
    server.use(
      http.get("*/api/v1/analyses/:analysisId/earthcare", ({ params }) =>
        HttpResponse.json(
          buildMockEarthcareProfile(String(params.analysisId ?? "ana-sahel-1998-2025"), {
            statusOverride: "verified",
          })
        )
      )
    );

    renderAtmosphereAt("/workspace/atmosphere?variable=precipitation&region=sahel&start=1998&end=2025");

    const figure = await screen.findByRole("img", {
      name: /355 nm Aerosol\/Cloud Extinction Coefficient.*2025-08-14.*Central Sahel/i,
    });
    expect(figure).toBeInTheDocument();
    expect(screen.getByText(/Source: ESA\/JAXA EarthCARE CPR \/ ATLID/i)).toBeInTheDocument();
    expect(screen.getByText("2025-08-14")).toBeInTheDocument();
    expect(screen.getByText("11.4 km")).toBeInTheDocument();
    expect(screen.getByText("-2.6 m/s")).toBeInTheDocument();
    expect(screen.getByText("3.2 km")).toBeInTheDocument();

    const tableBtn = screen.getByRole("button", { name: /View as table/i });
    await user.click(tableBtn);
    expect(
      screen.getByRole("table", { name: /ESA\/JAXA EarthCARE 355 nm Vertical Profile/i })
    ).toBeInTheDocument();
  });

  it("shows trend dependency note and 'Not yet computed.' when no trend exists for applied state", async () => {
    useDraftStore.setState({
      hasComputedTrend: false,
      computedTrendIds: [],
    });

    renderAtmosphereAt("/workspace/atmosphere?variable=precipitation&region=sahel&start=1998&end=2025");

    await waitFor(() => {
      expect(
        screen.getByText("Run Trend Explorer first to compare with rainfall.")
      ).toBeInTheDocument();
    });

    await waitFor(() => {
      expect(screen.getByText("Not yet computed.")).toBeInTheDocument();
    });
    expect(screen.getByText("Not yet evaluated.")).toBeInTheDocument();
  });

  it("navigates sub-tabs with ArrowRight, End, Home via ?mech= without marking results stale, and renders Dust inconclusive rubric text", async () => {
    const user = userEvent.setup();
    const { router } = renderAtmosphereAt(
      "/workspace/atmosphere?variable=precipitation&region=sahel&start=1998&end=2025&mech=moisture"
    );

    await waitFor(() => {
      expect(screen.getByRole("tab", { name: /Moisture/i })).toHaveAttribute(
        "aria-selected",
        "true"
      );
    });

    const moistureTab = screen.getByRole("tab", { name: /Moisture/i });
    moistureTab.focus();
    await user.keyboard("{ArrowRight}");
    await waitFor(() => {
      expect(router.state.location.search).toContain("mech=convection");
    });
    expect(screen.queryByText(/Stale: apply to update/i)).toBeNull();

    await user.keyboard("{End}");
    await waitFor(() => {
      expect(router.state.location.search).toContain("mech=dust");
    });
    expect(router.state.location.hash).toBe("");
    expect(screen.queryByText(/Stale: apply to update/i)).toBeNull();

    await waitFor(() => {
      expect(screen.getByText("Inconclusive, pending rubric")).toBeInTheDocument();
    });
    expect(screen.getAllByLabelText("Confidence: Inconclusive").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Unclear").length).toBeGreaterThan(0);
    expect(screen.getByText("Not yet evaluated.")).toBeInTheDocument();

    await user.keyboard("{Home}");
    await waitFor(() => {
      expect(router.state.location.search).toContain("mech=moisture");
    });
  });

  it("marks stale when Region draft changes and updates URL (preserving ?mech=) on Apply Analysis", async () => {
    const user = userEvent.setup();
    const { router } = renderAtmosphereAt(
      "/workspace/atmosphere?variable=precipitation&region=sahel&start=1998&end=2025&mech=convection"
    );

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { level: 2, name: /Organized Mesoscale Convection/i })
      ).toBeInTheDocument();
    });

    const regionSelect = screen.getByRole("combobox", { name: "Region" });
    await user.click(regionSelect);
    await user.click(screen.getByRole("option", { name: "Central Sahel" }));

    expect(screen.getByText("Stale: apply to update.")).toBeInTheDocument();

    const applyBtn = document.getElementById("atmosphere-apply-button");
    expect(applyBtn).not.toBeNull();
    if (applyBtn) {
      await user.click(applyBtn);
    }

    await waitFor(() => {
      expect(router.state.location.search).toContain("region=central");
      expect(router.state.location.search).toContain("mech=convection");
    });
    // Central trend has not been computed yet -> dependency notice appears
    expect(
      screen.getByText("Run Trend Explorer first to compare with rainfall.")
    ).toBeInTheDocument();
  });

  it("renders Contrasting evidence indicator (gold, never red) when API returns contrasting", async () => {
    server.use(
      http.post("*/api/v1/analyses/evidence", () =>
        HttpResponse.json(
          buildMockEvidence("ana-sahel-1998-2025", "moisture", { contrasting: true })
        )
      )
    );

    renderAtmosphereAt("/workspace/atmosphere?variable=precipitation&region=sahel&start=1998&end=2025");

    await waitFor(() => {
      expect(screen.getAllByText("Contrasting").length).toBeGreaterThan(0);
    });
    const chip = screen.getAllByLabelText("Evidence status: Contrasting")[0]!;
    expect(chip.className).toContain("#FFD166");
    expect(chip.className).not.toContain("#FF7A59");
  });

  it("handles non_significant, dataset_not_verified (409), no_data (404), insufficient_observations (422), and error states on Evidence Card and EarthCARE (with NO chart on error/409/404)", async () => {
    // 1. non_significant
    setActiveMockScenario("non_significant");
    const first = renderAtmosphereAt("/workspace/atmosphere");
    await waitFor(() => {
      expect(
        screen.getByText(
          "No statistically significant trend detected for this supporting observation. This mechanism is not tested by this measure."
        )
      ).toBeInTheDocument();
    });
    first.unmount();

    // 2. dataset_not_verified (409)
    setActiveMockScenario("dataset_not_verified");
    const second = renderAtmosphereAt("/workspace/atmosphere");
    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: "This dataset has not yet been verified." })
      ).toBeInTheDocument();
      expect(
        screen.getByText(
          "EarthCARE dataset not yet verified. This case study appears once a sample file is opened and inspected."
        )
      ).toBeInTheDocument();
    });
    // Permanent warning stays visible; NO EarthCARE figure rendered
    expect(screen.getByRole("note")).toHaveTextContent(/EarthCARE describes present conditions only/i);
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
    second.unmount();

    // 3. no_data (404)
    setActiveMockScenario("no_data");
    const third = renderAtmosphereAt("/workspace/atmosphere");
    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: "No verified data for this mechanism and period." })
      ).toBeInTheDocument();
      expect(
        screen.getByText("No EarthCARE overpass available for this region and period.")
      ).toBeInTheDocument();
    });
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
    third.unmount();

    // 4. insufficient_observations (422)
    setActiveMockScenario("insufficient_observations");
    const fourth = renderAtmosphereAt("/workspace/atmosphere");
    await waitFor(() => {
      expect(
        screen.getAllByText("Too few valid observations for this evidence card.").length
      ).toBeGreaterThan(0);
    });
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
    fourth.unmount();

    // 5. error (500 / 503) with Retry and View details
    setActiveMockScenario("error");
    const fifth = renderAtmosphereAt("/workspace/atmosphere");
    await waitFor(() => {
      expect(
        screen.getAllByText("This evidence card could not be completed. See details.").length
      ).toBeGreaterThan(0);
    });
    expect(screen.getAllByRole("button", { name: /Retry/i }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole("button", { name: /View details/i }).length).toBeGreaterThan(0);
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
    fifth.unmount();
  }, 15_000);
});
