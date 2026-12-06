import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router";
import { describe, expect, it } from "vitest";
import { AppProviders } from "@/App";
import { Shell } from "@/components/layout/Shell";
import { AtmosphericInvestigatorView } from "@/features/atmosphere/AtmosphericInvestigatorView";
import { EvidenceReportView } from "@/features/report/EvidenceReportView";
import { TrendExplorerView } from "@/features/trend/TrendExplorerView";
import { WorkspaceLayout } from "@/routes/workspace/layout";
import { MOCK_DATASETS } from "@/services/mocks/fixtures/datasets";
import { buildMockEvidence } from "@/services/mocks/fixtures/evidence";
import { buildMockReport } from "@/services/mocks/fixtures/report";
import { buildMockTrendResult } from "@/services/mocks/fixtures/trend";
import { useInvestigationStore } from "@/stores/investigationStore";
import { deriveEvidenceStatus } from "@/types/api";

describe("Scientific Honesty & Guardrails", () => {
  it("derives Not yet evaluated when comparison metrics are null (Dust candidate)", () => {
    const dust = buildMockEvidence("ana-sahel-1998-2025", "dust");
    expect(dust.comparison.relationship).toBeNull();
    expect(dust.comparison.statistic_p).toBeNull();
    expect(deriveEvidenceStatus(dust, true)).toBe("Not yet evaluated");
    expect(dust.provenance.status).toBe("candidate");
  });

  it("derives Not yet evaluated even on verified evidence when no trend has been computed", () => {
    const moisture = buildMockEvidence("ana-sahel-1998-2025", "moisture");
    expect(deriveEvidenceStatus(moisture, false)).toBe("Not yet evaluated");
    expect(deriveEvidenceStatus(moisture, true)).toBe("Supporting");
  });

  it("matches every provenance status against the dataset registry", () => {
    const byId = new Map(MOCK_DATASETS.map((d) => [d.id, d.status]));
    const report = buildMockReport("ana-sahel-1998-2025");
    expect(report.trend?.provenance.status).toBe(byId.get(report.trend!.provenance.dataset_id));
    for (const ev of report.evidence) {
      expect(ev.provenance.status).toBe(byId.get(ev.provenance.dataset_id));
    }
  });

  it("renders candidate Dust mechanism with Not yet evaluated status and zero NASA endorsement", async () => {
    useInvestigationStore.setState({ hasComputedTrend: true, activeAnalysisId: "ana-sahel-1998-2025" });

    render(
      <AppProviders>
        <MemoryRouter initialEntries={["/workspace/atmosphere?mech=dust"]}>
          <Shell datasets={MOCK_DATASETS}>
            <Routes>
              <Route path="/workspace" element={<WorkspaceLayout />}>
                <Route path="atmosphere" element={<AtmosphericInvestigatorView />} />
              </Route>
            </Routes>
          </Shell>
        </MemoryRouter>
      </AppProviders>
    );

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: /Dust–radiation interaction \(candidate mechanism\)/i })
      ).toBeInTheDocument();
    });

    expect(screen.getAllByText(/Not yet evaluated/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText("Candidate").length).toBeGreaterThan(0);
    expect(screen.getAllByText(/ESA\/JAXA EarthCARE/i).length).toBeGreaterThan(0);
  });

  it("renders non_significant trend (HTTP 200) with exact required scientific sentence", async () => {
    window.localStorage.setItem("es-mock-scenario", "non_significant");
    const nonSig = buildMockTrendResult("sahel", 1998, 2025, { nonSignificant: true });
    expect(nonSig.direction).toBe("no_significant_trend");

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
        screen.getAllByText(/No statistically significant monotonic trend detected\. This does not prove that no change occurred\./i).length
      ).toBeGreaterThan(0);
    });
  });

  it("renders inline ILLUSTRATIVE markers across Evidence Report metrics", async () => {
    const user = userEvent.setup();
    render(
      <AppProviders>
        <MemoryRouter initialEntries={["/report"]}>
          <Shell datasets={MOCK_DATASETS}>
            <Routes>
              <Route path="/report" element={<EvidenceReportView />} />
            </Routes>
          </Shell>
        </MemoryRouter>
      </AppProviders>
    );

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { level: 1, name: "EarthSignal Scientific Investigation Report" })
      ).toBeInTheDocument();
    });
    expect(screen.getAllByText(/ILLUSTRATIVE|\(illustrative\)/i).length).toBeGreaterThan(3);
    expect(
      screen.getByRole("heading", { level: 2, name: "Executive summary" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 2, name: "Scientific limitations" })
    ).toBeInTheDocument();

    const copyBtn = screen.getByRole("button", { name: /Copy Summary/i });
    await user.click(copyBtn);
  });
});
