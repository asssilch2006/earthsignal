import { z } from "zod";

export const MOCK_SCENARIOS = [
  "success",
  "loading",
  "no_data",
  "not_verified",
  "insufficient",
  "non_significant",
  "error",
] as const;

export type MockScenario = (typeof MOCK_SCENARIOS)[number];

const RawEnvSchema = z
  .object({
    VITE_API_BASE_URL: z.string().optional(),
    VITE_USE_MOCK: z.enum(["true", "false"]).default("false"),
    VITE_MOCK_SCENARIO: z.enum(MOCK_SCENARIOS).default("success"),
    VITE_MAP_TILE_URL: z
      .string({ error: "VITE_MAP_TILE_URL is required." })
      .trim()
      .refine(
        (val) => val.includes("{z}") && val.includes("{y}") && val.includes("{x}"),
        "VITE_MAP_TILE_URL must be a complete WMTS/XYZ tile URL containing {z}, {y}, and {x}."
      ),
    VITE_MAP_ATTRIBUTION: z.string().trim().min(1).default("NASA GIBS"),
  })
  .superRefine((data, ctx) => {
    const baseUrl = (data.VITE_API_BASE_URL ?? "").trim();
    if (data.VITE_USE_MOCK === "false") {
      if (!baseUrl) {
        ctx.addIssue({
          code: "custom",
          path: ["VITE_API_BASE_URL"],
          message:
            "VITE_API_BASE_URL is required when VITE_USE_MOCK is false (e.g. https://api.earthsignal.example).",
        });
        return;
      }
      try {
        const parsed = new URL(baseUrl);
        if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
          ctx.addIssue({
            code: "custom",
            path: ["VITE_API_BASE_URL"],
            message: "VITE_API_BASE_URL must use http:// or https://.",
          });
        }
      } catch {
        ctx.addIssue({
          code: "custom",
          path: ["VITE_API_BASE_URL"],
          message: `VITE_API_BASE_URL is not a valid URL: "${baseUrl}".`,
        });
      }
    }
  });

export interface AppEnv {
  apiBaseUrl: string;
  useMock: boolean;
  mockScenario: MockScenario;
  mapTileUrl: string;
  mapAttribution: string;
}

export function parseEnv(raw: Record<string, unknown>): AppEnv {
  const normalized: Record<string, unknown> = {
    VITE_API_BASE_URL:
      typeof raw.VITE_API_BASE_URL === "string" ? raw.VITE_API_BASE_URL : undefined,
    VITE_USE_MOCK:
      typeof raw.VITE_USE_MOCK === "string" && raw.VITE_USE_MOCK.trim() !== ""
        ? raw.VITE_USE_MOCK.trim()
        : undefined,
    VITE_MOCK_SCENARIO:
      typeof raw.VITE_MOCK_SCENARIO === "string" && raw.VITE_MOCK_SCENARIO.trim() !== ""
        ? raw.VITE_MOCK_SCENARIO.trim()
        : undefined,
    VITE_MAP_TILE_URL:
      typeof raw.VITE_MAP_TILE_URL === "string" ? raw.VITE_MAP_TILE_URL : undefined,
    VITE_MAP_ATTRIBUTION:
      typeof raw.VITE_MAP_ATTRIBUTION === "string" && raw.VITE_MAP_ATTRIBUTION.trim() !== ""
        ? raw.VITE_MAP_ATTRIBUTION.trim()
        : undefined,
  };

  const result = RawEnvSchema.safeParse(normalized);
  if (!result.success) {
    const summary = result.error.issues
      .map((issue) => `${issue.path.join(".") || "env"}: ${issue.message}`)
      .join(" | ");
    throw new Error(`EarthSignal environment configuration error: ${summary}`);
  }

  return {
    apiBaseUrl: (result.data.VITE_API_BASE_URL ?? "").trim().replace(/\/$/, ""),
    useMock: result.data.VITE_USE_MOCK === "true",
    mockScenario: result.data.VITE_MOCK_SCENARIO,
    mapTileUrl: result.data.VITE_MAP_TILE_URL,
    mapAttribution: result.data.VITE_MAP_ATTRIBUTION,
  };
}

export const env: AppEnv = parseEnv(import.meta.env);
