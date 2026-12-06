import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { MemoryRouter, Route, Routes, useLocation } from "react-router";
import { beforeEach, describe, expect, it } from "vitest";
import { AppProviders } from "@/App";
import { Shell } from "@/components/layout/Shell";
import { DEFAULT_DRAFT, useDraftStore } from "@/features/investigation/draftStore";
import { RegionalComparisonView } from "@/features/regional/RegionalComparisonView";
import { TrendExplorerView } from "@/features/trend/TrendExplorerView";
import { WorkspaceLayout } from "@/routes/workspace/layout";
import { MOCK_DATASETS } from "@/services/mocks/fixtures/datasets";
import { buildMockTrendResult } from "@/services/mocks/fixtures/trend";
import { server } from "@/services/mocks/server";

function LocationProbe() {
  const loc = useLocation();
  return (
    <output data-testid="location-probe">
      {loc.pathname}
      {loc.search}
    </output>
  );
}

function renderRegionalApp(initialEntries: string[] = ["/workspace/regional"]) {
  return render(
    <AppProviders>
      <MemoryRouter initialEntries={initialEntries}>
        <LocationProbe />
        <Shell datasets={MOCK_DATASETS}>
          <Routes>
            <Route path="/workspace" element={<WorkspaceLayout />}>
              <Route path="trend" element={<TrendExplorerView />} />
              <Route path="regional" element={<RegionalComparisonView />} />
            </Route>
          </Routes>
        </Shell>
      </MemoryRouter>
    </AppProviders>
  );
}

