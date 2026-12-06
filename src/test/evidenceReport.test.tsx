import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { MemoryRouter, Route, Routes } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AppProviders } from "@/App";
import { Shell } from "@/components/layout/Shell";
import { DEFAULT_DRAFT, useDraftStore } from "@/features/investigation/draftStore";
import { EvidenceReportView } from "@/features/report/EvidenceReportView";
import {
  buildProcessedTrendCsv,
  FIXED_SCIENTIFIC_LIMITATIONS,
  REPORT_RESEARCH_QUESTION,
} from "@/features/report/reportFormatting";
import { MOCK_DATASETS } from "@/services/mocks/fixtures/datasets";
import { buildMockReport } from "@/services/mocks/fixtures/report";
import { buildMockTrendResult } from "@/services/mocks/fixtures/trend";
import { server } from "@/services/mocks/server";

function renderReport(initialEntries: string[] = ["/report"]) {
  return render(
    <AppProviders>
      <MemoryRouter initialEntries={initialEntries}>
        <Shell datasets={MOCK_DATASETS}>
          <Routes>
            <Route path="/report" element={<EvidenceReportView />} />
            <Route path="/workspace/trend" element={<div>Trend Target</div>} />
            <Route path="/workspace/atmosphere" element={<div>Atmosphere Target</div>} />
            <Route path="/workspace/regional" element={<div>Regional Target</div>} />
          </Routes>
        </Shell>
      </MemoryRouter>
    </AppProviders>
  );
}

