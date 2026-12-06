import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";
import { beforeEach, describe, expect, it } from "vitest";
import { AppProviders } from "@/App";
import { appRoutes } from "@/app/router";
import { DEFAULT_DRAFT, useDraftStore } from "@/features/investigation/draftStore";

function renderAppAt(initialEntries: string[]) {
  const router = createMemoryRouter(appRoutes, { initialEntries });
  const result = render(
    <AppProviders>
      <RouterProvider router={router} />
    </AppProviders>
  );
  return { ...result, router };
}

describe("SPEC-03 Routing, Layouts, Sidebar, Breadcrumbs & Shared URL/Draft State", () => {
  beforeEach(() => {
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

  it("renders all 5 routes with route-config derived breadcrumbs and zero hash URLs", async () => {
    const cases: Array<{ path: string; heading: RegExp; crumb: string }> = [
      { path: "/", heading: /Trace what changed in Earth/i, crumb: "Overview" },
      { path: "/workspace/trend", heading: /Trend Explorer/i, crumb: "Trend Explorer" },
      {
        path: "/workspace/atmosphere",
        heading: /Atmospheric Investigator/i,
        crumb: "Atmospheric Investigator",
      },
      {
        path: "/workspace/regional",
        heading: /Regional Comparison/i,
        crumb: "Regional Comparison",
      },
      {
        path: "/report",
        heading: /EarthSignal Scientific Investigation Report/i,
        crumb: "Evidence Report",
      },
    ];

    for (const c of cases) {
      const { router, unmount } = renderAppAt([c.path]);
      await waitFor(() => {
        expect(screen.getByRole("heading", { name: c.heading })).toBeInTheDocument();
      });

      const breadcrumbNav = screen.getByRole("navigation", { name: "Breadcrumb" });
      expect(within(breadcrumbNav).getByText(c.crumb)).toBeInTheDocument();
      expect(router.state.location.hash).toBe("");

      // Verify no link in the rendered page uses hash routing (allow skip-link & same-page section anchors)
      const links = screen.getAllByRole("link");
      for (const link of links) {
        const href = link.getAttribute("href") ?? "";
        if (
          href !== "#main-content" &&
          !/^#sec-[1-6]$/.test(href) &&
          !["#about", "#data-sources", "#limitations"].includes(href)
        ) {
          expect(href.includes("#")).toBe(false);
        }
      }

      unmount();
    }
  });

  it("redirects /workspace to /workspace/trend while preserving the query string", async () => {
    const { router } = renderAppAt([
      "/workspace?variable=precipitation&region=central&start=2000&end=2020",
    ]);

    await waitFor(() => {
      expect(router.state.location.pathname).toBe("/workspace/trend");
    });
    expect(router.state.location.search).toBe(
      "?variable=precipitation&region=central&start=2000&end=2020"
    );
    await waitFor(() => {
      expect(screen.getByRole("heading", { name: /Trend Explorer/i })).toBeInTheDocument();
    });
  });

  it("redirects unknown paths (*) back to Overview (/)", async () => {
    const { router } = renderAppAt(["/non-existent-module/impact-scenarios"]);

    await waitFor(() => {
      expect(router.state.location.pathname).toBe("/");
    });
    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: /Trace what changed in Earth/i })
      ).toBeInTheDocument();
    });
  });

  it("renders Sidebar with exactly 3 navigation links and a read-only Dataset Status list", async () => {
    renderAppAt(["/"]);

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: /Trace what changed in Earth/i })
      ).toBeInTheDocument();
    });

    const primaryNav = screen.getByRole("navigation", { name: "Primary navigation" });
    const navLinks = within(primaryNav).getAllByRole("link");
    expect(navLinks).toHaveLength(3);
    expect(navLinks.map((a) => a.textContent?.trim())).toEqual([
      "Overview",
      "Investigation Workspace",
      "Evidence Report",
    ]);

    const sidebar = screen.getByRole("complementary", {
      name: "Primary navigation and dataset status",
    });
    expect(within(sidebar).getByText(/Dataset Status/i)).toBeInTheDocument();
  });

  it("renders Workspace tab nav as <nav aria-label='Workspace sections'> with <a> links and NO role='tablist'", async () => {
    renderAppAt(["/workspace/trend"]);

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: /Trend Explorer/i })).toBeInTheDocument();
    });

    const tabNav = screen.getByRole("navigation", { name: "Workspace sections" });
    expect(tabNav.getAttribute("role")).not.toBe("tablist");
    expect(within(tabNav).queryByRole("tablist")).toBeNull();

    const links = within(tabNav).getAllByRole("link");
    expect(links).toHaveLength(3);
    expect(links[0]).toHaveAttribute("aria-current", "page");
    expect(links[1]).not.toHaveAttribute("aria-current");
    expect(links[2]).not.toHaveAttribute("aria-current");
  });

  it("marks results stale on draft edit without updating URL, applies to URL, and restores applied+draft on Back", async () => {
    const user = userEvent.setup();
    const { router } = renderAppAt([
      "/workspace/trend?variable=precipitation&region=sahel&start=1998&end=2025",
    ]);

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: /Trend Explorer/i })).toBeInTheDocument();
    });

    // Initially clean (not stale)
    expect(screen.queryByText(/Stale: apply to update/i)).toBeNull();

    // Change region draft to Central Sahel
    const regionSelect = screen.getByRole("combobox", { name: "Region" });
    await user.click(regionSelect);
    await user.click(screen.getByRole("option", { name: "Central Sahel" }));

    // Stale banner appears, URL has NOT changed yet
    await waitFor(() => {
      expect(screen.getByText(/Stale: apply to update/i)).toBeInTheDocument();
    });
    expect(router.state.location.search).toContain("region=sahel");

    // Click primary Apply button inside control panel
    const primaryApplyButton = document.getElementById("trend-apply-button");
    expect(primaryApplyButton).not.toBeNull();
    if (primaryApplyButton) {
      await user.click(primaryApplyButton);
    }

    await waitFor(() => {
      expect(router.state.location.search).toContain("region=central");
    });
    await waitFor(() => {
      expect(screen.queryByText(/Stale: apply to update/i)).toBeNull();
    });

    // Navigate Back: restores applied URL to sahel AND resets draft to sahel without prompting
    await act(async () => {
      await router.navigate(-1);
    });

    await waitFor(() => {
      expect(router.state.location.search).toContain("region=sahel");
    });
    await waitFor(() => {
      expect(useDraftStore.getState().draft.regionId).toBe("sahel");
      expect(screen.queryByText(/Stale: apply to update/i)).toBeNull();
    });
  });

  it("does not mark results stale when changing mech on Atmospheric Investigator", async () => {
    const user = userEvent.setup();
    const { router } = renderAppAt([
      "/workspace/atmosphere?variable=precipitation&region=sahel&start=1998&end=2025&mech=moisture",
    ]);

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: /Atmospheric Investigator/i })
      ).toBeInTheDocument();
    });

    const dustTab = screen.getByRole("tab", { name: /Dust/i });
    await user.click(dustTab);

    await waitFor(() => {
      expect(router.state.location.search).toContain("mech=dust");
    });
    expect(screen.queryByText(/Stale: apply to update/i)).toBeNull();
  });

  it("falls back to defaults and shows non-blocking notice on invalid deep-link query params", async () => {
    renderAppAt(["/workspace/trend?variable=invalid&region=mars&start=1990&end=1980"]);

    await waitFor(() => {
      expect(
        screen.getByText(/Selection adjusted to a supported value\./i)
      ).toBeInTheDocument();
    });
    await waitFor(() => {
      expect(useDraftStore.getState().draft).toEqual({
        variable: "precipitation",
        regionId: "sahel",
        startYear: 1998,
        endYear: 2025,
      });
    });
  });

  it("shows StaleBanner linking back to workspace on /report when draft differs from applied URL", async () => {
    const user = userEvent.setup();
    renderAppAt([
      "/workspace/trend?variable=precipitation&region=sahel&start=1998&end=2025",
    ]);

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: /Trend Explorer/i })).toBeInTheDocument();
    });

    // Mutate draft without applying
    const regionSelect = screen.getByRole("combobox", { name: "Region" });
    await user.click(regionSelect);
    await user.click(screen.getByRole("option", { name: "Western Sahel" }));

    await waitFor(() => {
      expect(screen.getByText(/Stale: apply to update/i)).toBeInTheDocument();
    });

    // Navigate to Evidence Report via Sidebar
    const primaryNav = screen.getByRole("navigation", { name: "Primary navigation" });
    await user.click(within(primaryNav).getByRole("link", { name: "Evidence Report" }));

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: /EarthSignal Scientific Investigation Report/i })
      ).toBeInTheDocument();
    });

    // Stale banner renders with link back to workspace
    expect(
      screen.getByText(/Stale: this report reflects a run at .* with different settings\./i)
    ).toBeInTheDocument();
    const backLink = screen.getByRole("link", { name: /Go to Workspace to update/i });
    expect(backLink.getAttribute("href")).toContain("/workspace/trend");
  });
});