describe("Regional Comparison Page", () => {
  beforeEach(() => {
    useDraftStore.setState({
      draft: { ...DEFAULT_DRAFT },
      selectedSubregions: ["western", "central", "eastern"],
      hoveredRegionId: null,
    });
  });

  it("renders initial not_yet_computed state, fieldset checkboxes, and enforces >= 2 regions before Apply", async () => {
    const user = userEvent.setup();
    renderRegionalApp(["/workspace/regional"]);

    expect(
      screen.getByRole("heading", { level: 1, name: "Regional Comparison" })
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Compare environmental changes across the western, central and eastern Sahel."
      )
    ).toBeInTheDocument();

    // Initial not_yet_computed message and uncomputed map regions without fill
    expect(
      screen.getByText("Not yet computed. Select regions and apply the comparison.")
    ).toBeInTheDocument();
    const regionGroup = screen.getByRole("group", {
      name: "Subregions and comparison statuses",
    });
    expect(within(regionGroup).getAllByText("Not yet computed")).toHaveLength(3);
    const mapButtons = within(regionGroup).getAllByRole("button");
    for (const btn of mapButtons) {
      expect(btn).toHaveAttribute("data-fill-state", "none");
    }

    // Checkboxes fieldset with legend "Regions to compare" and all 3 checked by default
    const fieldset = screen.getByRole("group", { name: "Regions to compare" });
    expect(within(fieldset).getByText(/Select two or three regions\./i)).toBeInTheDocument();

    const westernCheckbox = within(fieldset).getByRole("checkbox", { name: /Western Sahel/i });
    const centralCheckbox = within(fieldset).getByRole("checkbox", { name: /Central Sahel/i });
    const easternCheckbox = within(fieldset).getByRole("checkbox", { name: /Eastern Sahel/i });

    expect(westernCheckbox).toBeChecked();
    expect(centralCheckbox).toBeChecked();
    expect(easternCheckbox).toBeChecked();

    // Unchecking one still leaves 2 checked — does NOT trigger computation
    await user.click(easternCheckbox);
    expect(easternCheckbox).not.toBeChecked();
    expect(
      screen.getByText("Not yet computed. Select regions and apply the comparison.")
    ).toBeInTheDocument();

    // Unchecking a second leaves 1 checked — disables Apply Comparison with required reason
    await user.click(centralCheckbox);
    const applyBtn = screen.getByRole("button", { name: /Apply Comparison/i });
    expect(applyBtn).toBeDisabled();
    expect(screen.getByText("Select at least two regions")).toBeInTheDocument();

    // Re-check Central Sahel -> 2 regions -> Apply writes ?regions=western,central to URL
    await user.click(centralCheckbox);
    expect(applyBtn).not.toBeDisabled();
    await user.click(applyBtn);

    await waitFor(() => {
      expect(screen.getByTestId("location-probe")).toHaveTextContent(
        "/workspace/regional?variable=precipitation&region=sahel&start=1998&end=2025&regions=western%2Ccentral"
      );
    });

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: "Precipitation by subregion" })
      ).toBeInTheDocument();
    });
  });

  it("deep-links comparison, renders 5-column sticky table, chart, and auto-generated interpretation", async () => {
    const user = userEvent.setup();
    renderRegionalApp([
      "/workspace/regional?variable=precipitation&region=sahel&start=1998&end=2025&regions=western,central,eastern",
    ]);

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: "Precipitation by subregion" })
      ).toBeInTheDocument();
    });

    // Chart metadata
    expect(screen.getByText("Unit: mm")).toBeInTheDocument();
    expect(
      screen.getByText(
        /Method: Modified Mann–Kendall with Sen's slope, identical definitions for every region/i
      )
    ).toBeInTheDocument();

    // Interactive legend toggle buttons + View as table toggle
    const legendGroup = screen.getByRole("group", {
      name: "Toggle comparison series visibility",
    });
    const westernLegendBtn = within(legendGroup).getByRole("button", {
      name: /Western Sahel/i,
    });
    expect(westernLegendBtn).toHaveAttribute("aria-pressed", "true");
    await user.click(westernLegendBtn);
    expect(westernLegendBtn).toHaveAttribute("aria-pressed", "false");

    const tableToggle = screen.getByRole("button", { name: /View as table/i });
    await user.click(tableToggle);
    expect(tableToggle).toHaveAttribute("aria-expanded", "true");

    // Interactive Regional Sen's Slope Bar Chart and inline analytical metrics panel
    expect(
      screen.getByRole("heading", { name: "Sub-regional Sen's slope comparison" })
    ).toBeInTheDocument();
    const slopeTableToggle = screen.getByRole("button", { name: /View slope table/i });
    await user.click(slopeTableToggle);
    expect(
      screen.getByRole("table", { name: "Sub-regional Sen's slope comparison" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Regional Comparison Metrics & Dataset Details" })
    ).toBeInTheDocument();

    // 5-column Comparison Table with caption, scope="col", scope="row", scroll wrapper
    const tableScrollRegion = screen.getByRole("region", {
      name: "Sub-Regional Trend Summary Table",
    });
    expect(tableScrollRegion).toHaveAttribute("tabindex", "0");
    const table = within(tableScrollRegion).getByRole("table");
    expect(table.querySelector("caption")).toHaveTextContent("Sub-Regional Trend Summary Table");

    const colHeaders = Array.from(table.querySelectorAll('thead th[scope="col"]')).map((th) =>
      th.textContent?.trim()
    );
    expect(colHeaders).toEqual([
      "Region",
      "Direction",
      "Sen's slope (mm/season/yr)",
      "p-value",
      "Status",
    ]);

    const rowHeaders = Array.from(table.querySelectorAll('tbody th[scope="row"]')).map((th) =>
      th.textContent?.trim()
    );
    expect(rowHeaders).toEqual(["Western Sahel", "Central Sahel", "Eastern Sahel"]);

    // Auto-generated Interpretation Panel exact template
    expect(screen.getByText("Auto-generated")).toBeInTheDocument();
    expect(
      screen.getByText(
        /Compared regions: Western Sahel, Central Sahel, Eastern Sahel\. Largest estimated change: .*Statistically significant in: .*Not significant in: .*Differences warrant further investigation\. Results describe statistical association and do not establish a regional cause\./i
      )
    ).toBeInTheDocument();
  });

  it("marks results stale when global period changes and navigates to Trend Explorer with draft region on map click", async () => {
    const user = userEvent.setup();
    renderRegionalApp([
      "/workspace/regional?variable=precipitation&region=sahel&start=1998&end=2025&regions=western,central,eastern",
    ]);

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: "Precipitation by subregion" })
      ).toBeInTheDocument();
    });

    // Change global start year -> StaleBanner appears
    const startYearSelect = screen.getByRole("combobox", { name: "Start year" });
    await user.click(startYearSelect);
    await user.click(screen.getByRole("option", { name: "2002" }));

    expect(screen.getByText("Stale: apply to update.")).toBeInTheDocument();

    // Click Central Sahel in the map subregion list -> sets draft region and navigates to /workspace/trend
    const mapRegionList = screen.getByRole("group", {
      name: "Subregions and comparison statuses",
    });
    const centralMapButton = within(mapRegionList).getByRole("button", {
      name: /Central Sahel/i,
    });
    await user.click(centralMapButton);

    await waitFor(() => {
      expect(screen.getByTestId("location-probe")).toHaveTextContent(
        "/workspace/trend?variable=precipitation&region=sahel&start=1998&end=2025"
      );
    });

    // Tab A shows StaleBanner because draft region is now Central Sahel while applied URL region is sahel
    await waitFor(() => {
      expect(screen.getByText("Stale: apply to update.")).toBeInTheDocument();
    });
    expect(useDraftStore.getState().draft.regionId).toBe("central");
  });

  it("handles partial results: omits failed region from chart, notes it in summary, and shows em-dash in table", async () => {
    server.use(
      http.post("*/api/v1/analyses/regional", () =>
        HttpResponse.json({
          results: [
            {
              region_id: "western",
              error: {
                code: "INSUFFICIENT_OBSERVATIONS",
                message: "Too few valid observations for reliable comparison in Western Sahel.",
                retryable: false,
              },
            },
            buildMockTrendResult("central", 1998, 2025),
            {
              region_id: "eastern",
              error: {
                code: "DATASET_NOT_VERIFIED",
                message: "This dataset has not yet been verified.",
                retryable: false,
              },
            },
          ],
        })
      )
    );

    renderRegionalApp([
      "/workspace/regional?variable=precipitation&region=sahel&start=1998&end=2025&regions=western,central,eastern",
    ]);

    await waitFor(() => {
      expect(screen.getByText("Partial subregion warning")).toBeInTheDocument();
    });

    expect(
      screen.getByText(/Too few valid observations for reliable comparison in Western Sahel\./i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/This dataset has not yet been verified\./i)
    ).toBeInTheDocument();

    // Chart summary explicitly notes omitted regions, and chart legend only contains Central Sahel
    expect(
      screen.getByText(/Omitted from chart: Western Sahel \(insufficient observations\), Eastern Sahel \(dataset not verified\)\./i)
    ).toBeInTheDocument();
    const legendGroup = screen.getByRole("group", {
      name: "Toggle comparison series visibility",
    });
    expect(within(legendGroup).getAllByRole("button")).toHaveLength(1);
    expect(within(legendGroup).getByRole("button", { name: /Central Sahel/i })).toBeInTheDocument();

    // Table shows em-dashes for failed rows and exact status labels
    const tableRegion = screen.getByRole("region", {
      name: "Sub-Regional Trend Summary Table",
    });
    const rows = within(tableRegion).getAllByRole("row");
    // rows[0] = header, rows[1] = Western, rows[2] = Central, rows[3] = Eastern
    const westernCells = within(rows[1]!).getAllByRole("cell");
    expect(westernCells[0]).toHaveTextContent("—");
    expect(westernCells[1]).toHaveTextContent("—");
    expect(westernCells[2]).toHaveTextContent("—");
    expect(westernCells[3]).toHaveTextContent("Insufficient observations");

    const easternCells = within(rows[3]!).getAllByRole("cell");
    expect(easternCells[0]).toHaveTextContent("—");
    expect(easternCells[1]).toHaveTextContent("—");
    expect(easternCells[2]).toHaveTextContent("—");
    expect(easternCells[3]).toHaveTextContent("Dataset not verified");
  });

  it("handles non_significant, no_data, dataset_not_verified, and retryable error states", async () => {
    // 1. non_significant per-region message
    window.localStorage.setItem("es-mock-scenario", "non_significant");
    const first = renderRegionalApp([
      "/workspace/regional?variable=precipitation&region=sahel&start=1998&end=2025&regions=western,central",
    ]);

    await waitFor(() => {
      expect(
        screen.getByText(
          "No statistically significant monotonic trend detected in Western Sahel. This does not prove that no change occurred."
        )
      ).toBeInTheDocument();
    });
    first.unmount();

    // 2. Request-level states: no_data, dataset_not_verified
    for (const [scenario, heading] of [
      ["no_data", /No verified data for this region and period\./i],
      ["dataset_not_verified", /This dataset has not yet been verified\./i],
    ] as const) {
      window.localStorage.setItem("es-mock-scenario", scenario);
      const view = renderRegionalApp([
        "/workspace/regional?variable=precipitation&region=sahel&start=1998&end=2025&regions=western,central",
      ]);

      await waitFor(() => {
        expect(screen.getByRole("heading", { name: heading })).toBeInTheDocument();
      });
      view.unmount();
    }

    // 3. Error scenario on regional endpoint returns partial result (western succeeds, central 422, eastern succeeds)
    window.localStorage.setItem("es-mock-scenario", "error");
    const partialErrorView = renderRegionalApp([
      "/workspace/regional?variable=precipitation&region=sahel&start=1998&end=2025&regions=western,central,eastern",
    ]);
    await waitFor(() => {
      expect(screen.getByText("Partial subregion warning")).toBeInTheDocument();
      expect(
        screen.getByText(/Too few valid observations for reliable comparison in Central Sahel\./i)
      ).toBeInTheDocument();
    });
    partialErrorView.unmount();

    // 4. Full request-level 500 error shows Retry + View details
    window.localStorage.removeItem("es-mock-scenario");
    server.use(
      http.post("*/api/v1/analyses/regional", () =>
        HttpResponse.json(
          { error: { code: "INTERNAL", message: "Regional engine failed.", retryable: true } },
          { status: 500 }
        )
      )
    );
    const fullErrorView = renderRegionalApp([
      "/workspace/regional?variable=precipitation&region=sahel&start=1998&end=2025&regions=western,central",
    ]);
    await waitFor(() => {
      expect(
        screen.getByRole("heading", {
          name: /Regional comparison could not be completed\. See details\./i,
        })
      ).toBeInTheDocument();
    });
    expect(screen.getByRole("button", { name: /Retry/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /View details/i })).toBeInTheDocument();
    fullErrorView.unmount();
  });
});
