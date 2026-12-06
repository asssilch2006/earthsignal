import { Check, ChevronDown, SlidersHorizontal } from "lucide-react";
import { useId, useState, type RefObject } from "react";
import { PeriodSelect } from "@/components/domain/PeriodSelect";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Select, type SelectOption } from "@/components/ui/Select";
import type { DraftSelection } from "@/features/investigation/draftStore";
import { ANALYSIS_PERIOD, type RegionId, type VariableId } from "@/lib/constants";
import { cn, formatContextSummary } from "@/lib/utils";

export const PROVISIONAL_REGION_TOOLTIP =
  "Provisional study boundaries (10°N–20°N, 18°W–20°E). Subregion splits are provisional and not yet validated.";

export const WORKSPACE_VARIABLE_OPTIONS: SelectOption[] = [
  { value: "precipitation", label: "Precipitation", disabled: false },
  {
    value: "temperature",
    label: "Temperature",
    disabled: true,
    disabledReason: "Not in MVP trend analysis.",
  },
  {
    value: "humidity",
    label: "Humidity",
    disabled: true,
    disabledReason: "Not in MVP trend analysis.",
  },
  {
    value: "wind",
    label: "Wind",
    disabled: true,
    disabledReason: "Not in MVP trend analysis.",
  },
  {
    value: "aod",
    label: "Aerosol optical depth",
    disabled: true,
    disabledReason: "Not in MVP trend analysis.",
  },
  {
    value: "ndvi",
    label: "NDVI",
    disabled: true,
    disabledReason: "Not in MVP trend analysis.",
  },
];

export const WORKSPACE_REGION_OPTIONS: SelectOption[] = [
  {
    value: "sahel",
    label: "Entire Sahel",
    tooltip: PROVISIONAL_REGION_TOOLTIP,
  },
  {
    value: "western",
    label: "Western Sahel",
    tooltip: PROVISIONAL_REGION_TOOLTIP,
  },
  {
    value: "central",
    label: "Central Sahel",
    tooltip: PROVISIONAL_REGION_TOOLTIP,
  },
  {
    value: "eastern",
    label: "Eastern Sahel",
    tooltip: PROVISIONAL_REGION_TOOLTIP,
  },
];

export interface WorkspaceControlBarProps {
  /** Current draft selection from Zustand store. */
  draft: DraftSelection;
  /** Updates draft state without mutating the applied URL. */
  onDraftChange: (partial: Partial<DraftSelection>) => void;
  /** Commits draft state to applied URL query parameters. */
  onApply: () => void;
  /** True when draft differs from applied URL state. */
  isStale: boolean;
  /** True when results already exist for the applied URL state. */
  hasExistingResults: boolean;
  /** True while analysis queries are actively fetching. */
  isLoading: boolean;
  /** Loading button label (defaults to "Calculating analysis…"). */
  loadingText?: string;
  /** Prefix for form element IDs to prevent collisions across views. */
  idPrefix: string;
  /** Explicit ID for the Apply Analysis button. */
  applyButtonId: string;
  /** Ref forwarded to the Apply Analysis button so StaleBanner can focus it. */
  applyButtonRef: RefObject<HTMLButtonElement | null>;
}

/**
 * Shared sticky workspace control bar used across Trend Explorer and Atmospheric Investigator.
 * Edits draft state only; clicking Apply Analysis commits draft parameters to the URL.
 * On mobile (< 768px), collapses behind an "Edit selection" disclosure showing the summary line
 * and auto-expands whenever draft parameters diverge from applied URL state.
 */
