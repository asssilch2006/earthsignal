import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router";
import { describe, expect, it, vi } from "vitest";
import { StaticPreviewView } from "@/features/static-preview/StaticPreviewView";
import { AppProviders } from "@/App";
import { Shell } from "@/components/layout/Shell";
import { OverviewView } from "@/features/overview/OverviewView";
import { RegionalComparisonView } from "@/features/regional/RegionalComparisonView";
import { TrendExplorerView } from "@/features/trend/TrendExplorerView";
import { WorkspaceLayout } from "@/routes/workspace/layout";
import { MOCK_DATASETS } from "@/services/mocks/fixtures/datasets";

describe("UI States, Stale Draft Sync & Partial Regional Failure", () => {
  it("handles no_data, dataset_not_verified, insufficient_observations, and retryable error cleanly", async () => {
    for (const [scenario, expectedText] of [
      ["no_data", /No verified data for this variable and period\./i],
      ["dataset_not_verified", /This dataset has not yet been verified\./i],
      ["insufficient_observations", /Too few valid observations for reliable trend analysis\./i],
      ["error", /Analysis could not be completed\. See details\./i],
    ] as const) {
      window.localStorage.setItem("es-mock-scenario", scenario);

      const { unmount } = render(
        <AppProviders>
          <MemoryRouter initialEntries={["/workspace/trend"]}>
            <Shell datasets={MOCK_DATASETS}>
              <Routes>
                <Route path="/workspace" element={<WorkspaceLayout />}>
                  <Route path="trend" element={<TrendExplorerView />} />
                </Route>
              </Routes>
            </Shell>
          </MemoryRouter>
        </AppProviders>
      );

      await waitFor(() => {
        expect(screen.getByRole("heading", { name: expectedText })).toBeInTheDocument();
      });
      unmount();
    }
  });

  it("shows stale banner when draft region changes until Apply is clicked", async () => {
    const user = userEvent.setup();
    render(
      <AppProviders>
        <MemoryRouter initialEntries={["/workspace/trend?variable=precipitation&region=sahel&start=1998&end=2025"]}>
          <Shell datasets={MOCK_DATASETS}>
            <Routes>
              <Route path="/workspace" element={<WorkspaceLayout />}>
                <Route path="trend" element={<TrendExplorerView />} />
              </Route>
            </Routes>
          </Shell>
        </MemoryRouter>
      </AppProviders>
    );

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: "Monthly and JJAS seasonal precipitation" })
      ).toBeInTheDocument();
    });

    const regionSelect = screen.getByRole("combobox", { name: "Region" });
    await user.click(regionSelect);
    await user.click(screen.getByRole("option", { name: "Central Sahel" }));

    expect(screen.getByText("Stale: apply to update.")).toBeInTheDocument();
    const applyButton = document.getElementById("trend-apply-button");
    expect(applyButton).not.toBeNull();
    if (applyButton) {
      await user.click(applyButton);
    }

    await waitFor(() => {
      expect(screen.queryByText("Stale: apply to update.")).not.toBeInTheDocument();
      expect(
        screen.getAllByText(/Precipitation · Central Sahel · 1998–2025/i).length
      ).toBeGreaterThanOrEqual(1);
    });
  });

  it("handles partial_regional failure without discarding successful subregions", async () => {
    window.localStorage.setItem("es-mock-scenario", "partial_regional");

    render(
      <AppProviders>
        <MemoryRouter initialEntries={["/workspace/regional?regions=western,central,eastern"]}>
          <Shell datasets={MOCK_DATASETS}>
            <Routes>
              <Route path="/workspace" element={<WorkspaceLayout />}>
                <Route path="regional" element={<RegionalComparisonView />} />
              </Route>
            </Routes>
          </Shell>
        </MemoryRouter>
      </AppProviders>
    );

    await waitFor(() => {
      expect(screen.getByText(/Partial subregion warning/i)).toBeInTheDocument();
      expect(screen.getByText(/Sub-Regional Trend Summary Table/i)).toBeInTheDocument();
    });
  });

  it("renders Overview workflow cards, glossary, and canonical dataset registry", async () => {
    render(
      <AppProviders>
        <MemoryRouter initialEntries={["/"]}>
          <Shell datasets={MOCK_DATASETS}>
            <Routes>
              <Route path="/" element={<OverviewView />} />
            </Routes>
          </Shell>
        </MemoryRouter>
      </AppProviders>
    );

    await waitFor(() => {
      expect(screen.getByText(/Four-stage investigation workflow/i)).toBeInTheDocument();
      expect(screen.getAllByText("GPM IMERG Final V07").length).toBeGreaterThan(0);
    });

    expect(screen.getAllByText("MERRA-2").length).toBeGreaterThan(0);
    expect(screen.getAllByText("MODIS Terra/Aqua L3").length).toBeGreaterThan(0);
    expect(screen.getAllByText("EarthCARE CPR/ATLID").length).toBeGreaterThan(0);
  });

  it("renders self-contained /static-preview screens with zero network requests", () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");

    render(
      <MemoryRouter initialEntries={["/static-preview"]}>
        <StaticPreviewView />
      </MemoryRouter>
    );

    expect(
      screen.getByRole("heading", { name: "Understand what is changing on Earth. Investigate why." })
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Start Investigation/i })).toBeInTheDocument();
    expect(screen.getByText("Direction")).toBeInTheDocument();
    expect(screen.getAllByText("Sen's Slope").length).toBeGreaterThan(0);
    expect(screen.getAllByText("p-value").length).toBeGreaterThan(0);
    expect(screen.getByText("CI (95%)")).toBeInTheDocument();
    expect(screen.getByText("Provenance")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Executive Summary" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Data Sources" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Trend Results" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Download PDF/i })).toBeInTheDocument();
    expect(fetchSpy).not.toHaveBeenCalled();

    fetchSpy.mockRestore();
  });
});
