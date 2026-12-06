import { useQueryClient } from "@tanstack/react-query";
import { Diamond } from "lucide-react";
import { useState } from "react";
import { env, MOCK_SCENARIOS, type MockScenario } from "@/app/env";
import { getActiveMockScenario, setActiveMockScenario } from "@/services/api/client";

function useOptionalQueryClient() {
  try {
    return useQueryClient();
  } catch {
    return null;
  }
}

export interface MockBadgeProps {
  /** Optional class override. */
  className?: string;
  /** Override visibility only for isolated component tests or dev catalog previews. */
  forceVisible?: boolean;
  /** Override dev scenario selector visibility for isolated tests. */
  showScenarioSelector?: boolean;
}

/**
 * Displays a diamond icon and "Mock data" pill exclusively when `VITE_USE_MOCK === "true"`.
 * In development builds (`import.meta.env.DEV`), also exposes the MSW scenario selector.
 */
export function MockBadge({
  className = "",
  forceVisible,
  showScenarioSelector,
}: MockBadgeProps) {
  const queryClient = useOptionalQueryClient();
  const [scenario, setScenario] = useState<string>(() => getActiveMockScenario());

  const visible = forceVisible ?? env.useMock;
  if (!visible) return null;

  const isDev = showScenarioSelector ?? import.meta.env.DEV;

  function handleScenarioChange(next: string) {
    setScenario(next);
    setActiveMockScenario(next);
    if (queryClient) {
      void queryClient.resetQueries();
    }
  }

  return (
    <div
      data-testid="mock-data-badge"
      className={`inline-flex max-w-full items-center gap-1.5 rounded-full border border-[#FFD166] bg-[#0B2228] px-2.5 py-0.5 text-xs font-semibold text-[#FFD166] sm:gap-2 sm:px-3 ${className}`}
      title="Synthetic illustrative records active (VITE_USE_MOCK=true)"
    >
      <Diamond className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" strokeWidth={1.75} aria-hidden="true" />
      <span className="whitespace-nowrap">Mock data</span>

      {isDev && (
        <label className="inline-flex items-center gap-1 border-l border-[#3E6B75] pl-1.5 sm:pl-2">
          <span className="sr-only">Mock API scenario</span>
          <select
            aria-label="Mock API scenario"
            value={MOCK_SCENARIOS.includes(scenario as MockScenario) ? scenario : "success"}
            onChange={(e) => handleScenarioChange(e.target.value)}
            className="min-h-[44px] xl:min-h-[28px] max-w-[104px] sm:max-w-none cursor-pointer rounded-[6px] border border-[#5C8A94] bg-[#04161A] px-2 py-1 text-xs font-medium text-[#F2F5F7]"
          >
            {MOCK_SCENARIOS.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </label>
      )}
    </div>
  );
}

/**
 * Compact inline diamond badge tagging illustrative synthetic values when mock mode is active.
 */
export function IllustrativeTag({
  uppercase = false,
  className = "",
}: {
  uppercase?: boolean;
  onCream?: boolean;
  className?: string;
}) {
  if (!env.useMock) return null;

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border border-[#FFD166] bg-[#04161A] px-2.5 py-0.5 text-xs font-semibold tracking-wide text-[#FFD166] ${className}`}
    >
      <Diamond className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
      <span>{uppercase ? "ILLUSTRATIVE" : "(illustrative)"}</span>
    </span>
  );
}
