import { z } from "zod";

export const DatasetStatusSchema = z.enum(["candidate", "verified", "acquired", "used"]);
export type DatasetStatus = z.infer<typeof DatasetStatusSchema>;

export const TimeResolutionSchema = z.enum(["daily", "monthly", "seasonal"]);
export type TimeResolution = z.infer<typeof TimeResolutionSchema>;

export const RegionIdSchema = z.enum(["sahel", "western", "central", "eastern"]);
export type RegionIdSchemaType = z.infer<typeof RegionIdSchema>;

export const RegionSchema = z.object({
  id: RegionIdSchema,
  label: z.string(),
  bounds: z.object({
    lat_min: z.number(),
    lat_max: z.number(),
    lon_min: z.number(),
    lon_max: z.number(),
  }),
  provisional: z.literal(true),
  geometry_note: z.string().optional(),
});
export type Region = z.infer<typeof RegionSchema>;

export const VariableIdSchema = z.enum([
  "precipitation",
  "temperature",
  "humidity",
  "wind",
  "aod",
  "ndvi",
]);

export const MechanismKeySchema = z.enum([
  "west_african_monsoon_itcz",
  "atmospheric_moisture",
  "organized_convection",
  "dust_aerosol",
  "soil_moisture_energy",
]);
export type MechanismKey = z.infer<typeof MechanismKeySchema>;

export const MechanismSlugSchema = z.enum(["moisture", "convection", "dust"]);

export const DatasetSchema = z.object({
  id: z.string(),
  name: z.string(),
  version: z.string(),
  agency: z.string(),
  status: DatasetStatusSchema,
  variables: z.array(z.string()),
  temporal_coverage: z.object({
    start: z.number(),
    end: z.number(),
  }),
  spatial_coverage: z.string(),
  time_resolutions: z.array(TimeResolutionSchema),
  role: z.enum(["core", "supporting", "extension"]),
  notes: z.string(),
});
export type Dataset = z.infer<typeof DatasetSchema>;

export const DatasetsResponseSchema = z.array(DatasetSchema);

export const ProvenanceSchema = z.object({
  dataset_id: z.string(),
  dataset_name: z.string(),
  version: z.string(),
  agency: z.string(),
  variable: z.string(),
  unit: z.string(),
  region_id: RegionIdSchema,
  period: z.object({
    start_year: z.number(),
    end_year: z.number(),
  }),
  time_resolution: z.string(),
  method: z.string(),
  quality_control: z.string(),
  limitations: z.array(z.string()),
  status: DatasetStatusSchema,
  is_illustrative: z.boolean(),
});
export type Provenance = z.infer<typeof ProvenanceSchema>;

export const InvestigationSchema = z.object({
  id: z.string(),
  name: z.string(),
  region_id: RegionIdSchema,
  variable: z.literal("precipitation"),
  period: z.object({
    start_year: z.literal(1998),
    end_year: z.literal(2025),
  }),
  season: z.object({
    start_month: z.literal(6),
    end_month: z.literal(9),
  }),
  is_featured: z.boolean(),
  preview_summary: z.string().optional(),
  preview_slope: z.number().optional(),
  preview_p_value: z.number().optional(),
  preview_series: z
    .array(
      z.object({
        year: z.number(),
        value: z.number(),
      })
    )
    .optional(),
  is_illustrative: z.boolean().optional(),
});
export type Investigation = z.infer<typeof InvestigationSchema>;

export const PreparedObservationSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Expected YYYY-MM-DD date"),
  value: z.number().nullable(),
  anomaly: z.number().nullable(),
  missing: z.boolean(),
});
export type PreparedObservation = z.infer<typeof PreparedObservationSchema>;

