import { delay, http, HttpResponse, passthrough, type JsonBodyType } from "msw";
import {
  EvidenceAnalysisRequestSchema,
  RegionalAnalysisRequestSchema,
  TrendAnalysisRequestSchema,
  type ServerErrorCode,
} from "@/types/api";
import { MOCK_PREPARED_MONTHLY, MOCK_PREPARED_SEASONAL } from "./fixtures/prepared";
import { resolveScenarioDefinition, type ScenarioHttpResult } from "./fixtures/scenarios";

function validationError(code: ServerErrorCode, message: string) {
  return HttpResponse.json(
    {
      error: {
        code,
        message,
        retryable: false,
      },
    },
    { status: 400 }
  );
}

function respond<T>(result: ScenarioHttpResult<T>) {
  return HttpResponse.json(result.body as JsonBodyType, { status: result.status });
}

async function resolveWithDelay(request: Request) {
  const scenario = resolveScenarioDefinition(request.headers.get("X-Mock-Scenario"));
  if (scenario.delayMs > 0) {
    await delay(scenario.delayMs);
  }
  return scenario;
}

export const handlers = [
  http.get("*/api/v1/datasets", async ({ request }) => {
    const scenario = await resolveWithDelay(request);
    return respond(scenario.datasets());
  }),

  http.get("*/api/v1/regions", async ({ request }) => {
    const scenario = await resolveWithDelay(request);
    return respond(scenario.regions());
  }),

  http.get("*/api/v1/prepared/:id", async ({ params, request }) => {
    await resolveWithDelay(request);
    const id = String(params.id ?? "");
    const payload = id.includes("seasonal") ? MOCK_PREPARED_SEASONAL : MOCK_PREPARED_MONTHLY;
    return HttpResponse.json(payload, { status: 200 });
  }),

  http.get("*/api/v1/investigations/featured", async ({ request }) => {
    const scenario = await resolveWithDelay(request);
    return respond(scenario.featured());
  }),

  http.post("*/api/v1/analyses/trend", async ({ request }) => {
    const scenario = await resolveWithDelay(request);
    if (scenario.name !== "success" && scenario.name !== "loading" && scenario.name !== "non_significant") {
      return respond(
        scenario.trend({
          region_id: "sahel",
          start_year: 1998,
          end_year: 2025,
        })
      );
    }

    const body = await request.json();
    const parsed = TrendAnalysisRequestSchema.safeParse(body);
    if (!parsed.success) {
      return validationError("VALIDATION_ERROR", "Invalid trend analysis parameters.");
    }

    return respond(scenario.trend(parsed.data));
  }),

  http.post("*/api/v1/analyses/evidence", async ({ request }) => {
    const scenario = await resolveWithDelay(request);
    if (scenario.name !== "success" && scenario.name !== "loading" && scenario.name !== "non_significant") {
      return respond(
        scenario.evidence({
          analysis_id: "ana-sahel-1998-2025",
          mechanism_id: "moisture",
        })
      );
    }

    const body = await request.json();
    const parsed = EvidenceAnalysisRequestSchema.safeParse(body);
    if (!parsed.success) {
      return validationError("VALIDATION_ERROR", "Invalid evidence analysis request.");
    }

    return respond(scenario.evidence(parsed.data));
  }),

  http.get("*/api/v1/analyses/:analysisId/earthcare", async ({ params, request }) => {
    const scenario = await resolveWithDelay(request);
    const analysisId = String(params.analysisId ?? "ana-sahel-1998-2025");
    return respond(scenario.earthcare(analysisId));
  }),

  http.post("*/api/v1/analyses/regional", async ({ request }) => {
    const scenario = await resolveWithDelay(request);
    if (
      scenario.name === "no_data" ||
      scenario.name === "not_verified" ||
      scenario.name === "insufficient"
    ) {
      return respond(
        scenario.regional({
          analysis_id: "ana-sahel-1998-2025",
          region_ids: ["western", "central", "eastern"],
        })
      );
    }

    const body = await request.json();
    const parsed = RegionalAnalysisRequestSchema.safeParse(body);
    if (!parsed.success) {
      return validationError("VALIDATION_ERROR", "Select at least one subregion to compare.");
    }

    return respond(scenario.regional(parsed.data));
  }),

  http.get("*/api/v1/investigations/:id/mechanisms", async ({ request }) => {
    const scenario = await resolveWithDelay(request);
    return respond(scenario.mechanisms());
  }),

  http.get("*/api/v1/analyses/:analysisId/report", async ({ params, request }) => {
    const scenario = await resolveWithDelay(request);
    const analysisId = String(params.analysisId ?? "ana-sahel-1998-2025");
    return respond(scenario.report(analysisId));
  }),

  // Allow non-API browser/dev assets and NASA GIBS map tiles through while keeping
  // onUnhandledRequest: "error" strict for every unmocked /api/v1/* request.
  http.get("https://gibs.earthdata.nasa.gov/*", () => passthrough()),
  http.get("*/src/*", () => passthrough()),
  http.get("*/node_modules/*", () => passthrough()),
  http.get("*/@*", () => passthrough()),
  http.get("*/assets/*", () => passthrough()),
];
