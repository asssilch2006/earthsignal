import fs from "node:fs";
import path from "node:path";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, describe, expect, it } from "vitest";
import { AppProviders } from "@/App";
import { MOCK_SCENARIOS } from "@/app/env";
import { appRoutes } from "@/app/router";
import { setActiveMockScenario } from "@/services/api/client";
import {
  computeEvidenceAnalysis,
  computeRegionalComparison,
  computeTrendAnalysis,
  fetchDatasets,
  fetchEarthcareProfile,
  fetchEvidenceReport,
  fetchFeaturedInvestigation,
  fetchMechanisms,
} from "@/services/api/endpoints";
import { MOCK_DATASETS, MOCK_DATASETS_NOT_VERIFIED } from "@/services/mocks/fixtures/datasets";
import {
  buildMockEvidence,
  MOCK_EVIDENCE_CONVECTION,
  MOCK_EVIDENCE_DUST,
  MOCK_EVIDENCE_DUST_GRIDDED,
  MOCK_EVIDENCE_EARTHCARE,
  MOCK_EVIDENCE_MOISTURE,
} from "@/services/mocks/fixtures/evidence";
import { MOCK_FEATURED_INVESTIGATION } from "@/services/mocks/fixtures/investigations";
import { MOCK_MECHANISMS } from "@/services/mocks/fixtures/mechanisms";
import {
  buildMockPreparedMonthly,
  buildMockPreparedSeasonal,
  MOCK_PREPARED_MONTHLY,
  MOCK_PREPARED_SEASONAL,
} from "@/services/mocks/fixtures/prepared";
import { buildMockRegionalComparison, MOCK_REGIONS } from "@/services/mocks/fixtures/regions";
import { buildMockReport, MOCK_REPORT } from "@/services/mocks/fixtures/report";
import {
  LOADING_SCENARIO_DELAY_MS,
  MOCK_SCENARIO_DEFINITIONS,
} from "@/services/mocks/fixtures/scenarios";
import {
  buildMockTrendResult,
  MOCK_TREND_NON_SIGNIFICANT,
  MOCK_TREND_SUCCESS,
  MOCK_TREND_WITH_EXTREMES,
} from "@/services/mocks/fixtures/trend";
import { createMulberry32, createSeededRng } from "@/services/mocks/prng";
import { server } from "@/services/mocks/server";
import {
  DatasetsResponseSchema,
  EvidenceResultSchema,
  InvestigationReportSchema,
  InvestigationSchema,
  MechanismsResponseSchema,
  PreparedDataSchema,
  RegionalAnalysisResponseSchema,
  RegionSchema,
  TrendResultSchema,
} from "@/types/api";

const REQUIRED_HEADER_COMMENT =
  "ILLUSTRATIVE MOCK DATA. NOT NASA OR ESA OUTPUT. Values are synthetic and exist only to test the interface.";

/** Recursively asserts that every provenance object anywhere inside a fixture carries is_illustrative === true. */
function assertAllProvenanceIllustrative(node: unknown, trail = "root"): void {
  if (!node || typeof node !== "object") return;
  if (Array.isArray(node)) {
    node.forEach((item, index) => assertAllProvenanceIllustrative(item, `${trail}[${index}]`));
    return;
  }
  const record = node as Record<string, unknown>;
  if ("provenance" in record && record.provenance && typeof record.provenance === "object") {
    const prov = record.provenance as Record<string, unknown>;
    expect(prov.is_illustrative, `Expected provenance.is_illustrative === true at ${trail}`).toBe(
      true
    );
  }
  for (const [key, value] of Object.entries(record)) {
    if (key !== "provenance") {
      assertAllProvenanceIllustrative(value, `${trail}.${key}`);
    }
  }
}

