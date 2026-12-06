/*
 * ILLUSTRATIVE MOCK DATA. NOT NASA OR ESA OUTPUT. Values are synthetic and exist only to test the interface.
 */

import type { MockScenario } from "@/app/env";
import type { MechanismSlug, RegionId } from "@/lib/constants";
import type {
  ApiErrorBody,
  Dataset,
  EvidenceResult,
  Investigation,
  InvestigationReport,
  MechanismAssessment,
  Region,
  RegionalAnalysisResponse,
  ServerErrorCode,
  TrendAnalysisResponse,
} from "@/types/api";
import { MOCK_DATASETS, MOCK_DATASETS_NOT_VERIFIED } from "./datasets";
import { buildMockEarthcareProfile, buildMockEvidence } from "./evidence";
import { MOCK_FEATURED_INVESTIGATION } from "./investigations";
import { MOCK_MECHANISMS } from "./mechanisms";
import { buildMockRegionalComparison, MOCK_REGIONS } from "./regions";
import { buildMockReport } from "./report";
import { buildMockTrendResult } from "./trend";

export const LOADING_SCENARIO_DELAY_MS = 8_000;

export interface ScenarioHttpResult<T> {
  status: number;
  body: T | ApiErrorBody;
}

export interface ScenarioDefinition {
  name: MockScenario;
  delayMs: number;
  datasets: () => ScenarioHttpResult<Dataset[]>;
  regions: () => ScenarioHttpResult<Region[]>;
  featured: () => ScenarioHttpResult<Investigation>;
  trend: (params: {
    region_id: RegionId;
    start_year: number;
    end_year: number;
  }) => ScenarioHttpResult<TrendAnalysisResponse>;
  evidence: (params: {
    analysis_id: string;
    mechanism_id: MechanismSlug;
  }) => ScenarioHttpResult<EvidenceResult>;
  earthcare: (analysisId: string) => ScenarioHttpResult<EvidenceResult>;
  regional: (params: {
    analysis_id: string;
    region_ids: RegionId[];
  }) => ScenarioHttpResult<RegionalAnalysisResponse>;
  mechanisms: () => ScenarioHttpResult<MechanismAssessment[]>;
  report: (analysisId: string) => ScenarioHttpResult<InvestigationReport>;
}

function makeError(
  status: number,
  code: ServerErrorCode,
  message: string,
  retryable = false
): ScenarioHttpResult<never> {
  return {
    status,
    body: {
      error: {
        code,
        message,
        retryable,
      },
    },
  };
}

const successScenario: ScenarioDefinition = {
  name: "success",
  delayMs: 0,
  datasets: () => ({ status: 200, body: MOCK_DATASETS }),
  regions: () => ({ status: 200, body: MOCK_REGIONS }),
  featured: () => ({ status: 200, body: MOCK_FEATURED_INVESTIGATION }),
  trend: ({ region_id, start_year, end_year }) => {
    const analysisId = `ana-${region_id}-${start_year}-${end_year}`;
    return {
      status: 200,
      body: {
        analysis_id: analysisId,
        trend: buildMockTrendResult(region_id, start_year, end_year, { analysisId }),
      },
    };
  },
  evidence: ({ analysis_id, mechanism_id }) => ({
    status: 200,
    body: buildMockEvidence(analysis_id, mechanism_id),
  }),
  earthcare: (analysisId) => ({
    status: 200,
    body: buildMockEarthcareProfile(analysisId),
  }),
  regional: ({ analysis_id, region_ids }) => ({
    status: 200,
    body: buildMockRegionalComparison(analysis_id, region_ids),
  }),
  mechanisms: () => ({ status: 200, body: MOCK_MECHANISMS }),
  report: (analysisId) => ({ status: 200, body: buildMockReport(analysisId) }),
};

