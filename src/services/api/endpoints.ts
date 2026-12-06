import type { MechanismSlug, RegionId } from "@/lib/constants";
import {
  DatasetsResponseSchema,
  EvidenceAnalysisRequestSchema,
  EvidenceResultSchema,
  InvestigationReportSchema,
  InvestigationSchema,
  MechanismsResponseSchema,
  RegionalAnalysisRequestSchema,
  RegionalAnalysisResponseSchema,
  TrendAnalysisRequestSchema,
  TrendAnalysisResponseSchema,
  type Dataset,
  type EvidenceResult,
  type Investigation,
  type InvestigationReport,
  type MechanismAssessment,
  type RegionalAnalysisResponse,
  type TrendAnalysisRequest,
  type TrendAnalysisResponse,
} from "@/types/api";
import { apiRequest } from "./client";

/** GET /api/v1/datasets → Dataset[] */
export function fetchDatasets(): Promise<Dataset[]> {
  return apiRequest("/api/v1/datasets", DatasetsResponseSchema);
}

/** GET /api/v1/investigations/featured → Investigation */
export function fetchFeaturedInvestigation(): Promise<Investigation> {
  return apiRequest("/api/v1/investigations/featured", InvestigationSchema);
}

/** POST /api/v1/analyses/trend → { analysis_id, trend: TrendResult } */
export function computeTrendAnalysis(
  payload: TrendAnalysisRequest
): Promise<TrendAnalysisResponse> {
  const validated = TrendAnalysisRequestSchema.parse(payload);
  return apiRequest("/api/v1/analyses/trend", TrendAnalysisResponseSchema, {
    method: "POST",
    body: JSON.stringify(validated),
  });
}

/** POST /api/v1/analyses/evidence → EvidenceResult */
export function computeEvidenceAnalysis(
  analysisId: string,
  mechanismId: MechanismSlug
): Promise<EvidenceResult> {
  const validated = EvidenceAnalysisRequestSchema.parse({
    analysis_id: analysisId,
    mechanism_id: mechanismId,
  });
  return apiRequest("/api/v1/analyses/evidence", EvidenceResultSchema, {
    method: "POST",
    body: JSON.stringify(validated),
  });
}

/** GET /api/v1/analyses/{analysis_id}/earthcare → EvidenceResult */
export function fetchEarthcareProfile(analysisId: string): Promise<EvidenceResult> {
  return apiRequest(
    `/api/v1/analyses/${encodeURIComponent(analysisId)}/earthcare`,
    EvidenceResultSchema
  );
}

/** POST /api/v1/analyses/regional → RegionalAnalysisResponse */
export function computeRegionalComparison(
  analysisId: string,
  regionIds: RegionId[]
): Promise<RegionalAnalysisResponse> {
  const validated = RegionalAnalysisRequestSchema.parse({
    analysis_id: analysisId,
    region_ids: regionIds,
  });
  return apiRequest("/api/v1/analyses/regional", RegionalAnalysisResponseSchema, {
    method: "POST",
    body: JSON.stringify(validated),
  });
}

/** GET /api/v1/investigations/{id}/mechanisms → MechanismAssessment[] */
export function fetchMechanisms(investigationId: string): Promise<MechanismAssessment[]> {
  return apiRequest(
    `/api/v1/investigations/${encodeURIComponent(investigationId)}/mechanisms`,
    MechanismsResponseSchema
  );
}

/** GET /api/v1/analyses/{analysis_id}/report → InvestigationReport */
export function fetchEvidenceReport(analysisId: string): Promise<InvestigationReport> {
  return apiRequest(
    `/api/v1/analyses/${encodeURIComponent(analysisId)}/report`,
    InvestigationReportSchema
  );
}