export function WorkspaceControlBar({
  draft,
  onDraftChange,
  onApply,
  isStale,
  hasExistingResults,
  isLoading,
  loadingText = "Calculating analysis…",
  idPrefix,
  applyButtonId,
  applyButtonRef,
}: WorkspaceControlBarProps) {
  const applyHintId = useId();
  const controlsPanelId = useId();
  const [mobileExpanded, setMobileExpanded] = useState(false);
  const [prevIsStale, setPrevIsStale] = useState(isStale);

  // Auto-expand mobile disclosure when results become stale so Apply Analysis is immediately reachable.
  if (isStale !== prevIsStale) {
    setPrevIsStale(isStale);
    if (isStale) {
      setMobileExpanded(true);
    }
  }

  const isSelectionComplete = Boolean(
    draft.variable &&
      draft.regionId &&
      Number.isInteger(draft.startYear) &&
      Number.isInteger(draft.endYear) &&
      draft.startYear >= ANALYSIS_PERIOD.startYear &&
      draft.endYear <= ANALYSIS_PERIOD.endYear &&
      draft.endYear >= draft.startYear
  );

  const applyDisabled = !isSelectionComplete;
  const applyHintText = !isSelectionComplete
    ? "Choose a variable, region, and period."
    : isStale
      ? "Pending changes ready."
      : hasExistingResults
        ? "Click to re-run and jump to results."
        : "Ready to apply.";

  const summaryLine = formatContextSummary(
    draft.variable,
    draft.regionId,
    draft.startYear,
    draft.endYear
  );

  return (
    <div className="no-print md:sticky md:top-16 z-20">
      <Card tone="cream" className="border border-[#5C8A94] bg-[#0B2228]">
        {/* Mobile collapsed summary + disclosure trigger (< 768px) */}
        <div className="flex flex-col gap-3 md:hidden">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#8FA8AF]">
                <SlidersHorizontal className="h-3.5 w-3.5 text-[#00B8FF]" strokeWidth={1.75} aria-hidden="true" />
                <span>Current selection</span>
              </span>
              <p className="mt-1 break-words text-sm font-semibold text-[#F2F5F7] tabular-nums">
                {summaryLine}
              </p>
            </div>
            <button
              type="button"
              aria-expanded={mobileExpanded}
              aria-controls={controlsPanelId}
              onClick={() => setMobileExpanded((prev) => !prev)}
              className="inline-flex min-h-[44px] min-w-[44px] shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-[8px] border border-[#5C8A94] bg-[#04161A] px-3 py-2 text-xs font-semibold text-[#F2F5F7] hover:border-[#00B8FF] focus-visible:outline-2 focus-visible:outline-[#00B8FF] focus-visible:outline-offset-2"
            >
              <span>Edit selection</span>
              <ChevronDown
                className={cn(
                  "es-chevron h-4 w-4 shrink-0 text-[#00B8FF]",
                  mobileExpanded && "rotate-180"
                )}
                strokeWidth={1.75}
                aria-hidden="true"
              />
            </button>
          </div>
        </div>

        <form
          id={controlsPanelId}
          onSubmit={(e) => {
            e.preventDefault();
            if (!applyDisabled) {
              onApply();
            }
          }}
          className={cn(
            mobileExpanded ? "mt-4 grid border-t border-[#3E6B75] pt-4 md:mt-0 md:border-t-0 md:pt-0" : "hidden md:grid",
            "grid-cols-1 items-end gap-4 md:grid-cols-2 xl:grid-cols-12"
          )}
        >
          <div className="md:col-span-1 xl:col-span-3">
            <Select
              id={`${idPrefix}-variable`}
              label="Variable"
              value={draft.variable}
              onValueChange={(val) => onDraftChange({ variable: val as VariableId })}
              options={WORKSPACE_VARIABLE_OPTIONS}
            />
          </div>

          <div className="md:col-span-1 xl:col-span-3">
            <Select
              id={`${idPrefix}-region`}
              label="Region"
              labelTooltip={PROVISIONAL_REGION_TOOLTIP}
              value={draft.regionId}
              onValueChange={(val) => onDraftChange({ regionId: val as RegionId })}
              options={WORKSPACE_REGION_OPTIONS}
            />
          </div>

          <div className="md:col-span-1 xl:col-span-4">
            <PeriodSelect
              idPrefix={idPrefix}
              startYear={draft.startYear}
              endYear={draft.endYear}
              onChange={({ startYear, endYear }) => onDraftChange({ startYear, endYear })}
            />
          </div>

          <div className="flex flex-col gap-1 md:col-span-1 xl:col-span-2">
            <Button
              ref={applyButtonRef}
              id={applyButtonId}
              type="submit"
              variant="primary"
              size="md"
              disabled={applyDisabled}
              loading={isLoading}
              loadingText={loadingText}
              aria-describedby={applyHintId}
              className="min-h-[44px] w-full"
            >
              <Check className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span>Apply Analysis</span>
            </Button>
            <span id={applyHintId} className="text-xs text-[#8FA8AF]">
              {applyHintText}
            </span>
          </div>
        </form>
      </Card>
    </div>
  );
}
