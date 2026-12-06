import { useQuery } from "@tanstack/react-query";
import {
  AlertOctagon,
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Check,
  CheckCircle2,
  ChevronDown,
  Circle,
  Clock,
  FolderOpen,
  GitCompareArrows,
  Info,
  Loader2,
  Minus,
  Settings,
  SlidersHorizontal,
} from "lucide-react";
import { useCallback, useId, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { ComparisonChart, RegionalSlopeBarChart } from "@/charts";
import {
  AnalysisDatasetPanel,
  type AnalyticalSummaryMetric,
  EmptyState,
  ErrorState,
  IllustrativeTag,
  PeriodSelect,
  ProvenanceBar,
  StaleBanner,
} from "@/components/domain";
import { RegionalTileGridIllustration } from "@/components/icons/MissionIllustrations";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Select } from "@/components/ui/Select";
import { SkeletonLoader } from "@/components/ui/SkeletonLoader";
import {
  buildRegionalChartSummary,
  buildRegionalInterpretation,
  buildRegionalRows,
  formatRegionalDirection,
  formatSignedSlope,
  type RegionalRowModel,
} from "@/features/regional/regionalFormatting";
import { WORKSPACE_VARIABLE_OPTIONS } from "@/features/workspace/WorkspaceControlBar";
import { useAppliedParams } from "@/hooks/useAppliedParams";
import {
  REGION_LABELS,
  SUBREGION_CAVEAT,
  SUBREGION_IDS,
  TAB_LABELS,
  type VariableId,
} from "@/lib/constants";
import { cn, formatContextSummary } from "@/lib/utils";
import {
  RegionalComparisonMap,
  type RegionalSubregionStatus,
  type SubregionId,
} from "@/maps";
import { computeRegionalComparison, fetchDatasets } from "@/services/api/endpoints";
import { ApiError, mapErrorToUiState } from "@/services/api/errors";
import { useInvestigationStore } from "@/stores/investigationStore";
import type { TrendDirection } from "@/types/api";

function DirectionCellContent({ direction }: { direction: TrendDirection }) {
  const label = formatRegionalDirection(direction);
  return (
    <span className="inline-flex items-center gap-1.5 text-[#F2F5F7]">
      {direction === "increasing" && (
        <ArrowUp className="h-4 w-4 shrink-0 text-[#F2F5F7]" strokeWidth={1.75} aria-hidden="true" />
      )}
      {direction === "decreasing" && (
        <ArrowDown
          className="h-4 w-4 shrink-0 text-[#F2F5F7]"
          strokeWidth={1.75}
          aria-hidden="true"
        />
      )}
      {direction === "no_significant_trend" && (
        <Minus className="h-4 w-4 shrink-0 text-[#F2F5F7]" strokeWidth={1.75} aria-hidden="true" />
      )}
      <span>{label}</span>
    </span>
  );
}

function TableStatusCell({
  status,
  label,
}: {
  status: RegionalSubregionStatus;
  label: string;
}) {
  if (status === "computed") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#2DFFD0] bg-[#04161A] px-2 py-0.5 text-xs font-semibold text-[#2DFFD0]">
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
        <span>{label}</span>
      </span>
    );
  }
  if (status === "dataset_not_verified") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#FFD166] bg-[#04161A] px-2 py-0.5 text-xs font-semibold text-[#FFD166]">
        <AlertTriangle className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
        <span>{label}</span>
      </span>
    );
  }
  if (status === "insufficient_observations") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#FF7A59] bg-[#04161A] px-2 py-0.5 text-xs font-semibold text-[#FF7A59]">
        <AlertOctagon className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
        <span>{label}</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#5C8A94] bg-[#04161A] px-2 py-0.5 text-xs font-semibold text-[#B5C8CE]">
      <Clock className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}