export const MOCK_SCENARIO_DEFINITIONS: Record<MockScenario, ScenarioDefinition> = {
  success: successScenario,

  loading: {
    ...successScenario,
    name: "loading",
    delayMs: LOADING_SCENARIO_DELAY_MS,
  },

  no_data: {
    name: "no_data",
    delayMs: 0,
    datasets: () => ({ status: 200, body: [] }),
    regions: () => ({ status: 200, body: MOCK_REGIONS }),
    featured: () => ({ status: 200, body: MOCK_FEATURED_INVESTIGATION }),
    trend: () =>
      makeError(
        404,
        "NO_DATA",
        "No observations available for the requested region and period."
      ),
    evidence: () =>
      makeError(404, "NO_DATA", "No atmospheric evidence series found for this period."),
    earthcare: () =>
      makeError(404, "NO_DATA", "No EarthCARE vertical curtain found for this region."),
    regional: () =>
      makeError(404, "NO_DATA", "No regional records found for selected subregions."),
    mechanisms: () => ({ status: 200, body: MOCK_MECHANISMS }),
    report: () => makeError(404, "NO_DATA", "No synthesized report available yet."),
  },

  not_verified: {
    name: "not_verified",
    delayMs: 0,
    datasets: () => ({ status: 200, body: MOCK_DATASETS_NOT_VERIFIED }),
    regions: () => ({ status: 200, body: MOCK_REGIONS }),
    featured: () => ({ status: 200, body: MOCK_FEATURED_INVESTIGATION }),
    trend: () =>
      makeError(
        409,
        "DATASET_NOT_VERIFIED",
        "Selected dataset is still a candidate record and has not been verified for trend computation."
      ),
    evidence: () =>
      makeError(409, "DATASET_NOT_VERIFIED", "Supporting atmospheric dataset has not been verified."),
    earthcare: () =>
      makeError(
        409,
        "DATASET_NOT_VERIFIED",
        "ESA/JAXA EarthCARE overpass curtain is pending verification."
      ),
    regional: () =>
      makeError(
        409,
        "DATASET_NOT_VERIFIED",
        "Regional comparison requires verified precipitation records."
      ),
    mechanisms: () => ({ status: 200, body: MOCK_MECHANISMS }),
    report: (analysisId) => ({
      status: 200,
      body: buildMockReport(analysisId, undefined, undefined, undefined, {
        unverifiedCore: true,
      }),
    }),
  },

  insufficient: {
    name: "insufficient",
    delayMs: 0,
    datasets: () => ({ status: 200, body: MOCK_DATASETS }),
    regions: () => ({ status: 200, body: MOCK_REGIONS }),
    featured: () => ({ status: 200, body: MOCK_FEATURED_INVESTIGATION }),
    trend: () =>
      makeError(
        422,
        "INSUFFICIENT_OBSERVATIONS",
        "Fewer than 10 seasonal observations exist in the selected interval for Modified Mann–Kendall evaluation."
      ),
    evidence: () =>
      makeError(
        422,
        "INSUFFICIENT_OBSERVATIONS",
        "Insufficient overlapping seasons to evaluate atmospheric co-variability."
      ),
    earthcare: () =>
      makeError(
        422,
        "INSUFFICIENT_OBSERVATIONS",
        "Too few valid vertical curtain profiles for this overpass."
      ),
    regional: () =>
      makeError(
        422,
        "INSUFFICIENT_OBSERVATIONS",
        "Insufficient observations across selected subregions."
      ),
    mechanisms: () => ({ status: 200, body: MOCK_MECHANISMS }),
    report: (analysisId) => ({
      status: 200,
      body: buildMockReport(analysisId, undefined, undefined, undefined, {
        omitRegional: true,
      }),
    }),
  },

  non_significant: {
    name: "non_significant",
    delayMs: 0,
    datasets: () => ({ status: 200, body: MOCK_DATASETS }),
    regions: () => ({ status: 200, body: MOCK_REGIONS }),
    featured: () => ({ status: 200, body: MOCK_FEATURED_INVESTIGATION }),
    trend: ({ region_id, start_year, end_year }) => {
      const analysisId = `ana-${region_id}-${start_year}-${end_year}`;
      return {
        status: 200,
        body: {
          analysis_id: analysisId,
          trend: buildMockTrendResult(region_id, start_year, end_year, {
            analysisId,
            nonSignificant: true,
          }),
        },
      };
    },
    evidence: ({ analysis_id, mechanism_id }) => ({
      status: 200,
      body: buildMockEvidence(analysis_id, mechanism_id, { nonSignificant: true }),
    }),
    earthcare: (analysisId) => ({
      status: 200,
      body: buildMockEarthcareProfile(analysisId),
    }),
    regional: ({ analysis_id, region_ids }) => ({
      status: 200,
      body: buildMockRegionalComparison(analysis_id, region_ids, { nonSignificant: true }),
    }),
    mechanisms: () => ({ status: 200, body: MOCK_MECHANISMS }),
    report: (analysisId) => ({
      status: 200,
      body: buildMockReport(analysisId, undefined, undefined, undefined, {
        nonSignificant: true,
      }),
    }),
  },

  error: {
    name: "error",
    delayMs: 0,
    datasets: () =>
      makeError(500, "INTERNAL", "Dataset registry unavailable in error scenario.", true),
    regions: () => ({ status: 200, body: MOCK_REGIONS }),
    featured: () =>
      makeError(500, "INTERNAL", "Featured investigation could not load.", true),
    trend: () =>
      makeError(
        500,
        "INTERNAL",
        "Trend analysis engine failed to respond in this scenario.",
        true
      ),
    evidence: () =>
      makeError(500, "INTERNAL", "Unable to evaluate mechanism evidence.", true),
    earthcare: () =>
      makeError(500, "INTERNAL", "EarthCARE profile service unavailable.", true),
    // Partial-results rule: western succeeds, central returns 422 INSUFFICIENT_OBSERVATIONS, eastern succeeds.
    regional: ({ analysis_id, region_ids }) => ({
      status: 200,
      body: buildMockRegionalComparison(analysis_id, region_ids, {
        partialFailure: true,
        failedRegionId: "central",
      }),
    }),
    mechanisms: () =>
      makeError(500, "INTERNAL", "Mechanism catalog failed to load.", true),
    report: () => makeError(500, "INTERNAL", "Report synthesis failed.", true),
  },
};

export function normalizeMockScenario(raw: string | null | undefined): MockScenario {
  if (!raw) return "success";
  if (raw === "dataset_not_verified") return "not_verified";
  if (raw === "insufficient_observations") return "insufficient";
  if (raw === "partial_regional") return "error";
  if (raw in MOCK_SCENARIO_DEFINITIONS) {
    return raw as MockScenario;
  }
  return "success";
}

export function resolveScenarioDefinition(raw: string | null | undefined): ScenarioDefinition {
  return MOCK_SCENARIO_DEFINITIONS[normalizeMockScenario(raw)];
}
