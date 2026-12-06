import type { ZodType } from "zod";
import { env } from "@/app/env";
import { ApiErrorBodySchema } from "@/types/api";
import { ApiError } from "./errors";

export const REQUEST_TIMEOUT_MS = 10_000;
export const GET_RETRY_DELAYS_MS = [300, 900] as const;

let runtimeScenarioOverride: string | null = null;

export function getActiveMockScenario(): string {
  if (runtimeScenarioOverride) {
    return runtimeScenarioOverride;
  }
  if (typeof window !== "undefined") {
    const urlScenario = new URLSearchParams(window.location.search).get("scenario");
    if (urlScenario) return urlScenario;
    const stored = window.localStorage.getItem("es-mock-scenario");
    if (stored) return stored;
  }
  return env.mockScenario;
}

export function setActiveMockScenario(scenario: string | null): void {
  runtimeScenarioOverride = scenario;
  if (typeof window !== "undefined") {
    if (scenario) {
      window.localStorage.setItem("es-mock-scenario", scenario);
    } else {
      window.localStorage.removeItem("es-mock-scenario");
    }
  }
}

async function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export interface ApiClientOptions {
  baseUrl?: string;
  useMock?: boolean;
  timeoutMs?: number;
  retryDelaysMs?: readonly number[];
}

export function buildApiUrl(baseUrl: string, path: string): string {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  let normalizedBase = baseUrl.trim().replace(/\/+$/, "");
  if (
    normalizedBase.endsWith("/api/v1") &&
    (normalizedPath === "/api/v1" || normalizedPath.startsWith("/api/v1/"))
  ) {
    normalizedBase = normalizedBase.slice(0, -"/api/v1".length);
  }
  return `${normalizedBase}${normalizedPath}`;
}

async function fetchOnce<T>(
  path: string,
  schema: ZodType<T>,
  init?: RequestInit,
  options?: ApiClientOptions
): Promise<T> {
  const timeoutMs = options?.timeoutMs ?? REQUEST_TIMEOUT_MS;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  const url = buildApiUrl(options?.baseUrl ?? env.apiBaseUrl, path);
  const isMock = options?.useMock ?? env.useMock;

  const headers = new Headers(init?.headers);
  headers.set("Accept", "application/json");
  if (init?.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (isMock && !headers.has("X-Mock-Scenario")) {
    headers.set("X-Mock-Scenario", getActiveMockScenario());
  }

  let response: Response;
  try {
    response = await fetch(url, {
      ...init,
      headers,
      signal: controller.signal,
    });
  } catch (err) {
    clearTimeout(timer);
    if (err instanceof DOMException && err.name === "AbortError") {
      throw new ApiError(
        {
          code: "TIMEOUT",
          message: `Request timed out after ${Math.round(timeoutMs / 1000)} seconds.`,
          retryable: true,
        },
        408
      );
    }
    throw new ApiError(
      {
        code: "NETWORK",
        message: "Network request failed while reaching EarthSignal API.",
        retryable: true,
      },
      0
    );
  }
  clearTimeout(timer);

  let json: unknown;
  let jsonParseFailed = false;
  try {
    json = await response.json();
  } catch {
    jsonParseFailed = true;
  }

  if (!response.ok) {
    if (!jsonParseFailed) {
      const parsedErr = ApiErrorBodySchema.safeParse(json);
      if (parsedErr.success) {
        throw new ApiError(parsedErr.data.error, response.status);
      }
    }
    throw new ApiError(
      {
        code: "INTERNAL",
        message: `Unexpected HTTP ${response.status} response from EarthSignal API.`,
        retryable: response.status >= 500,
      },
      response.status
    );
  }

  if (jsonParseFailed) {
    throw new ApiError(
      {
        code: "SCHEMA_MISMATCH",
        message: "Server response could not be parsed as JSON.",
        retryable: false,
      },
      response.status
    );
  }

  const parsed = schema.safeParse(json);
  if (!parsed.success) {
    throw new ApiError(
      {
        code: "SCHEMA_MISMATCH",
        message: `Response failed schema validation: ${parsed.error.issues[0]?.message ?? "invalid payload"}`,
        retryable: false,
      },
      response.status
    );
  }

  return parsed.data;
}

export async function apiRequest<T>(
  path: string,
  schema: ZodType<T>,
  init?: RequestInit,
  options?: ApiClientOptions
): Promise<T> {
  const method = (init?.method ?? "GET").toUpperCase();
  const retryDelays = options?.retryDelaysMs ?? GET_RETRY_DELAYS_MS;
  const maxRetries = method === "GET" ? retryDelays.length : 0;

  let attempt = 0;
  while (true) {
    try {
      return await fetchOnce(path, schema, init, options);
    } catch (err) {
      const canRetry =
        attempt < maxRetries &&
        err instanceof ApiError &&
        (err.retryable || err.code === "NETWORK");

      if (!canRetry) {
        throw err;
      }
      const delay = retryDelays[attempt] ?? 900;
      attempt += 1;
      await wait(delay);
    }
  }
}