export const PreparedDataSchema = z.object({
  id: z.string(),
  dataset_id: z.string(),
  region_id: RegionIdSchema,
  time_resolution: TimeResolutionSchema,
  observations: z.array(PreparedObservationSchema),
  missing_count: z.number().int().nonnegative(),
  qc_status: z.string(),
  actual_period: z.object({
    start: z.string(),
    end: z.string(),
  }),
  provenance: ProvenanceSchema,
});
export type PreparedData = z.infer<typeof PreparedDataSchema>;

export const ExtremeIndexSchema = z.object({
  index: z.enum(["rx1day", "r95p", "sdii", "cdd"]),
  label: z.string().optional(),
  unit: z.string(),
  sens_slope: z.number(),
  p_value: z.number(),
  series: z.array(
    z.object({
      year: z.number(),
      value: z.number().nullable(),
      date: z.string().optional(),
    })
  ),
  threshold_note: z.string(),
});
export type ExtremeIndex = z.infer<typeof ExtremeIndexSchema>;

export const TrendDirectionSchema = z.enum([
  "increasing",
  "decreasing",
  "no_significant_trend",
]);
export type TrendDirection = z.infer<typeof TrendDirectionSchema>;

export const TrendResultSchema = z.object({
  id: z.string(),
  analysis_id: z.string(),
  prepared_data_id: z.string(),
  region_id: RegionIdSchema,
  variable: VariableIdSchema,
  unit: z.string(),
  direction: TrendDirectionSchema,
  sens_slope: z.number().nullable(),
  slope_unit: z.string(),
  total_change: z.number().nullable().optional(),
  completeness_pct: z.number().nullable().optional(),
  mk_statistic: z.number().nullable(),
  p_value: z.number().nullable(),
  significant: z.boolean().nullable(),
  ci: z
    .object({
      lower: z.number(),
      upper: z.number(),
    })
    .nullable(),
  sample_count: z.number().int(),
  method: z.string(),
  autocorrelation_treatment: z.string(),
  series: z.array(
    z.object({
      date: z.string(),
      value: z.number().nullable(),
      year: z.number().optional(),
      anomaly: z.number().nullable().optional(),
    })
  ),
  trend_line: z.array(
    z.object({
      date: z.string(),
      value: z.number(),
      year: z.number().optional(),
    })
  ),
  band: z.array(
    z.object({
      date: z.string(),
      lower: z.number(),
      upper: z.number(),
      year: z.number().optional(),
    })
  ),
  breakpoint_2014: z
    .object({
      p_value: z.number(),
      significant: z.boolean(),
    })
    .nullable(),
  extremes: z.array(ExtremeIndexSchema).nullable(),
  extremes_unavailable_reason: z.string().nullable().optional(),
  provenance: ProvenanceSchema,
});
export type TrendResult = z.infer<typeof TrendResultSchema>;

export const TrendAnalysisRequestSchema = z.object({
  investigation_id: z.string(),
  variable: VariableIdSchema,
  region_id: RegionIdSchema,
  start_year: z.number().int().min(1998).max(2025),
  end_year: z.number().int().min(1998).max(2025),
});
export type TrendAnalysisRequest = z.infer<typeof TrendAnalysisRequestSchema>;

export const TrendAnalysisResponseSchema = z.object({
  analysis_id: z.string(),
  trend: TrendResultSchema,
});
export type TrendAnalysisResponse = z.infer<typeof TrendAnalysisResponseSchema>;

export const EvidenceComparisonSchema = z.object({
  rainfall_metric: z.string(),
  relationship: z.number().nullable(),
  statistic_p: z.number().nullable(),
  lag_years: z.number().optional(),
  overlap: z
    .object({
      start: z.union([z.number(), z.string()]),
      end: z.union([z.number(), z.string()]),
    })
    .nullable(),
});
export type EvidenceComparison = z.infer<typeof EvidenceComparisonSchema>;

export const EvidenceStatusRawSchema = z.enum(["supporting", "contrasting", "unclear"]);
export type EvidenceStatusRaw = z.infer<typeof EvidenceStatusRawSchema>;

