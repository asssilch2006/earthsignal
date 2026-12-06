import { http, HttpResponse } from "msw";
import { afterEach, describe, expect, it, vi } from "vitest";
import { parseEnv } from "@/app/env";
import { apiRequest, setActiveMockScenario } from "@/services/api/client";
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
import { ApiError, mapErrorToUiState, mapTrendToUiState } from "@/services/api/errors";
import { server } from "@/services/mocks/server";
import {
  DatasetsResponseSchema,
  PreparedDataSchema,
  RegionSchema,
  TrendResultSchema,
} from "@/types/api";

describe("SPEC-04 API Contract, Zod Schemas, Client & Error Mapping", () => {
  afterEach(() => {
    setActiveMockScenario(null);
    vi.restoreAllMocks();
  });

  it("validates Region and PreparedData schemas strictly", () => {
    const validRegion = RegionSchema.parse({
      id: "sahel",
      label: "Full study area",
      bounds: { lat_min: 10, lat_max: 18, lon_min: -18, lon_max: 25 },
      provisional: true,
    });
    expect(validRegion.provisional).toBe(true);

    expect(() =>
      RegionSchema.parse({
        id: "sahel",
        label: "Full study area",
        bounds: { lat_min: 10, lat_max: 18, lon_min: -18, lon_max: 25 },
        provisional: false,
      })
    ).toThrow();

    const prepared = PreparedDataSchema.parse({
      id: "prep-sahel-1998-2025",
      dataset_id: "gpm-imerg",
      region_id: "sahel",
      time_resolution: "seasonal",
      observations: [
        { date: "1998-09-30", value: 452.1, anomaly: -4.2, missing: false },
        { date: "1999-09-30", value: null, anomaly: null, missing: true },
      ],
      missing_count: 1,
      qc_status: "passed",
      actual_period: { start: "1998-06-01", end: "2025-09-30" },
      provenance: {
        dataset_id: "gpm-imerg",
        dataset_name: "NASA GPM IMERG",
        version: "[version to verify]",
        agency: "NASA GES DISC / Earthdata",
        variable: "precipitation",
        unit: "mm/season",
        region_id: "sahel",
        period: { start_year: 1998, end_year: 2025 },
        time_resolution: "seasonal",
        method: "JJAS accumulation",
        quality_control: "Completeness >= 96%",
        limitations: ["Provisional subregion split (not validated)."],
        status: "verified",
        is_illustrative: true,
      },
    });
    expect(prepared.observations).toHaveLength(2);
  });

  it("returns typed, Zod-parsed payloads for all 8 /api/v1 endpoints", async () => {
    const [datasets, featured, trendRes, evidence, earthcare, regional, mechanisms, report] =
      await Promise.all([
        fetchDatasets(),
        fetchFeaturedInvestigation(),
        computeTrendAnalysis({
          investigation_id: "inv-sahel-jjas-1998-2025",
          variable: "precipitation",
          region_id: "sahel",
          start_year: 1998,
          end_year: 2025,
        }),
        computeEvidenceAnalysis("ana-sahel-1998-2025", "moisture"),
        fetchEarthcareProfile("ana-sahel-1998-2025"),
        computeRegionalComparison("ana-sahel-1998-2025", ["western", "central", "eastern"]),
        fetchMechanisms("inv-sahel-jjas-1998-2025"),
        fetchEvidenceReport("ana-sahel-1998-2025"),
      ]);

    expect(datasets.length).toBeGreaterThanOrEqual(4);
    expect(featured.variable).toBe("precipitation");
    expect(featured.period).toEqual({ start_year: 1998, end_year: 2025 });
    expect(trendRes.trend.region_id).toBe("sahel");
    expect(evidence.mechanism_id).toBe("moisture");
    expect(earthcare.kind).toBe("vertical_profile");
    expect(earthcare.mechanism_id).toBeNull();
    expect(regional.results).toHaveLength(3);
    expect(mechanisms.filter((m) => m.in_mvp).map((m) => m.mechanism_key)).toEqual([
      "atmospheric_moisture",
      "organized_convection",
      "dust_aerosol",
    ]);
    expect(report.applied_settings.start_year).toBe(1998);
  });

  it("surfaces a deliberately malformed mock response as SCHEMA_MISMATCH â†’ error UI state", async () => {
    server.use(
      http.get("*/api/v1/datasets", () =>
        HttpResponse.json([{ id: 123, broken_payload: true }])
      )
    );

    let caught: unknown;
    try {
      await fetchDatasets();
    } catch (err) {
      caught = err;
    }

    expect(caught).toBeInstanceOf(ApiError);
    const apiErr = caught as ApiError;
    expect(apiErr.code).toBe("SCHEMA_MISMATCH");
    expect(mapErrorToUiState(apiErr)).toBe("error");
  });

  it("falls back to INTERNAL when a non-2xx error body fails ApiErrorBody parsing", async () => {
    server.use(
      http.get("*/api/v1/datasets", () =>
        HttpResponse.json({ unexpected: "shape" }, { status: 502 })
      )
    );

    let caught: unknown;
    try {
      await apiRequest("/api/v1/datasets", DatasetsResponseSchema, undefined, {
        retryDelaysMs: [],
      });
    } catch (err) {
      caught = err;
    }

    expect(caught).toBeInstanceOf(ApiError);
    const apiErr = caught as ApiError;
    expect(apiErr.code).toBe("INTERNAL");
    expect(apiErr.status).toBe(502);
    expect(mapErrorToUiState(apiErr)).toBe("error");
  });

  it("retries retryable GET requests twice and NEVER retries POST requests", async () => {
    let getCalls = 0;
    server.use(
      http.get("*/api/v1/datasets", () => {
        getCalls += 1;
        return HttpResponse.json(
          { error: { code: "UPSTREAM_UNAVAILABLE", message: "temp down", retryable: true } },
          { status: 503 }
        );
      })
    );

    await expect(
      apiRequest("/api/v1/datasets", DatasetsResponseSchema, undefined, {
        retryDelaysMs: [1, 1],
      })
    ).rejects.toMatchObject({ code: "UPSTREAM_UNAVAILABLE" });
    expect(getCalls).toBe(3); // 1 initial + 2 retries

    let postCalls = 0;
    server.use(
      http.post("*/api/v1/analyses/trend", () => {
        postCalls += 1;
        return HttpResponse.json(
          { error: { code: "UPSTREAM_UNAVAILABLE", message: "temp down", retryable: true } },
          { status: 503 }
        );
      })
    );

    await expect(
      apiRequest(
        "/api/v1/analyses/trend",
        TrendResultSchema,
        { method: "POST", body: JSON.stringify({}) },
        { retryDelaysMs: [1, 1] }
      )
    ).rejects.toMatchObject({ code: "UPSTREAM_UNAVAILABLE" });
    expect(postCalls).toBe(1); // POST is NEVER retried
  });

  it("sends X-Mock-Scenario header only when useMock is true", async () => {
    const seenHeaders: Array<string | null> = [];
    server.use(
      http.get("*/api/v1/datasets", ({ request }) => {
        seenHeaders.push(request.headers.get("X-Mock-Scenario"));
        return HttpResponse.json([]);
      })
    );

    setActiveMockScenario("non_significant");
    await apiRequest("/api/v1/datasets", DatasetsResponseSchema, undefined, {
      useMock: true,
    });
    await apiRequest("/api/v1/datasets", DatasetsResponseSchema, undefined, {
      useMock: false,
      baseUrl: "http://localhost:3000",
    });

    expect(seenHeaders).toEqual(["non_significant", null]);
  });

  it("maps error codes and non-significant trends to exact UI states", async () => {
    expect(
      mapErrorToUiState(
        new ApiError({ code: "NO_DATA", message: "none", retryable: false }, 404)
      )
    ).toBe("no_data");
    expect(
      mapErrorToUiState(
        new ApiError({ code: "DATASET_NOT_VERIFIED", message: "candidate", retryable: false }, 409)
      )
    ).toBe("dataset_not_verified");
    expect(
      mapErrorToUiState(
        new ApiError(
          { code: "INSUFFICIENT_OBSERVATIONS", message: "too few", retryable: false },
          422
        )
      )
    ).toBe("insufficient_observations");
    expect(
      mapErrorToUiState(
        new ApiError({ code: "TIMEOUT", message: "timeout", retryable: true }, 408)
      )
    ).toBe("error");
    expect(
      mapErrorToUiState(
        new ApiError({ code: "NETWORK", message: "offline", retryable: true }, 0)
      )
    ).toBe("error");
    expect(
      mapErrorToUiState(
        new ApiError({ code: "SCHEMA_MISMATCH", message: "bad", retryable: false }, 200)
      )
    ).toBe("error");

    setActiveMockScenario("non_significant");
    const nonSig = await computeTrendAnalysis({
      investigation_id: "inv-sahel-jjas-1998-2025",
      variable: "precipitation",
      region_id: "sahel",
      start_year: 1998,
      end_year: 2025,
    });
    expect(nonSig.trend.direction).toBe("no_significant_trend");
    expect(mapTrendToUiState(nonSig.trend)).toBe("non_significant");
  });

  it("Zod-validates env with defaults (VITE_USE_MOCK=false, VITE_MOCK_SCENARIO=success) and fails fast on invalid values", () => {
    const tileUrl = "https://example.test/tiles/{z}/{y}/{x}.png";

    const parsedReal = parseEnv({
      VITE_API_BASE_URL: "https://api.earthsignal.example/",
      VITE_MAP_TILE_URL: tileUrl,
    });
    expect(parsedReal.useMock).toBe(false);
    expect(parsedReal.mockScenario).toBe("success");
    expect(parsedReal.apiBaseUrl).toBe("https://api.earthsignal.example");

    // Missing VITE_API_BASE_URL when VITE_USE_MOCK defaults to false must fail fast
    expect(() =>
      parseEnv({
        VITE_MAP_TILE_URL: tileUrl,
      })
    ).toThrow(/VITE_API_BASE_URL/i);

    // Missing tile URL placeholders must fail fast
    expect(() =>
      parseEnv({
        VITE_USE_MOCK: "true",
        VITE_MAP_TILE_URL: "https://example.test/static.png",
      })
    ).toThrow(/VITE_MAP_TILE_URL/i);
  });

  it("bypasses SPA route navigations, assets, and map tiles in MSW while still erroring on unmocked /api/* requests", async () => {
    const { createUnhandledFrameHandler, isApiRequestUrl } = await import(
      "@/services/mocks/unhandledFrame"
    );

    expect(
      isApiRequestUrl(
        "http://localhost:3000/workspace/trend?variable=precipitation&region=central&start=1998&end=2025"
      )
    ).toBe(false);
    expect(isApiRequestUrl("http://localhost:3000/report")).toBe(false);
    expect(isApiRequestUrl("http://localhost:3000/favicon.ico")).toBe(false);
    expect(
      isApiRequestUrl("https://tile.openstreetmap.org/4/8/7.png")
    ).toBe(false);
    expect(isApiRequestUrl("http://localhost:3000/api/v1/unmocked")).toBe(true);
    expect(
      isApiRequestUrl(
        "https://api.earthsignal.example/v1/unmocked",
        "https://api.earthsignal.example/v1"
      )
    ).toBe(true);

    const handler = createUnhandledFrameHandler();
    const errorSpy = vi.fn();
    const warnSpy = vi.fn();

    // SPA document navigation must bypass without calling defaults.error()
    const spaResult = await handler({
      frame: {
        protocol: "http",
        data: {
          request: new Request(
            "http://localhost:3000/workspace/trend?variable=precipitation&region=central&start=1998&end=2025"
          ),
        },
      } as never,
      defaults: { error: errorSpy, warn: warnSpy },
    });
    expect(spaResult).toBeUndefined();
    expect(errorSpy).not.toHaveBeenCalled();

    // Unmocked API request must invoke defaults.error() and reject
    await expect(
      handler({
        frame: {
          protocol: "http",
          data: {
            request: new Request("http://localhost:3000/api/v1/does-not-exist"),
          },
        } as never,
        defaults: { error: errorSpy, warn: warnSpy },
      })
    ).rejects.toThrow(/Unhandled API request/i);
    expect(errorSpy).toHaveBeenCalledTimes(1);
  });
});