describe("EarthSignal Scientific Investigation Report (/report)", () => {
  beforeEach(() => {
    useDraftStore.setState({
      draft: { ...DEFAULT_DRAFT },
      activeAnalysisId: "ana-sahel-1998-2025",
      computedTrendIds: ["ana-sahel-1998-2025"],
      lastRunAt: "2025-12-31T00:00:00Z",
      hasComputedTrend: true,
      lastWorkspaceTab: "/workspace/trend",
      lastWorkspaceSearch: "",
      selectedSubregions: ["western", "central", "eastern"],
      hoveredRegionId: null,
    });
  });

  it("renders exactly six sections in order, dynamic subtitle, 8-col Data sources table, confidence pills, EarthCARE warning, and 5 fixed limitations", async () => {
    useDraftStore.setState({
      activeAnalysisId: "ana-central-2002-2022",
      draft: {
        variable: "precipitation",
        regionId: "central",
        startYear: 2002,
        endYear: 2022,
      },
      lastWorkspaceTab: "/workspace/regional",
    });

    renderReport();

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { level: 1, name: "EarthSignal Scientific Investigation Report" })
      ).toBeInTheDocument();
    });

    // Subtitle generated dynamically from applied period (not hardcoded 1998-2025)
    expect(
      screen.getByText("Sahel rainfall and atmospheric processes, 2002–2022")
    ).toBeInTheDocument();

    // Back link returns to stored lastWorkspaceTab
    const backLink = screen.getByRole("link", { name: /← Back to Workspace/i });
    expect(backLink).toHaveAttribute("href", "/workspace/regional");

    // Exactly six report sections in strict order
    const main = screen.getByRole("main");
    const sectionH2s = Array.from(main.querySelectorAll("section[aria-labelledby] > h2, section[aria-labelledby] > div > h2")).map(
      (h) => h.textContent?.trim()
    );
    expect(sectionH2s).toEqual([
      "Executive summary",
      "Data sources",
      "Trend results",
      "Regional comparison",
      "Physical evidence",
      "Scientific limitations",
    ]);

    // Top plain anchored section index links to #sec-1..#sec-6
    const reportToc = screen.getByRole("navigation", { name: "Report sections" });
    expect(within(reportToc).getByRole("link", { name: /3\. Trend results/i })).toHaveAttribute(
      "href",
      "#sec-3"
    );

    // Section headings link directly to their Workspace tabs
    expect(
      within(screen.getByRole("heading", { level: 2, name: /Trend results/i })).getByRole("link")
    ).toHaveAttribute("href", "/workspace/trend");
    expect(
      within(screen.getByRole("heading", { level: 2, name: /Regional comparison/i })).getByRole(
        "link"
      )
    ).toHaveAttribute("href", "/workspace/regional");
    expect(
      within(screen.getByRole("heading", { level: 2, name: /Physical evidence/i })).getByRole("link")
    ).toHaveAttribute("href", "/workspace/atmosphere");

    // Research question exact text
    expect(screen.getByText(REPORT_RESEARCH_QUESTION)).toBeInTheDocument();

    // Data sources table: caption "Data sources and status", 8 exact columns, candidate shows "Not verified"
    const dsRegion = screen.getByRole("region", { name: "Data sources and status" });
    const dsTable = within(dsRegion).getByRole("table");
    expect(dsTable.querySelector("caption")).toHaveTextContent("Data sources and status");
    const dsHeaders = Array.from(dsTable.querySelectorAll('thead th[scope="col"]')).map((th) =>
      th.textContent?.trim()
    );
    expect(dsHeaders).toEqual([
      "Dataset",
      "Version",
      "Agency",
      "Variable",
      "Units",
      "Region",
      "Period",
      "Status",
    ]);
    expect(within(dsTable).getAllByText("Not verified").length).toBeGreaterThanOrEqual(2);

    // Confidence pills expose accessible "Confidence: <label>"
    expect(screen.getAllByLabelText(/^Confidence: /i).length).toBeGreaterThanOrEqual(3);

    // EarthCARE case study warning + all 5 fixed limitations exact text
    for (const statement of FIXED_SCIENTIFIC_LIMITATIONS) {
      expect(screen.getAllByText(statement).length).toBeGreaterThanOrEqual(1);
    }

    // Forbidden out-of-scope terms must not appear anywhere on the report
    const bodyText = main.textContent ?? "";
    expect(bodyText).not.toMatch(/Future scenarios|Solution comparison|Impact indicators|Water balance|2001–2025/i);
  });

  it("handles empty state when no analysis has been run yet", async () => {
    useDraftStore.setState({
      hasComputedTrend: false,
      activeAnalysisId: "",
    });

    renderReport();

    await waitFor(() => {
      expect(
        screen.getByRole("heading", {
          name: "No analysis has been run yet. Run the Trend Explorer to generate this report.",
        })
      ).toBeInTheDocument();
    });
    expect(screen.getByRole("link", { name: "Go to Trend Explorer" })).toHaveAttribute(
      "href",
      "/workspace/trend"
    );
  });

  it("handles partial report, stale banner, dataset_not_verified, and retryable error states", async () => {
    // 1. Partial report (missing regional comparison) + stale draft
    server.use(
      http.get("*/api/v1/analyses/:analysisId/report", () =>
        HttpResponse.json(
          buildMockReport("ana-sahel-1998-2025", "sahel", 1998, 2025, { omitRegional: true })
        )
      )
    );
    useDraftStore.setState({
      draft: {
        variable: "precipitation",
        regionId: "western",
        startYear: 1998,
        endYear: 2025,
      },
      lastWorkspaceTab: "/workspace/atmosphere",
    });

    const partialView = renderReport();

    await waitFor(() => {
      expect(
        screen.getByText(/Some sections are not computed: Regional comparison\./i)
      ).toBeInTheDocument();
    });
    expect(
      screen.getByText("Regional comparison not computed for this report.")
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Stale: this report reflects a run at .* with different settings\./i)
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Go to Workspace to update/i })).toHaveAttribute(
      "href",
      "/workspace/atmosphere"
    );
    partialView.unmount();
    server.resetHandlers();

    // 2. Unverified dataset disables CSV button and shows unverified state in Trend results
    window.localStorage.setItem("es-mock-scenario", "not_verified");
    useDraftStore.setState({ draft: { ...DEFAULT_DRAFT } });
    const unverifiedView = renderReport();

    await waitFor(() => {
      expect(
        screen.getAllByText("This dataset has not yet been verified.").length
      ).toBeGreaterThanOrEqual(1);
    });
    expect(screen.getByRole("button", { name: /Download Data \(CSV\)/i })).toBeDisabled();
    expect(screen.getByText("[finding]")).toBeInTheDocument();
    unverifiedView.unmount();

    // 3. Error state with Retry and View details
    window.localStorage.setItem("es-mock-scenario", "error");
    const errorView = renderReport();

    await waitFor(
      () => {
        expect(
          screen.getByRole("heading", { name: "Report could not be generated. See details." })
        ).toBeInTheDocument();
      },
      { timeout: 3000 }
    );
    expect(screen.getByRole("button", { name: /Retry/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /View details/i })).toBeInTheDocument();
    errorView.unmount();
  });

  it("supports Download PDF (print), RFC 4180 CSV export format, and Copy Summary with confirmation and fallback", async () => {
    const user = userEvent.setup();
    const printSpy = vi.spyOn(window, "print").mockImplementation(() => undefined);
    const writeTextSpy = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: writeTextSpy },
      configurable: true,
    });

    // Verify RFC 4180 CSV format directly
    const trend = buildMockTrendResult("sahel", 1998, 2025);
    const csv = buildProcessedTrendCsv(trend);
    expect(csv).not.toBeNull();
    const lines = csv!.trim().split("\r\n");
    expect(lines[0]).toBe(
      "date,value,unit,variable,dataset,dataset_version,region,is_illustrative"
    );
    expect(lines.length).toBe(trend.series.length + 1);
    expect(lines[1]).toContain(",precipitation,GPM IMERG Final V07,");
    expect(lines[1]).toContain(",Full study area,true");

    renderReport();

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { level: 1, name: "EarthSignal Scientific Investigation Report" })
      ).toBeInTheDocument();
    });

    // Download PDF invokes window.print
    await user.click(screen.getByRole("button", { name: /Download PDF/i }));
    expect(printSpy).toHaveBeenCalledTimes(1);

    // Copy Summary writes executive summary and shows "Summary copied."
    await user.click(screen.getByRole("button", { name: /Copy Summary/i }));
    await waitFor(() => {
      expect(screen.getByText("Summary copied.")).toBeInTheDocument();
    });
    expect(writeTextSpy).toHaveBeenCalledWith(expect.stringContaining(REPORT_RESEARCH_QUESTION));

    // Clipboard failure shows graceful fallback message
    writeTextSpy.mockRejectedValueOnce(new Error("denied"));
    await user.click(screen.getByRole("button", { name: /Copy Summary/i }));
    await waitFor(() => {
      expect(screen.getByText(/Clipboard unavailable/i)).toBeInTheDocument();
    });

    printSpy.mockRestore();
  });
});
