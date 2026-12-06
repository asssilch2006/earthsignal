import type { ApiErrorCode, ApiErrorDetail, TrendResult } from "@/types/api";

export type UiRequestState =
  | "loading"
  | "success"
  | "non_significant"
  | "no_data"
  | "dataset_not_verified"
  | "insufficient_observations"
  | "error";

export class ApiError extends Error {
  public readonly code: ApiErrorCode;
  public readonly status: number;
  public readonly statusCode: number;
  public readonly retryable: boolean;
  public readonly details?: Record<string, unknown>;
  public readonly detail: ApiErrorDetail;

  constructor(detail: ApiErrorDetail, status = 500) {
    super(detail.message);
    this.name = "ApiError";
    this.code = detail.code;
    this.status = status;
    this.statusCode = status;
    this.retryable = detail.retryable;
    this.details = detail.details;
    this.detail = detail;
  }
}

/**
 * Canonical Error-to-UI mapping (documented in INTEGRATION.md):
 * - 200 success → "success"
 * - TrendResult.direction === "no_significant_trend" → "non_significant" (valid result, not an error)
 * - 404 NO_DATA → "no_data"
 * - 409 DATASET_NOT_VERIFIED → "dataset_not_verified"
 * - 422 INSUFFICIENT_OBSERVATIONS → "insufficient_observations"
 * - 400, 500, 503, TIMEOUT, NETWORK, SCHEMA_MISMATCH → "error"
 * - In-flight request → "loading"
 */
export function mapErrorToUiState(error: unknown): UiRequestState {
  if (error instanceof ApiError) {
    if (error.status === 404 && error.code === "NO_DATA") {
      return "no_data";
    }
    if (error.status === 409 && error.code === "DATASET_NOT_VERIFIED") {
      return "dataset_not_verified";
    }
    if (error.status === 422 && error.code === "INSUFFICIENT_OBSERVATIONS") {
      return "insufficient_observations";
    }
  }
  return "error";
}

export function mapTrendToUiState(
  trend: Pick<TrendResult, "direction"> | null | undefined
): "success" | "non_significant" {
  if (trend?.direction === "no_significant_trend") {
    return "non_significant";
  }
  return "success";
}