export const EvidenceGridCellSchema = z.object({
  lat: z.number(),
  lon: z.number(),
  value: z.number(),
});
export type EvidenceGridCell = z.infer<typeof EvidenceGridCellSchema>;

export const ObservationTrendSchema = z.object({
  label: z.string(),
  value: z.number().nullable(),
  unit: z.string(),
  per_label: z.string().optional(),
  dataset_short: z.string(),
  p_value: z.number().nullable(),
  significant: z.boolean().nullable(),
});
export type ObservationTrend = z.infer<typeof ObservationTrendSchema>;

export const EvidenceResultSchema = z.object({
  id: z.string(),
  analysis_id: z.string(),
  mechanism_id: MechanismSlugSchema.nullable(),
  kind: z.enum(["time_series", "vertical_profile", "gridded"]),
  variable: z.string(),
  unit: z.string(),
  dataset_id: z.string(),
  comparison: EvidenceComparisonSchema,
  observation_trend: ObservationTrendSchema.nullable().optional(),
  evidence_status: EvidenceStatusRawSchema,
  summary: z.string().optional(),
  series: z
    .array(
      z.object({
        date: z.string(),
        value: z.number().nullable(),
        year: z.number().optional(),
        secondary_value: z.number().optional(),
      })
    )
    .nullable(),
  profile: z
    .array(
      z.object({
        altitude_km: z.number(),
        value: z.number(),
        time_utc: z.string().optional(),
      })
    )
    .nullable(),
  grid: z.array(EvidenceGridCellSchema).nullable().optional(),
  overpass: z
    .object({
      date: z.string(),
      lat: z.number(),
      lon: z.number(),
      location: z.string().optional(),
      echo_top_km: z.number().nullable().optional(),
      echo_top_unit: z.string().optional(),
      doppler_velocity_ms: z.number().nullable().optional(),
      doppler_velocity_unit: z.string().optional(),
      dust_layer_km: z.number().nullable().optional(),
      dust_layer_unit: z.string().optional(),
    })
    .nullable(),
  limitations: z.array(z.string()),
  provenance: ProvenanceSchema,
});
export type EvidenceResult = z.infer<typeof EvidenceResultSchema>;

export const EvidenceAnalysisRequestSchema = z.object({
  analysis_id: z.string(),
  mechanism_id: MechanismSlugSchema,
});
export type EvidenceAnalysisRequest = z.infer<typeof EvidenceAnalysisRequestSchema>;

export const ServerErrorCodeSchema = z.enum([
  "VALIDATION_ERROR",
  "NOT_FOUND",
  "NO_DATA",
  "DATASET_NOT_VERIFIED",
  "INSUFFICIENT_OBSERVATIONS",
  "UPSTREAM_UNAVAILABLE",
  "INTERNAL",
]);
export type ServerErrorCode = z.infer<typeof ServerErrorCodeSchema>;

export const ClientErrorCodeSchema = z.enum(["TIMEOUT", "NETWORK", "SCHEMA_MISMATCH"]);
export type ClientErrorCode = z.infer<typeof ClientErrorCodeSchema>;

export const ApiErrorCodeSchema = z.union([ServerErrorCodeSchema, ClientErrorCodeSchema]);
export type ApiErrorCode = z.infer<typeof ApiErrorCodeSchema>;

export const ServerErrorDetailSchema = z.object({
  code: ServerErrorCodeSchema,
  message: z.string(),
  retryable: z.boolean(),
  details: z.record(z.string(), z.unknown()).optional(),
});
export type ServerErrorDetail = z.infer<typeof ServerErrorDetailSchema>;

export const ApiErrorDetailSchema = z.object({
  code: ApiErrorCodeSchema,
  message: z.string(),
  retryable: z.boolean(),
  details: z.record(z.string(), z.unknown()).optional(),
});
export type ApiErrorDetail = z.infer<typeof ApiErrorDetailSchema>;