describe("SPEC-13 Mock Fixtures, Deterministic PRNG, Zod Contracts & 7 Scenarios", () => {
  afterEach(() => {
    setActiveMockScenario(null);
  });

  it("enforces required header comment and zero Math.random/Date.now across all mock fixture files", () => {
    const fixturesDir = path.resolve(process.cwd(), "src/services/mocks/fixtures");
    const expectedFiles = [
      "datasets.ts",
      "investigations.ts",
      "regions.ts",
      "prepared.ts",
      "trend.ts",
      "evidence.ts",
      "mechanisms.ts",
      "report.ts",
      "scenarios.ts",
    ];

    for (const file of expectedFiles) {
      const content = fs.readFileSync(path.join(fixturesDir, file), "utf8");
      expect(content.trimStart().startsWith("/*")).toBe(true);
      expect(content.slice(0, 260)).toContain(REQUIRED_HEADER_COMMENT);
      expect(content).not.toMatch(/\bMath\.random\s*\(/);
      expect(content).not.toMatch(/\bDate\.now\s*\(/);
      expect(content).not.toMatch(/2001[â€“-]2025/);
      expect(content).not.toMatch(/start(?:_year|Year)?\s*:\s*2001\b/);
    }

    const prngContent = fs.readFileSync(
      path.resolve(process.cwd(), "src/services/mocks/prng.ts"),
      "utf8"
    );
    expect(prngContent).not.toMatch(/\bMath\.random\s*\(/);
    expect(prngContent).not.toMatch(/\bDate\.now\s*\(/);
  });

  it("uses deterministic mulberry32 PRNG producing identical outputs across runs", () => {
    const a = createMulberry32(42);
    const b = createMulberry32(42);
    const seqA = Array.from({ length: 12 }, () => a());
    const seqB = Array.from({ length: 12 }, () => b());
    expect(seqA).toEqual(seqB);

    const rngA = createSeededRng("sahel-seed");
    const rngB = createSeededRng("sahel-seed");
    expect(rngA.range(10, 20)).toBe(rngB.range(10, 20));
    expect(rngA.centeredNoise(5)).toBe(rngB.centeredNoise(5));

    // Repeated fixture generation produces bit-identical output
    expect(buildMockPreparedMonthly("sahel", 1998, 2025)).toEqual(MOCK_PREPARED_MONTHLY);
    expect(buildMockPreparedSeasonal("sahel", 1998, 2025)).toEqual(MOCK_PREPARED_SEASONAL);
    expect(buildMockTrendResult("sahel", 1998, 2025)).toEqual(MOCK_TREND_SUCCESS);
    expect(buildMockTrendResult("sahel", 1998, 2025, { includeExtremes: true })).toEqual(
      MOCK_TREND_WITH_EXTREMES
    );
  });

  it("parses EVERY fixture against its Zod schema and enforces provenance.is_illustrative === true on all numeric fixtures", () => {
    // Datasets
    const datasets = DatasetsResponseSchema.parse(MOCK_DATASETS);
    expect(datasets).toHaveLength(4);
    expect(datasets.map((d) => ({ name: d.name, status: d.status, version: d.version }))).toEqual([
      { name: "GPM IMERG Final V07", status: "verified", version: "V07 (to verify)" },
      { name: "MERRA-2", status: "verified", version: "[version to verify]" },
      { name: "MODIS Terra/Aqua L3", status: "candidate", version: "[version to verify]" },
      { name: "EarthCARE CPR/ATLID", status: "candidate", version: "[version to verify]" },
    ]);
    for (const ds of datasets) {
      expect(ds.notes).toContain("status is a mock setting");
      expect(ds.temporal_coverage.start).not.toBe(2001);
    }

    const notVerifiedDatasets = DatasetsResponseSchema.parse(MOCK_DATASETS_NOT_VERIFIED);
    expect(notVerifiedDatasets.find((d) => d.id === "gpm-imerg")?.status).toBe("candidate");

    // Regions (4 provisional records, equal-longitude thirds of 10N-20N, 18W-20E, illustrative split)
    expect(MOCK_REGIONS).toHaveLength(4);
    for (const region of MOCK_REGIONS) {
      const parsed = RegionSchema.parse(region);
      expect(parsed.provisional).toBe(true);
      expect(parsed.bounds.lat_min).toBe(10);
      expect(parsed.bounds.lat_max).toBe(20);
      expect(parsed.geometry_note).toBe("illustrative split");
    }
    const [sahel, western, central, eastern] = MOCK_REGIONS;
    expect(sahel!.bounds.lon_min).toBe(-18);
    expect(sahel!.bounds.lon_max).toBe(20);
    expect(western!.bounds.lon_min).toBe(-18);
    expect(western!.bounds.lon_max).toBeCloseTo(-5.33, 2);
    expect(central!.bounds.lon_min).toBeCloseTo(-5.33, 2);
    expect(central!.bounds.lon_max).toBeCloseTo(7.33, 2);
    expect(eastern!.bounds.lon_min).toBeCloseTo(7.33, 2);
    expect(eastern!.bounds.lon_max).toBe(20);

    // Featured Investigation
    const featured = InvestigationSchema.parse(MOCK_FEATURED_INVESTIGATION);
    expect(featured.region_id).toBe("sahel");
    expect(featured.variable).toBe("precipitation");
    expect(featured.period).toEqual({ start_year: 1998, end_year: 2025 });
    expect(featured.season).toEqual({ start_month: 6, end_month: 9 });
    expect(featured.is_illustrative).toBe(true);

    // Prepared monthly (1998-01..2025-12, ~3% missing) & seasonal (JJAS)
    const monthly = PreparedDataSchema.parse(MOCK_PREPARED_MONTHLY);
    expect(monthly.observations).toHaveLength(28 * 12);
    expect(monthly.observations[0]!.date).toBe("1998-01-01");
    expect(monthly.observations[monthly.observations.length - 1]!.date).toBe("2025-12-01");
    const actualMissing = monthly.observations.filter((o) => o.missing).length;
    expect(actualMissing).toBe(monthly.missing_count);
    expect(actualMissing).toBeGreaterThanOrEqual(4);
    expect(actualMissing).toBeLessThanOrEqual(20);

    const seasonal = PreparedDataSchema.parse(MOCK_PREPARED_SEASONAL);
    expect(seasonal.time_resolution).toBe("seasonal");
    expect(seasonal.observations).toHaveLength(28);

    // Trend variants
    const trendSuccess = TrendResultSchema.parse(MOCK_TREND_SUCCESS);
    expect(trendSuccess.direction).toBe("decreasing");
    expect(trendSuccess.significant).toBe(true);
    expect(trendSuccess.sens_slope).toBeLessThan(0);
    expect(trendSuccess.ci).not.toBeNull();
    expect(trendSuccess.breakpoint_2014).not.toBeNull();
    expect(trendSuccess.extremes).toBeNull();

    const trendNonSig = TrendResultSchema.parse(MOCK_TREND_NON_SIGNIFICANT);
    expect(trendNonSig.direction).toBe("no_significant_trend");
    expect(trendNonSig.significant).toBe(false);
    expect(trendNonSig.p_value).toBeGreaterThan(0.05);
    expect(trendNonSig.sens_slope).not.toBeNull();

    const trendExtremes = TrendResultSchema.parse(MOCK_TREND_WITH_EXTREMES);
    expect(trendExtremes.extremes).toHaveLength(4);
    expect(trendExtremes.extremes!.map((e) => e.index)).toEqual(["rx1day", "r95p", "sdii", "cdd"]);
    for (const ex of trendExtremes.extremes!) {
      expect(ex.threshold_note.length).toBeGreaterThan(10);
    }

    // Evidence variants (moisture, convection, dust candidate time_series, dust verified gridded, earthcare candidate vertical_profile)
    const evMoisture = EvidenceResultSchema.parse(MOCK_EVIDENCE_MOISTURE);
    expect(evMoisture.kind).toBe("time_series");
    const evConvection = EvidenceResultSchema.parse(MOCK_EVIDENCE_CONVECTION);
    expect(evConvection.kind).toBe("time_series");
    const evDust = EvidenceResultSchema.parse(MOCK_EVIDENCE_DUST);
    expect(evDust.kind).toBe("time_series");
    expect(evDust.provenance.status).toBe("candidate");
    expect(evDust.grid).toBeNull();

    const evDustGridded = EvidenceResultSchema.parse(MOCK_EVIDENCE_DUST_GRIDDED);
    expect(evDustGridded.kind).toBe("gridded");
    expect(evDustGridded.provenance.status).toBe("verified");
    expect(evDustGridded.grid && evDustGridded.grid.length).toBeGreaterThan(0);

    const evEarthcare = EvidenceResultSchema.parse(MOCK_EVIDENCE_EARTHCARE);
    expect(evEarthcare.kind).toBe("vertical_profile");
    expect(evEarthcare.mechanism_id).toBeNull();
    expect(evEarthcare.provenance.status).toBe("candidate");

    // Mechanisms (3 in_mvp, 2 out-of-MVP, all inconclusive, placeholder references)
    const mechanisms = MechanismsResponseSchema.parse(MOCK_MECHANISMS);
    expect(mechanisms.filter((m) => m.in_mvp).map((m) => m.mechanism_key)).toEqual([
      "atmospheric_moisture",
      "organized_convection",
      "dust_aerosol",
    ]);
    expect(mechanisms.filter((m) => !m.in_mvp).map((m) => m.mechanism_key)).toEqual([
      "west_african_monsoon_itcz",
      "soil_moisture_energy",
    ]);
    for (const mech of mechanisms) {
      expect(mech.confidence).toBe("inconclusive");
      for (const ref of mech.references) {
        expect(ref.label).toBe("[reference to verify]");
      }
    }

    // Regional & Report
    const regionalSuccess = RegionalAnalysisResponseSchema.parse(
      buildMockRegionalComparison("ana-sahel-1998-2025", ["western", "central", "eastern"])
    );
    const regionalPartial = RegionalAnalysisResponseSchema.parse(
      buildMockRegionalComparison("ana-sahel-1998-2025", ["western", "central", "eastern"], {
        partialFailure: true,
        failedRegionId: "central",
      })
    );
    const report = InvestigationReportSchema.parse(MOCK_REPORT);
    expect(report.references).toEqual(["[reference to verify]"]);
    expect(report.is_illustrative).toBe(true);

    // Exhaustive provenance.is_illustrative === true check across every numeric-bearing fixture
    for (const fixture of [
      monthly,
      seasonal,
      trendSuccess,
      trendNonSig,
      trendExtremes,
      evMoisture,
      evConvection,
      evDust,
      evDustGridded,
      evEarthcare,
      regionalSuccess,
      regionalPartial,
      report,
      buildMockEvidence("ana-western-1998-2025", "moisture"),
      buildMockReport("ana-central-2000-2024"),
    ]) {
      assertAllProvenanceIllustrative(fixture);
    }
  });

  it("handles all seven X-Mock-Scenario states including 8s loading delay, 409 candidate GPM, 500 INTERNAL trend, and partial regional failure in error scenario", async () => {
    expect(MOCK_SCENARIO_DEFINITIONS.loading.delayMs).toBe(LOADING_SCENARIO_DELAY_MS);
    expect(LOADING_SCENARIO_DELAY_MS).toBe(8_000);

    // 1. success
    setActiveMockScenario("success");
    const successDatasets = await fetchDatasets();
    expect(successDatasets.find((d) => d.id === "gpm-imerg")?.status).toBe("verified");
    expect(successDatasets.find((d) => d.id === "earthcare-atlid")?.status).toBe("candidate");
    const successTrend = await computeTrendAnalysis({
      investigation_id: "inv-sahel-jjas-1998-2025",
      variable: "precipitation",
      region_id: "sahel",
      start_year: 1998,
      end_year: 2025,
    });
    expect(successTrend.trend.direction).toBe("decreasing");
    expect(successTrend.trend.provenance.is_illustrative).toBe(true);

    // 2. no_data -> 404 NO_DATA
    setActiveMockScenario("no_data");
    await expect(
      computeTrendAnalysis({
        investigation_id: "inv-sahel-jjas-1998-2025",
        variable: "precipitation",
        region_id: "sahel",
        start_year: 1998,
        end_year: 2025,
      })
    ).rejects.toMatchObject({ status: 404, code: "NO_DATA" });

    // 3. not_verified -> 409 DATASET_NOT_VERIFIED + candidate GPM on /datasets
    setActiveMockScenario("not_verified");
    const notVerDatasets = await fetchDatasets();
    expect(notVerDatasets.find((d) => d.id === "gpm-imerg")?.status).toBe("candidate");
    await expect(
      computeTrendAnalysis({
        investigation_id: "inv-sahel-jjas-1998-2025",
        variable: "precipitation",
        region_id: "sahel",
        start_year: 1998,
        end_year: 2025,
      })
    ).rejects.toMatchObject({ status: 409, code: "DATASET_NOT_VERIFIED" });

    // 4. insufficient -> 422 INSUFFICIENT_OBSERVATIONS
    setActiveMockScenario("insufficient");
    await expect(
      computeTrendAnalysis({
        investigation_id: "inv-sahel-jjas-1998-2025",
        variable: "precipitation",
        region_id: "sahel",
        start_year: 1998,
        end_year: 2025,
      })
    ).rejects.toMatchObject({ status: 422, code: "INSUFFICIENT_OBSERVATIONS" });

    // 5. non_significant -> 200 with no_significant_trend
    setActiveMockScenario("non_significant");
    const nonSig = await computeTrendAnalysis({
      investigation_id: "inv-sahel-jjas-1998-2025",
      variable: "precipitation",
      region_id: "sahel",
      start_year: 1998,
      end_year: 2025,
    });
    expect(nonSig.trend.direction).toBe("no_significant_trend");
    expect(nonSig.trend.significant).toBe(false);
    expect(nonSig.trend.p_value).toBeGreaterThan(0.05);

    // 6. error -> 500 INTERNAL retryable:true on trend, AND partial result on regional (western OK, central 422, eastern OK)
    setActiveMockScenario("error");
    await expect(
      computeTrendAnalysis({
        investigation_id: "inv-sahel-jjas-1998-2025",
        variable: "precipitation",
        region_id: "sahel",
        start_year: 1998,
        end_year: 2025,
      })
    ).rejects.toMatchObject({ status: 500, code: "INTERNAL", retryable: true });

    const errorRegional = await computeRegionalComparison("ana-sahel-1998-2025", [
      "western",
      "central",
      "eastern",
    ]);
    expect(errorRegional.results).toHaveLength(3);
    expect("error" in errorRegional.results[0]!).toBe(false);
    expect(errorRegional.results[0]!.region_id).toBe("western");
    const centralResult = errorRegional.results[1]!;
    expect("error" in centralResult).toBe(true);
    if ("error" in centralResult) {
      expect(centralResult.region_id).toBe("central");
      expect(centralResult.error.code).toBe("INSUFFICIENT_OBSERVATIONS");
      expect(centralResult.error.details?.http_status).toBe(422);
    }
    expect("error" in errorRegional.results[2]!).toBe(false);
    expect(errorRegional.results[2]!.region_id).toBe("eastern");

    // Verify remaining endpoints parse cleanly in success scenario
    setActiveMockScenario("success");
    const [featured, ev, ec, mechs, rep] = await Promise.all([
      fetchFeaturedInvestigation(),
      computeEvidenceAnalysis("ana-sahel-1998-2025", "moisture"),
      fetchEarthcareProfile("ana-sahel-1998-2025"),
      fetchMechanisms("inv-sahel-jjas-1998-2025"),
      fetchEvidenceReport("ana-sahel-1998-2025"),
    ]);
    expect(featured.is_illustrative).toBe(true);
    expect(ev.provenance.is_illustrative).toBe(true);
    expect(ec.provenance.is_illustrative).toBe(true);
    expect(ec.provenance.status).toBe("candidate");
    expect(mechs.every((m) => m.confidence === "inconclusive")).toBe(true);
    expect(rep.is_illustrative).toBe(true);
  });

  it("switches the Trend Explorer UI through all seven scenarios via the dev selector while keeping the 'Mock data' pill visible in every scenario", async () => {
    const user = userEvent.setup();

    // Use a fast loading-scenario override in this UI transition test so it completes quickly
    // while still exercising the real dev scenario selector + X-Mock-Scenario header + loading skeleton.
    server.use(
      http.post("*/api/v1/analyses/trend", async ({ request }) => {
        if (request.headers.get("X-Mock-Scenario") === "loading") {
          await new Promise((r) => setTimeout(r, 150));
          return HttpResponse.json({
            analysis_id: "ana-sahel-1998-2025",
            trend: MOCK_TREND_SUCCESS,
          });
        }
        return undefined;
      })
    );

    const router = createMemoryRouter(appRoutes, {
      initialEntries: ["/workspace/trend?variable=precipitation&region=sahel&start=1998&end=2025"],
    });
    render(
      <AppProviders>
        <RouterProvider router={router} />
      </AppProviders>
    );

    const selector = await screen.findByRole("combobox", { name: "Mock API scenario" });
    expect(screen.getByTestId("mock-data-badge")).toHaveTextContent("Mock data");

    // Confirm all 7 scenarios exist in the dev selector
    expect(
      Array.from((selector as HTMLSelectElement).options).map((o) => o.value)
    ).toEqual([...MOCK_SCENARIOS]);

    // 1. success
    await waitFor(() => {
      expect(screen.getByText("Decreasing")).toBeInTheDocument();
    });
    expect(screen.getByTestId("mock-data-badge")).toBeVisible();

    // 2. non_significant
    await user.selectOptions(selector, "non_significant");
    await waitFor(() => {
      expect(screen.getByText("No significant trend")).toBeInTheDocument();
    });
    expect(screen.getByTestId("mock-data-badge")).toBeVisible();

    // 3. no_data
    await user.selectOptions(selector, "no_data");
    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: /No verified data for this variable and period\./i })
      ).toBeInTheDocument();
    });
    expect(screen.getByTestId("mock-data-badge")).toBeVisible();

    // 4. not_verified
    await user.selectOptions(selector, "not_verified");
    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: /This dataset has not yet been verified\./i })
      ).toBeInTheDocument();
    });
    expect(screen.getByTestId("mock-data-badge")).toBeVisible();

    // 5. insufficient
    await user.selectOptions(selector, "insufficient");
    await waitFor(() => {
      expect(
        screen.getByRole("heading", {
          name: /Too few valid observations for reliable trend analysis\./i,
        })
      ).toBeInTheDocument();
    });
    expect(screen.getByTestId("mock-data-badge")).toBeVisible();

    // 6. error
    await user.selectOptions(selector, "error");
    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: /Analysis could not be completed\. See details\./i })
      ).toBeInTheDocument();
    });
    expect(screen.getByTestId("mock-data-badge")).toBeVisible();

    // 7. loading -> transitions through loading state then resolves to success
    await user.selectOptions(selector, "loading");
    expect(screen.getByTestId("mock-data-badge")).toBeVisible();
    await waitFor(() => {
      expect(screen.getByText("Decreasing")).toBeInTheDocument();
    });
    expect(screen.getByTestId("mock-data-badge")).toBeVisible();
  }, 15_000);
});
