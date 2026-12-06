import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { delay, http, HttpResponse } from "msw";
import { createMemoryRouter, RouterProvider } from "react-router";
import { describe, expect, it } from "vitest";
import { AppProviders } from "@/App";
import { appRoutes } from "@/app/router";
import { MOCK_DATASETS } from "@/services/mocks/fixtures/datasets";
import { server } from "@/services/mocks/server";

function renderOverview() {
  const router = createMemoryRouter(appRoutes, { initialEntries: ["/"] });
  const view = render(
    <AppProviders>
      <RouterProvider router={router} />
    </AppProviders>
  );
  return { ...view, router };
}

describe("Restored Overview page (/)", () => {
  it("renders the Hero with interactive 3D OverviewGlobe, 4-stage workflow, Featured Investigation sparkline, How to read guide, Dataset Registry, and Glossary", async () => {
    renderOverview();

    // 1. Hero h1, CTA, Methodology modal trigger, and interactive 3D globe controls
    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: /Trace what changed in Earth's rainfall/i,
      })
    ).toBeInTheDocument();

    expect(screen.getByRole("link", { name: /Start Investigation/i })).toHaveAttribute(
      "href",
      "/workspace/trend?variable=precipitation&region=sahel&start=1998&end=2025"
    );
    expect(screen.getByRole("button", { name: /Methodology & Limitations/i })).toBeInTheDocument();

    // Interactive 3D Earth Globe (with keyboard slider, Play/Pause, Reset)
    await waitFor(() => {
      expect(
        screen.getByRole("slider", { name: /Interactive globe centered on the Sahel study area/i })
      ).toBeInTheDocument();
    });
    expect(screen.getByRole("button", { name: /Reset globe view/i })).toBeInTheDocument();

    // 2. Four-stage workflow cards with <ol> semantics
    const workflowSection = screen
      .getByRole("heading", { level: 2, name: /Four-stage investigation workflow/i })
      .closest("section")!;
    const orderedList = workflowSection.querySelector("ol");
    expect(orderedList).not.toBeNull();
    expect(within(orderedList!).getByRole("link", { name: /Open Detect/i })).toHaveAttribute(
      "href",
      "/workspace/trend"
    );
    expect(within(orderedList!).getByRole("link", { name: /Open Investigate/i })).toHaveAttribute(
      "href",
      "/workspace/atmosphere"
    );
    expect(within(orderedList!).getByRole("link", { name: /Open Explain/i })).toHaveAttribute(
      "href",
      "/workspace/regional"
    );
    expect(within(orderedList!).getByRole("link", { name: /Open Report/i })).toHaveAttribute(
      "href",
      "/report"
    );

    // 3. Featured Investigation sparkline & preview metrics + How to read card
    await waitFor(() => {
      expect(
        screen.getByRole("img", {
          name: /Illustrative 1998 to 2025 JJAS seasonal precipitation sparkline/i,
        })
      ).toBeInTheDocument();
    });
    expect(screen.getByText(/Preview Theil–Sen Slope/i)).toBeInTheDocument();
    expect(screen.getByText(/Modified Mann–Kendall p-value/i)).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 2, name: /How to read these results/i })
    ).toBeInTheDocument();
    expect(screen.getByText(/Co-variability ≠ proof/i)).toBeInTheDocument();

    // 4. Full Dataset Registry cards
    const datasetsSection = screen
      .getByRole("heading", { level: 2, name: /Dataset Registry & Verification Status/i })
      .closest("section")!;
    await waitFor(() => {
      expect(within(datasetsSection).getByText("GPM IMERG Final V07")).toBeInTheDocument();
    });
    expect(within(datasetsSection).getByText("MERRA-2")).toBeInTheDocument();
    expect(within(datasetsSection).getByText("MODIS Terra/Aqua L3")).toBeInTheDocument();
    expect(within(datasetsSection).getByText("EarthCARE CPR/ATLID")).toBeInTheDocument();

    // 5. Plain-language glossary + RootShell footer
    expect(
      screen.getByRole("button", {
        name: /Plain-language statistical & Earth-observation glossary/i,
      })
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Results do not imply NASA endorsement\. Correlation does not establish causation\./i)
    ).toBeInTheDocument();
  });

  it("opens the Methodology & Limitations modal and handles dataset loading, empty, and retryable error states cleanly", async () => {
    const user = userEvent.setup();

    let shouldFail = true;
    server.use(
      http.get("*/api/v1/datasets", async () => {
        await delay(80);
        if (shouldFail) {
          return HttpResponse.json(
            { error: { code: "UPSTREAM_UNAVAILABLE", message: "down", retryable: false } },
            { status: 503 }
          );
        }
        return HttpResponse.json(MOCK_DATASETS);
      })
    );

    renderOverview();

    await screen.findByRole("heading", {
      level: 1,
      name: /Trace what changed in Earth's rainfall/i,
    });

    // Open Methodology modal
    await user.click(screen.getByRole("button", { name: /Methodology & Limitations/i }));
    expect(
      await screen.findByRole("dialog", { name: /Methodology & Scientific Boundaries/i })
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Close dialog" }));

    // Dataset error + Retry recovery
    const datasetsSection = screen
      .getByRole("heading", { level: 2, name: /Dataset Registry & Verification Status/i })
      .closest("section")!;
    await waitFor(() => {
      expect(
        within(datasetsSection).getByText("Dataset status could not be refreshed.")
      ).toBeInTheDocument();
    });

    shouldFail = false;
    await user.click(within(datasetsSection).getByRole("button", { name: "Retry" }));
    await waitFor(() => {
      expect(within(datasetsSection).getByText("GPM IMERG Final V07")).toBeInTheDocument();
    });
  });
});
