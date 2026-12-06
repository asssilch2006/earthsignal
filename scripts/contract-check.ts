import type { ZodType } from "zod";
import {
  ApiErrorBodySchema,
  DatasetsResponseSchema,
  EvidenceResultSchema,
  InvestigationReportSchema,
  InvestigationSchema,
  MechanismsResponseSchema,
  RegionalAnalysisResponseSchema,
  TrendAnalysisResponseSchema,
} from "../src/types/api";

const REQUEST_TIMEOUT_MS = 10_000;
const ALLOWED_SCIENTIFIC_STATUSES = new Set([404, 409, 422]);

const baseUrl = (process.env.API_BASE_URL ?? process.env.VITE_API_BASE_URL ?? "").replace(
  /\/$/,
  ""
);

if (!baseUrl) {
  console.error(
    "Usage: API_BASE_URL=https://api.example.org npx tsx scripts/contract-check.ts"
  );
  process.exit(1);
}

interface CheckResult<T> {
  ok: boolean;
  data?: T;
}

async function checkEndpoint<T>(
  label: string,
  path: string,
  schema: ZodType<T>,
  options?: {
    init?: RequestInit;
    allowScientificErrorStatus?: boolean;
  }
): Promise<CheckResult<T>> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const res = await fetch(`${baseUrl}${path}`, {
      ...options?.init,
      signal: controller.signal,
      headers: {
        Accept: "application/json",
        ...(options?.init?.body ? { "Content-Type": "application/json" } : {}),
        ...(options?.init?.headers ?? {}),
      },
    });
    clearTimeout(timer);

    let json: unknown;
    try {
      json = await res.json();
    } catch {
      console.error(`[FAIL] ${label} — HTTP ${res.status} (non-JSON body)`);
      return { ok: false };
    }

    if (!res.ok) {
      const parsedErr = ApiErrorBodySchema.safeParse(json);
      if (
        options?.allowScientificErrorStatus &&
        ALLOWED_SCIENTIFIC_STATUSES.has(res.status) &&
        parsedErr.success
      ) {
        console.log(
          `[PASS] ${label} — valid scientific error envelope (HTTP ${res.status}, ${parsedErr.data.error.code})`
        );
        return { ok: true };
      }

      if (!parsedErr.success) {
        console.error(
          `[FAIL] ${label} — HTTP ${res.status} with invalid ApiErrorBody envelope: ${parsedErr.error.issues[0]?.message ?? "unknown"}`
        );
      } else {
        console.error(
          `[FAIL] ${label} — HTTP ${res.status} (${parsedErr.data.error.code}: ${parsedErr.data.error.message})`
        );
      }
      return { ok: false };
    }

    const parsed = schema.safeParse(json);
    if (!parsed.success) {
      const issueSummary = parsed.error.issues
        .slice(0, 3)
        .map((i) => `${i.path.join(".") || "root"}: ${i.message}`)
        .join("; ");
      console.error(`[FAIL] ${label} — Zod schema mismatch: ${issueSummary}`);
      return { ok: false };
    }

    console.log(`[PASS] ${label}`);
    return { ok: true, data: parsed.data };
  } catch (err) {
    clearTimeout(timer);
    const reason =
      err instanceof Error && err.name === "AbortError"
        ? `timed out after ${REQUEST_TIMEOUT_MS / 1000}s`
        : err instanceof Error
          ? err.message
          : String(err);
    console.error(`[FAIL] ${label} — request error: ${reason}`);
    return { ok: false };
  }
}

async function run() {
  console.log(`Running EarthSignal API contract checks against ${baseUrl} (period 1998–2025)...\n`);

  const outcomes: boolean[] = [];

  const datasetsRes = await checkEndpoint(
    "GET /api/v1/datasets",
    "/api/v1/datasets",
    DatasetsResponseSchema
  );
  outcomes.push(datasetsRes.ok);

  const featuredRes = await checkEndpoint(
    "GET /api/v1/investigations/featured",
    "/api/v1/investigations/featured",
    InvestigationSchema
  );
  outcomes.push(featuredRes.ok);

  const investigationId = featuredRes.data?.id ?? "inv-sahel-jjas-1998-2025";

  const trendRes = await checkEndpoint(
    "POST /api/v1/analyses/trend",
    "/api/v1/analyses/trend",
    TrendAnalysisResponseSchema,
    {
      init: {
        method: "POST",
        body: JSON.stringify({
          investigation_id: investigationId,
          variable: "precipitation",
          region_id: "sahel",
          start_year: 1998,
          end_year: 2025,
        }),
      },
    }
  );
  outcomes.push(trendRes.ok);

  const analysisId = trendRes.data?.analysis_id ?? "ana-sahel-1998-2025";

  const downstream = await Promise.all([
    checkEndpoint(
      "POST /api/v1/analyses/evidence (moisture)",
      "/api/v1/analyses/evidence",
      EvidenceResultSchema,
      {
        init: {
          method: "POST",
          body: JSON.stringify({ analysis_id: analysisId, mechanism_id: "moisture" }),
        },
        allowScientificErrorStatus: true,
      }
    ),
    checkEndpoint(
      "POST /api/v1/analyses/evidence (convection)",
      "/api/v1/analyses/evidence",
      EvidenceResultSchema,
      {
        init: {
          method: "POST",
          body: JSON.stringify({ analysis_id: analysisId, mechanism_id: "convection" }),
        },
        allowScientificErrorStatus: true,
      }
    ),
    checkEndpoint(
      "POST /api/v1/analyses/evidence (dust)",
      "/api/v1/analyses/evidence",
      EvidenceResultSchema,
      {
        init: {
          method: "POST",
          body: JSON.stringify({ analysis_id: analysisId, mechanism_id: "dust" }),
        },
        allowScientificErrorStatus: true,
      }
    ),
    checkEndpoint(
      `GET /api/v1/analyses/${analysisId}/earthcare`,
      `/api/v1/analyses/${encodeURIComponent(analysisId)}/earthcare`,
      EvidenceResultSchema,
      { allowScientificErrorStatus: true }
    ),
    checkEndpoint(
      "POST /api/v1/analyses/regional",
      "/api/v1/analyses/regional",
      RegionalAnalysisResponseSchema,
      {
        init: {
          method: "POST",
          body: JSON.stringify({
            analysis_id: analysisId,
            region_ids: ["western", "central", "eastern"],
          }),
        },
      }
    ),
    checkEndpoint(
      `GET /api/v1/investigations/${investigationId}/mechanisms`,
      `/api/v1/investigations/${encodeURIComponent(investigationId)}/mechanisms`,
      MechanismsResponseSchema
    ),
    checkEndpoint(
      `GET /api/v1/analyses/${analysisId}/report`,
      `/api/v1/analyses/${encodeURIComponent(analysisId)}/report`,
      InvestigationReportSchema
    ),
  ]);

  for (const res of downstream) {
    outcomes.push(res.ok);
  }

  const passed = outcomes.filter(Boolean).length;
  console.log(`\nContract check summary: ${passed}/${outcomes.length} passed.`);

  if (outcomes.some((ok) => !ok)) {
    process.exit(1);
  }
}

void run();