function RegionalComparisonTable({
  rows,
  slopeUnit,
  hoveredRegionId,
  onHoverRegion,
}: {
  rows: RegionalRowModel[];
  slopeUnit: string;
  hoveredRegionId: string | null;
  onHoverRegion: (id: SubregionId | null) => void;
}) {
  return (
    <Card tone="navy" className="overflow-hidden border border-[#5C8A94] p-0">
      <div
        tabIndex={0}
        role="region"
        aria-label="Sub-Regional Trend Summary Table"
        className="overflow-x-auto focus-visible:outline-2 focus-visible:outline-[#00B8FF] focus-visible:outline-offset-[-2px]"
      >
        <table className="w-full border-collapse text-left text-sm tabular-nums">
          <caption className="border-b border-[#3E6B75] bg-[#0B2228] px-5 py-4 text-left">
            <span className="block font-display text-lg font-bold text-[#F2F5F7]">
              Sub-Regional Trend Summary Table
            </span>
            <span className="mt-0.5 block text-xs font-normal text-[#B5C8CE]">
              Identical Modified Mann–Kendall and Sen&apos;s slope definitions across every region.
              Hover or focus a row to highlight the subregion on the map and chart.
            </span>
          </caption>
          <thead className="bg-[#04161A] text-xs uppercase tracking-wider text-[#B5C8CE]">
            <tr>
              <th
                scope="col"
                className="sticky left-0 z-10 bg-[#04161A] px-4 py-3 font-semibold"
              >
                Region
              </th>
              <th scope="col" className="px-4 py-3 font-semibold">
                Direction
              </th>
              <th scope="col" className="px-4 py-3 font-semibold">
                Sen&apos;s slope ({slopeUnit})
              </th>
              <th scope="col" className="px-4 py-3 font-semibold">
                p-value
              </th>
              <th scope="col" className="px-4 py-3 font-semibold">
                Status
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const isHovered = hoveredRegionId === row.regionId;
              const trend = row.trend;

              return (
                <tr
                  key={row.regionId}
                  tabIndex={0}
                  onMouseEnter={() => onHoverRegion(row.regionId)}
                  onMouseLeave={() => onHoverRegion(null)}
                  onFocus={() => onHoverRegion(row.regionId)}
                  onBlur={() => onHoverRegion(null)}
                  className={`border-t border-[#3E6B75] focus-visible:outline-2 focus-visible:outline-[#00B8FF] focus-visible:outline-offset-[-2px] ${
                    isHovered ? "bg-[#04161A]" : "bg-[#0B2228]"
                  }`}
                >
                  <th
                    scope="row"
                    className={`sticky left-0 z-10 px-4 py-3 font-display font-bold ${
                      isHovered
                        ? "bg-[#04161A] text-[#00B8FF]"
                        : "bg-[#0B2228] text-[#F2F5F7]"
                    }`}
                  >
                    {row.regionLabel}
                  </th>
                  <td className="px-4 py-3 text-[#F2F5F7]">
                    {trend ? <DirectionCellContent direction={trend.direction} /> : "—"}
                  </td>
                  <td className="px-4 py-3 text-[#F2F5F7]">
                    {trend ? (
                      <span className="inline-flex flex-wrap items-center gap-1.5">
                        <span>{formatSignedSlope(trend.sens_slope)}</span>
                        {trend.provenance.is_illustrative && <IllustrativeTag />}
                      </span>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="px-4 py-3 text-[#F2F5F7]">
                    {trend && trend.p_value !== null ? trend.p_value.toFixed(4) : "—"}
                  </td>
                  <td className="px-4 py-3">
                    <TableStatusCell status={row.status} label={row.statusLabel} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

export function RegionalComparisonView() {
  const navigate = useNavigate();
  const applyButtonRef = useRef<HTMLButtonElement | null>(null);
  const resultsRef = useRef<HTMLDivElement | null>(null);
  const applyReasonId = useId();
  const regionsHelperId = useId();
  const globalControlsId = useId();
  const [mobileGlobalsOpen, setMobileGlobalsOpen] = useState(false);

  const scrollToResults = useCallback(() => {
    const target = resultsRef.current;
    if (!target || typeof target.scrollIntoView !== "function") return;
    const prefersReducedMotion =
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    target.scrollIntoView({
      behavior: prefersReducedMotion ? "auto" : "smooth",
      block: "start",
    });
  }, []);

  const {
    applied,
    appliedRegions,
    isGlobalControlsStale,
    isRegionsStale,
    applyRegionalDraft,
  } = useAppliedParams();

  const [prevGlobalStale, setPrevGlobalStale] = useState(isGlobalControlsStale);
  if (isGlobalControlsStale !== prevGlobalStale) {
    setPrevGlobalStale(isGlobalControlsStale);
    if (isGlobalControlsStale) {
      setMobileGlobalsOpen(true);
    }
  }

  const draft = useInvestigationStore((s) => s.draft);
  const setDraft = useInvestigationStore((s) => s.setDraft);
  const selectedSubregions = useInvestigationStore((s) => s.selectedSubregions);
  const toggleSubregion = useInvestigationStore((s) => s.toggleSubregion);
  const hoveredRegionId = useInvestigationStore((s) => s.hoveredRegionId);
  const setHoveredRegionId = useInvestigationStore((s) => s.setHoveredRegionId);

  const hasAppliedComparison = appliedRegions !== null && appliedRegions.length >= 2;
  const appliedAnalysisId = `ana-${applied.regionId}-${applied.startYear}-${applied.endYear}`;
  const isStale = hasAppliedComparison && (isGlobalControlsStale || isRegionsStale);

  const regionalQuery = useQuery({
    queryKey: [
      "regional-comparison",
      appliedAnalysisId,
      applied.variable,
      applied.startYear,
      applied.endYear,
      appliedRegions?.join(",") ?? "none",
    ],
    queryFn: () => computeRegionalComparison(appliedAnalysisId, appliedRegions!),
    enabled: hasAppliedComparison,
  });

  const datasetsQuery = useQuery({
    queryKey: ["datasets"],
    queryFn: fetchDatasets,
  });

  const isInsufficientSelection = selectedSubregions.length < 2;
  const activeRegionList: SubregionId[] = useMemo(() => {
    if (hasAppliedComparison && appliedRegions) {
      return appliedRegions;
    }
    if (selectedSubregions.length > 0) {
      return selectedSubregions;
    }
    return [...SUBREGION_IDS];
  }, [appliedRegions, hasAppliedComparison, selectedSubregions]);

  const { rows, verifiedTrends, failedNotices, regionStatuses } = useMemo(
    () => buildRegionalRows(activeRegionList, regionalQuery.data?.results, hasAppliedComparison),
    [activeRegionList, hasAppliedComparison, regionalQuery.data?.results]
  );

  const nonSignificantTrends = useMemo(
    () => verifiedTrends.filter((t) => t.significant === false || t.direction === "no_significant_trend"),
    [verifiedTrends]
  );

  const slopeUnit = verifiedTrends[0]?.slope_unit ?? "mm/season/yr";

  const chartSummary = useMemo(
    () =>
      buildRegionalChartSummary(
        verifiedTrends,
        failedNotices,
        applied.startYear,
        applied.endYear
      ),
    [applied.endYear, applied.startYear, failedNotices, verifiedTrends]
  );

  const interpretationText = useMemo(
    () => buildRegionalInterpretation(activeRegionList, verifiedTrends),
    [activeRegionList, verifiedTrends]
  );

  const regionalAnalyticalMetrics = useMemo<AnalyticalSummaryMetric[]>(() => {
    if (verifiedTrends.length === 0) return [];
    const sortedByMag = [...verifiedTrends].sort(
      (a, b) => Math.abs(b.sens_slope ?? 0) - Math.abs(a.sens_slope ?? 0)
    );
    const strongest = sortedByMag[0]!;
    const significantCount = verifiedTrends.filter((t) => t.significant === true).length;

    return [
      {
        label: "Strongest sub-regional slope",
        value: formatSignedSlope(strongest.sens_slope),
        unit: slopeUnit,
        note: REGION_LABELS[strongest.region_id],
      },
      {
        label: "Subregions computed",
        value: `${verifiedTrends.length} / ${activeRegionList.length}`,
        note:
          failedNotices.length > 0
            ? `${failedNotices.length} omitted pending verification or sample limits`
            : "All selected subregions verified",
      },
      {
        label: "Statistically significant (95%)",
        value: `${significantCount} / ${verifiedTrends.length}`,
        note: "Modified Mann–Kendall p < 0.05",
      },
      {
        label: "Evaluation window",
        value: `${applied.startYear}–${applied.endYear}`,
        unit: "JJAS",
        note: `${verifiedTrends[0]?.sample_count ?? 0} seasonal observations per region`,
      },
    ];
  }, [activeRegionList.length, applied.endYear, applied.startYear, failedNotices.length, slopeUnit, verifiedTrends]);

  const handleApplyComparison = () => {
    if (isInsufficientSelection) {
      applyButtonRef.current?.focus();
      return;
    }
    if (hasAppliedComparison && !isStale) {
      void regionalQuery.refetch();
    } else {
      applyRegionalDraft(selectedSubregions);
    }
    scrollToResults();
  };

  const handleMapRegionClick = (regionId: SubregionId) => {
    setDraft({ regionId });
    const nextParams = new URLSearchParams();
    nextParams.set("variable", applied.variable);
    nextParams.set("region", applied.regionId);
    nextParams.set("start", String(applied.startYear));
    nextParams.set("end", String(applied.endYear));
    void navigate(`/workspace/trend?${nextParams.toString()}`);
  };

  const isLoading = hasAppliedComparison && regionalQuery.isPending;

  return (
    <div className="flex flex-col gap-6">
      {/* 1. Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-[32px] font-bold leading-tight text-[#F2F5F7]">
            {TAB_LABELS.regional}
          </h1>
          <p className="mt-1 text-sm text-[#B5C8CE]">
            Compare environmental changes across the western, central and eastern Sahel.
          </p>
        </div>
        <span className="rounded-[8px] border border-[#5C8A94] bg-[#0B2228] px-3 py-1 text-xs font-medium text-[#FFD166]">
          {SUBREGION_CAVEAT}
        </span>
      </div>

      {/* 2 & 3. Global Controls + Region Checkboxes + Apply Comparison */}
      <Card tone="cream" className="no-print flex flex-col gap-5 border border-[#5C8A94]">
        {/* Mobile summary + Edit selection disclosure (< 768px) */}
        <div className="flex items-start justify-between gap-3 md:hidden">
          <div className="min-w-0 flex-1">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#8FA8AF]">
              <SlidersHorizontal className="h-3.5 w-3.5 text-[#00B8FF]" strokeWidth={1.75} aria-hidden="true" />
              <span>Current selection</span>
            </span>
            <p className="mt-1 break-words text-sm font-semibold text-[#F2F5F7] tabular-nums">
              {formatContextSummary(draft.variable, "sahel", draft.startYear, draft.endYear)}
            </p>
          </div>
          <button
            type="button"
            aria-expanded={mobileGlobalsOpen}
            aria-controls={globalControlsId}
            onClick={() => setMobileGlobalsOpen((prev) => !prev)}
            className="inline-flex min-h-[44px] min-w-[44px] shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-[8px] border border-[#5C8A94] bg-[#04161A] px-3 py-2 text-xs font-semibold text-[#F2F5F7] hover:border-[#00B8FF] focus-visible:outline-2 focus-visible:outline-[#00B8FF] focus-visible:outline-offset-2"
          >
            <span>Edit selection</span>
            <ChevronDown
              className={cn(
                "es-chevron h-4 w-4 shrink-0 text-[#00B8FF]",
                mobileGlobalsOpen && "rotate-180"
              )}
              strokeWidth={1.75}
              aria-hidden="true"
            />
          </button>
        </div>

        <div
          id={globalControlsId}
          className={cn(
            mobileGlobalsOpen ? "flex" : "hidden md:flex",
            "flex-wrap items-start justify-between gap-4"
          )}
        >
          <div className="grid flex-1 grid-cols-1 items-end gap-4 md:grid-cols-2 xl:grid-cols-12">
            <div className="md:col-span-1 xl:col-span-4">
              <Select
                id="regional-variable"
                label="Variable"
                value={draft.variable}
                onValueChange={(val) => setDraft({ variable: val as VariableId })}
                options={WORKSPACE_VARIABLE_OPTIONS}
              />
            </div>

            <div className="md:col-span-1 xl:col-span-8">
              <PeriodSelect
                idPrefix="regional"
                startYear={draft.startYear}
                endYear={draft.endYear}
                onChange={({ startYear, endYear }) => setDraft({ startYear, endYear })}
              />
            </div>
          </div>

          <RegionalTileGridIllustration className="hidden h-14 w-44 shrink-0 rounded-[8px] border border-[#3E6B75] bg-[#04161A] p-1 xl:block" />
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleApplyComparison();
          }}
          className="flex flex-col gap-4 border-t border-[#3E6B75] pt-4"
        >
          <fieldset aria-describedby={regionsHelperId} className="flex flex-col gap-3">
            <legend className="font-display text-base font-bold text-[#F2F5F7]">
              Regions to compare
            </legend>
            <p id={regionsHelperId} className="text-xs text-[#B5C8CE]">
              Select two or three regions. Boundaries are provisional equal-longitude thirds of the
              Sahel study area; changes apply only when you select Apply Comparison.
            </p>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              {SUBREGION_IDS.map((regionId) => {
                const checked = selectedSubregions.includes(regionId);
                const checkboxId = `regional-subregion-${regionId}`;
                return (
                  <div
                    key={regionId}
                    className={`flex min-h-[48px] items-center gap-2 rounded-[10px] border px-2 py-1.5 ${
                      checked
                        ? "border-2 border-[#00B8FF] bg-[#04161A]"
                        : "border-[#5C8A94] bg-[#04161A] hover:border-[#00B8FF]"
                    }`}
                  >
                    <span className="relative inline-flex h-11 w-11 shrink-0 items-center justify-center">
                      <input
                        id={checkboxId}
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleSubregion(regionId)}
                        className="peer absolute inset-0 h-11 w-11 cursor-pointer appearance-none rounded-[8px] focus-visible:outline-2 focus-visible:outline-[#00B8FF] focus-visible:outline-offset-2"
                      />
                      <span
                        aria-hidden="true"
                        className={`pointer-events-none flex h-5 w-5 items-center justify-center rounded-[4px] border-2 ${
                          checked
                            ? "border-[#00B8FF] bg-[#00B8FF] text-[#0A0A0A]"
                            : "border-[#5C8A94] bg-[#0B2228] text-transparent"
                        }`}
                      >
                        <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
                      </span>
                    </span>
                    <label
                      htmlFor={checkboxId}
                      className="flex min-h-[44px] flex-1 cursor-pointer flex-col justify-center pr-2 font-display text-sm font-bold text-[#F2F5F7]"
                    >
                      {REGION_LABELS[regionId]}
                      <span className="font-sans text-xs font-normal text-[#8FA8AF]">
                        {SUBREGION_CAVEAT}
                      </span>
                    </label>
                  </div>
                );
              })}
            </div>
          </fieldset>

          <div className="flex flex-col gap-3 border-t border-[#3E6B75] pt-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
            <span id={applyReasonId} className="text-xs text-[#B5C8CE]">
              {isInsufficientSelection
                ? "Select at least two regions"
                : `${selectedSubregions.length} regions selected.`}
            </span>

            <Button
              ref={applyButtonRef}
              id="regional-apply-button"
              type="submit"
              variant="primary"
              size="md"
              disabled={isInsufficientSelection}
              loading={regionalQuery.isFetching}
              loadingText="Calculating regional comparison…"
              aria-describedby={applyReasonId}
              className="min-h-[44px] w-full sm:w-auto"
            >
              <GitCompareArrows className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span>Apply Comparison</span>
            </Button>
          </div>
        </form>
      </Card>

      {/* Stale Banner when global controls or region checkboxes diverge from applied URL */}
      {isStale && (
        <StaleBanner
          onApply={handleApplyComparison}
          applyButtonRef={applyButtonRef}
        />
      )}

      {/* Results area (dimmed to 70% while stale) */}
      <div
        id="analysis-results"
        ref={resultsRef}
        className={`scroll-mt-32 ${isStale ? "es-stale-dim flex flex-col gap-6" : "flex flex-col gap-6"}`}
      >
        {/* Initial not_yet_computed state */}
        {!hasAppliedComparison ? (
          <div className="flex flex-col gap-6">
            <div
              role="status"
              className="flex items-start gap-3 rounded-[12px] border border-[#5C8A94] bg-[#0B2228] px-4 py-3 text-sm text-[#F2F5F7]"
            >
              <Clock
                className="mt-0.5 h-5 w-5 shrink-0 text-[#00B8FF]"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <p className="font-semibold text-[#F2F5F7]">
                Not yet computed. Select regions and apply the comparison.
              </p>
            </div>

            <RegionalComparisonMap
              comparedRegions={[]}
              selectedRegionId={draft.regionId}
              regionStatuses={{
                western: "not_yet_computed",
                central: "not_yet_computed",
                eastern: "not_yet_computed",
              }}
              hoveredRegionId={hoveredRegionId}
              onHoverRegion={setHoveredRegionId}
              onRegionClick={handleMapRegionClick}
            />

            <RegionalComparisonTable
              rows={rows}
              slopeUnit={slopeUnit}
              hoveredRegionId={hoveredRegionId}
              onHoverRegion={setHoveredRegionId}
            />
          </div>
        ) : isLoading ? (
          /* Loading state: skeletons in chart and table + polite announcement */
          <div className="flex flex-col gap-6" aria-busy="true">
            <div
              role="status"
              aria-live="polite"
              className="flex items-center gap-2 rounded-[12px] border border-[#3E6B75] bg-[#0B2228] px-4 py-3 text-sm font-semibold text-[#F2F5F7]"
            >
              <Loader2
                className="es-apply-spinner h-4 w-4 shrink-0 text-[#00B8FF]"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <span>Calculating regional comparison…</span>
            </div>

            <Card tone="navy" className="border border-[#3E6B75]">
              <p className="mb-3 font-display text-sm font-bold text-[#B5C8CE]">
                Precipitation by subregion
              </p>
              <SkeletonLoader hideLabel />
            </Card>

            <Card tone="navy" className="border border-[#3E6B75]">
              <p className="mb-3 font-display text-sm font-bold text-[#B5C8CE]">
                Sub-Regional Trend Summary Table
              </p>
              <SkeletonLoader hideLabel />
            </Card>
          </div>
        ) : regionalQuery.isError ? (
          /* Request-level error states */
          (() => {
            const uiState = mapErrorToUiState(regionalQuery.error);
            if (uiState === "no_data") {
              return (
                <EmptyState
                  icon={<FolderOpen className="h-5 w-5 text-[#B5C8CE]" strokeWidth={1.75} />}
                  heading="No verified data for this region and period."
                  message="No verified records cover the requested subregions and 1998–2025 selection."
                  actionLabel="Choose another period or variable."
                  onAction={() => applyButtonRef.current?.focus()}
                />
              );
            }
            if (uiState === "dataset_not_verified") {
              return (
                <EmptyState
                  icon={<Circle className="h-5 w-5 text-[#8FA8AF]" strokeWidth={1.75} />}
                  heading="This dataset has not yet been verified."
                  message="Quantitative regional comparison is disabled until dataset verification completes."
                  actionLabel="See dataset status."
                  actionHref="/#datasets-heading"
                />
              );
            }
            if (uiState === "insufficient_observations") {
              return (
                <EmptyState
                  icon={<Info className="h-5 w-5 text-[#FFD166]" strokeWidth={1.75} />}
                  heading="Too few valid observations for reliable comparison in the selected regions."
                  message="Additional seasonal observations are needed before sub-regional Modified Mann–Kendall evaluation can run."
                  actionLabel="Choose a longer period or different regions."
                  onAction={() => applyButtonRef.current?.focus()}
                />
              );
            }
            return (
              <ErrorState
                heading="Regional comparison could not be completed. See details."
                code={
                  regionalQuery.error instanceof ApiError
                    ? regionalQuery.error.detail.code
                    : "INTERNAL"
                }
                retryable={
                  regionalQuery.error instanceof ApiError
                    ? regionalQuery.error.detail.retryable
                    : true
                }
                onRetry={() => void regionalQuery.refetch()}
              />
            );
          })()
        ) : (
          /* Success and partial results */
          <div className="es-result-fade flex flex-col gap-6">
            {/* Partial failure alert */}
            {failedNotices.length > 0 && (
              <div
                role="alert"
                className="flex flex-col gap-2 rounded-[12px] border-2 border-[#FF7A59] bg-[#0B2228] p-4 text-sm"
              >
                <div className="flex items-center gap-2 font-display font-bold text-[#FF7A59]">
                  <AlertTriangle
                    className="h-4 w-4 shrink-0"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  <span>Partial subregion warning</span>
                </div>
                {failedNotices.map((notice) => (
                  <p key={notice.regionId} className="text-xs text-[#F2F5F7]">
                    <strong>{REGION_LABELS[notice.regionId]}:</strong> {notice.message}
                  </p>
                ))}
              </div>
            )}

            {/* Per-region non-significant notices */}
            {nonSignificantTrends.length > 0 && (
              <div
                role="status"
                className="flex flex-col gap-2 rounded-[12px] border border-[#5C8A94] bg-[#0B2228] px-4 py-3 text-sm text-[#F2F5F7]"
              >
                {nonSignificantTrends.map((trend) => (
                  <div key={trend.region_id} className="flex items-start gap-2.5">
                    <Minus
                      className="mt-0.5 h-4 w-4 shrink-0 text-[#F2F5F7]"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                    <p className="text-sm text-[#F2F5F7]">
                      No statistically significant monotonic trend detected in{" "}
                      {REGION_LABELS[trend.region_id]}. This does not prove that no change occurred.
                    </p>
                  </div>
                ))}
              </div>
            )}

            {/* 4. RegionalComparisonMap */}
            <RegionalComparisonMap
              comparedRegions={appliedRegions}
              selectedRegionId={draft.regionId}
              regionStatuses={regionStatuses}
              hoveredRegionId={hoveredRegionId}
              onHoverRegion={setHoveredRegionId}
              onRegionClick={handleMapRegionClick}
            />

            {/* 5. ComparisonChart + RegionalSlopeBarChart (only verified computed regions) */}
            {verifiedTrends.length > 0 && (
              <>
                <ComparisonChart
                  title="Precipitation by subregion"
                  unit="mm"
                  sourceLine={`${verifiedTrends[0]!.provenance.dataset_name} ${verifiedTrends[0]!.provenance.version}, ${verifiedTrends[0]!.provenance.agency}`}
                  methodLine="Modified Mann–Kendall with Sen's slope, identical definitions for every region"
                  summary={chartSummary}
                  results={verifiedTrends}
                  hoveredRegionId={hoveredRegionId}
                  onHoverRegion={setHoveredRegionId}
                />

                <RegionalSlopeBarChart
                  title="Sub-regional Sen's slope comparison"
                  unit={slopeUnit}
                  sourceLine={`${verifiedTrends[0]!.provenance.dataset_name} ${verifiedTrends[0]!.provenance.version}, ${verifiedTrends[0]!.provenance.agency}`}
                  methodLine="Theil–Sen median slope with two-sided 95% confidence interval bounds"
                  summary={`Side-by-side comparison of Sen's slope across ${verifiedTrends.map((t) => REGION_LABELS[t.region_id]).join(", ")} (${applied.startYear}–${applied.endYear}).`}
                  results={verifiedTrends}
                  hoveredRegionId={hoveredRegionId}
                  onHoverRegion={setHoveredRegionId}
                />
              </>
            )}

            {/* 6. Exact 5-column Comparison Table */}
            <RegionalComparisonTable
              rows={rows}
              slopeUnit={slopeUnit}
              hoveredRegionId={hoveredRegionId}
              onHoverRegion={setHoveredRegionId}
            />

            {/* Inline Regional Analytical Metrics & Dataset Details */}
            {verifiedTrends.length > 0 && (
              <AnalysisDatasetPanel
                heading="Regional Comparison Metrics & Dataset Details"
                description={`Aggregated sub-regional statistical metrics and dataset verification status for ${applied.startYear}–${applied.endYear}.`}
                metrics={regionalAnalyticalMetrics}
                datasets={(datasetsQuery.data ?? []).filter(
                  (d) => d.id === verifiedTrends[0]!.provenance.dataset_id || d.role === "core"
                )}
                activeDatasetId={verifiedTrends[0]!.provenance.dataset_id}
                isIllustrative={verifiedTrends.some((t) => t.provenance.is_illustrative)}
              />
            )}

            {/* 7. Auto-Generated Interpretation Panel */}
            {verifiedTrends.length > 0 && (
              <section
                aria-labelledby="regional-interpretation-heading"
                className="flex flex-col gap-3 rounded-[12px] border border-dashed border-[#5C8A94] bg-[#0B2228] p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Settings
                      className="h-4 w-4 shrink-0 text-[#00B8FF]"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                    <h2
                      id="regional-interpretation-heading"
                      className="font-display text-lg font-bold text-[#F2F5F7]"
                    >
                      Regional Interpretation
                    </h2>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-[4px] border border-[#3E6B75] bg-[#04161A] px-2 py-0.5 text-xs font-semibold uppercase tracking-wider text-[#B5C8CE]">
                    Auto-generated
                  </span>
                </div>
                <p className="text-sm leading-relaxed text-[#F2F5F7]">{interpretationText}</p>
              </section>
            )}

            {verifiedTrends[0] && <ProvenanceBar provenance={verifiedTrends[0].provenance} />}
          </div>
        )}
      </div>
    </div>
  );
}