export const ApiErrorBodySchema = z.object({
  error: ServerErrorDetailSchema,
});
export type ApiErrorBody = z.infer<typeof ApiErrorBodySchema>;

export const RegionalItemSchema = z.union([
  TrendResultSchema,
  z.object({
    region_id: RegionIdSchema,
    error: ServerErrorDetailSchema,
  }),
]);
export type RegionalItem = z.infer<typeof RegionalItemSchema>;

export const RegionalAnalysisRequestSchema = z.object({
  analysis_id: z.string(),
  region_ids: z.array(RegionIdSchema).min(1),
});
export type RegionalAnalysisRequest = z.infer<typeof RegionalAnalysisRequestSchema>;

export const RegionalAnalysisResponseSchema = z.object({
  results: z.array(RegionalItemSchema),
});
export type RegionalAnalysisResponse = z.infer<typeof RegionalAnalysisResponseSchema>;

export const MechanismAssessmentSchema = z.object({
  id: z.string(),
  mechanism_key: MechanismKeySchema,
  slug: MechanismSlugSchema.nullable().optional(),
  name: z.string(),
  description: z.string(),
  proposed_mechanism: z.string().optional(),
  supporting_observation_template: z.string().optional(),
  contradictory_evidence: z.string().optional(),
  expected_observations: z.array(z.string()),
  supporting_evidence_ids: z.array(z.string()),
  contradictory_evidence_ids: z.array(z.string()),
  alternative_explanations: z.array(z.string()),
  interpretation: z.string(),
  interpretation_source: z.enum(["template", "researcher", "ai_suggested"]),
  confidence: z.enum(["strong_support", "moderate_support", "limited_support", "inconclusive"]),
  limitations: z.array(z.string()),
  references: z.array(
    z.object({
      label: z.string(),
      url: z.string().nullable(),
    })
  ),
  in_mvp: z.boolean(),
});
export type MechanismAssessment = z.infer<typeof MechanismAssessmentSchema>;

export const MechanismsResponseSchema = z.array(MechanismAssessmentSchema);

export const InvestigationReportSchema = z.object({
  id: z.string(),
  investigation_id: z.string(),
  generated_at: z.string(),
  analysis_id: z.string(),
  applied_settings: z.object({
    variable: VariableIdSchema,
    region_id: RegionIdSchema,
    start_year: z.number().int(),
    end_year: z.number().int(),
  }),
  summary: z.string(),
  datasets: z.array(DatasetSchema),
  trend: TrendResultSchema.nullable(),
  regional: z.array(RegionalItemSchema),
  evidence: z.array(EvidenceResultSchema),
  mechanisms: z.array(MechanismAssessmentSchema),
  limitations: z.array(z.string()),
  references: z.array(z.string()),
  is_illustrative: z.boolean().optional(),
});
export type InvestigationReport = z.infer<typeof InvestigationReportSchema>;

export type DerivedEvidenceStatus = "Supporting" | "Inconclusive" | "Not yet evaluated";

/**
 * Supporting-evidence status is derived strictly from computed comparison outputs
 * and provenance verification status; uncomputed comparisons always yield "Not yet evaluated".
 */
export function deriveEvidenceStatus(
  evidence: Pick<EvidenceResult, "comparison" | "provenance"> | null | undefined,
  hasComputedTrend: boolean
): DerivedEvidenceStatus {
  if (!evidence || !hasComputedTrend) {
    return "Not yet evaluated";
  }
  const { relationship, statistic_p } = evidence.comparison;
  if (relationship === null || statistic_p === null) {
    return "Not yet evaluated";
  }
  if (evidence.provenance.status !== "verified" && evidence.provenance.status !== "used") {
    return statistic_p < 0.05 && Math.abs(relationship) >= 0.4
      ? "Inconclusive"
      : "Not yet evaluated";
  }
  if (statistic_p < 0.05 && Math.abs(relationship) >= 0.45) {
    return "Supporting";
  }
  return "Inconclusive";
}
