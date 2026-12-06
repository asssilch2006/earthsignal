import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  BookOpen,
  Circle,
  Loader2,
  Minus,
  Settings,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router";
import {
  AnomalyBarChart,
  computeSeasonalAnomalies,
  ExtremeIndexChart,
  StatisticCard,
  TimeSeriesChart,
} from "@/charts";
import {
  AnalysisDatasetPanel,
  type AnalyticalSummaryMetric,
  EmptyState,
  ProvenanceBar,
  StaleBanner,
  StateView,
  Stepper,
  type StepperStep,
} from "@/components/domain";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Modal } from "@/components/ui/Modal";
import { SkeletonLoader } from "@/components/ui/SkeletonLoader";
import { WorkspaceControlBar } from "@/features/workspace/WorkspaceControlBar";
import { useAppliedParams } from "@/hooks/useAppliedParams";
import {
  ANALYSIS_PERIOD,
  NON_SIGNIFICANT_MESSAGE,
  REGION_LABELS,
  SUBREGION_CAVEAT,
  TAB_LABELS,
} from "@/lib/constants";
import { formatContextSummary } from "@/lib/utils";
import { StudyAreaMap } from "@/maps";
import { computeTrendAnalysis, fetchDatasets } from "@/services/api/endpoints";
import { ApiError, mapErrorToUiState, type UiRequestState } from "@/services/api/errors";
import { useInvestigationStore } from "@/stores/investigationStore";
import type { Provenance } from "@/types/api";
import {
  buildTrendChartSummary,
  buildTrendInterpretationTemplate,
  buildTrendUnitLine,
  formatDirectionLabel,
  formatDirectionPhrase,
  formatRegionStepLabel,
  formatSpokenConfidenceInterval,
  formatSpokenSlope,
  isDatasetVerifiedStatus,
} from "./trendFormatting";

const EXTREMES_DAILY_PRECIP_MESSAGE =
  "Extreme indices require verified daily precipitation data. They cannot be calculated from monthly data.";

function TrendLoadingSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-busy="true">
      <Card tone="navy" className="border border-[#3E6B75]">
        <div className="mb-4 flex items-center gap-2 text-sm font-semibold text-[#F2F5F7]">
          <Loader2
            className="es-apply-spinner h-4 w-4 shrink-0 text-[#00B8FF]"
            strokeWidth={1.75}
            aria-hidden="true"
          />
          <span>Calculating analysis…</span>
        </div>
        <div
          aria-hidden="true"
          className="h-[260px] w-full rounded-[8px] border border-[#3E6B75] bg-[#04161A]"
        />
      </Card>

      <div
        aria-hidden="true"
        className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4"
      >
        {[0, 1, 2, 3].map((idx) => (
          <Card key={idx} tone="navy" className="border border-[#3E6B75]">
            <SkeletonLoader hideLabel />
          </Card>
        ))}
      </div>
    </div>
  );
}

export function TrendExplorerView() {
  const { applied, isStale, applyDraft } = useAppliedParams();
  const draft = useInvestigationStore((s) => s.draft);
  const setDraft = useInvestigationStore((s) => s.setDraft);
  const hoveredRegionId = useInvestigationStore((s) => s.hoveredRegionId);
  const setHoveredRegionId = useInvestigationStore((s) => s.setHoveredRegionId);
  const markTrendComputed = useInvestigationStore((s) => s.markTrendComputed);
  const setHasComputedTrend = useInvestigationStore((s) => s.setHasComputedTrend);
  const setLastRunAt = useInvestigationStore((s) => s.setLastRunAt);

  const [showTrendLine, setShowTrendLine] = useState(true);
  const [methodologyOpen, setMethodologyOpen] = useState(false);

  const applyButtonRef = useRef<HTMLButtonElement | null>(null);
  const resultsRef = useRef<HTMLDivElement | null>(null);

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

  const trendQuery = useQuery({
    queryKey: [
      "trend-analysis",
      applied.variable,
      applied.regionId,
      applied.startYear,
      applied.endYear,
    ],
    queryFn: () =>
      computeTrendAnalysis({
        investigation_id: "inv-sahel-jjas-1998-2025",
        variable: applied.variable,
        region_id: applied.regionId,
        start_year: applied.startYear,
        end_year: applied.endYear,
      }),
  });

  const datasetsQuery = useQuery({
    queryKey: ["datasets"],
    queryFn: fetchDatasets,
  });

  const rawTrend = trendQuery.data?.trend ?? null;
  const isDatasetVerified = rawTrend ? isDatasetVerifiedStatus(rawTrend.provenance.status) : false;

  const uiState: UiRequestState = trendQuery.isLoading
    ? "loading"
    : trendQuery.isError
      ? mapErrorToUiState(trendQuery.error)
      : !rawTrend
        ? "no_data"
        : !isDatasetVerified
          ? "dataset_not_verified"
          : rawTrend.direction === "no_significant_trend"
            ? "non_significant"
            : "success";

  useEffect(() => {
    if (trendQuery.data && isDatasetVerified) {
      markTrendComputed(trendQuery.data.analysis_id);
      setLastRunAt(new Date().toISOString());
    } else if (trendQuery.isError || (trendQuery.data && !isDatasetVerified)) {
      setHasComputedTrend(false);
    }
  }, [
    isDatasetVerified,
    markTrendComputed,
    setHasComputedTrend,
    setLastRunAt,
    trendQuery.data,
    trendQuery.isError,
  ]);

  const handleApplyAnalysis = useCallback(() => {
    if (isStale) {
      applyDraft();
    } else {
      void trendQuery.refetch();
    }
    scrollToResults();
  }, [applyDraft, isStale, scrollToResults, trendQuery]);

  const hasExistingResults =
    (uiState === "success" || uiState === "non_significant") && rawTrend !== null;

  const stepperSteps: StepperStep[] = useMemo(() => {
    const step4Status: StepperStep["status"] =
      uiState === "loading"
        ? "active"
        : uiState === "success" || uiState === "non_significant"
          ? "complete"
          : "blocked";

    const step4Reason =
      uiState === "dataset_not_verified"
        ? "Blocked: dataset not verified"
        : uiState === "no_data"
          ? "Blocked: no verified data for this variable and period"
          : uiState === "insufficient_observations"
            ? "Blocked: too few valid observations"
            : uiState === "error"
              ? "Blocked: analysis could not be completed"
              : undefined;

    const step5Status: StepperStep["status"] =
      uiState === "loading"
        ? "active"
        : uiState === "success" || uiState === "non_significant"
          ? "complete"
          : "blocked";

    const step5Reason =
      uiState === "dataset_not_verified"
        ? "Blocked: dataset not verified"
        : uiState === "insufficient_observations"
          ? "Blocked: too few valid observations"
          : uiState === "no_data"
            ? "Blocked: no verified time series"
            : uiState === "error"
              ? "Blocked: analysis could not be completed"
              : undefined;

    return [
      {
        label: "Variable: Precipitation",
        status: draft.variable ? "complete" : "pending",
      },
      {
        label: `Region: ${formatRegionStepLabel(applied.regionId)}`,
        status: applied.regionId ? "complete" : "pending",
      },
      {
        label: `Period: ${applied.startYear}–${applied.endYear}`,
        status: applied.endYear >= applied.startYear ? "complete" : "pending",
      },
      {
        label: "Time series: monthly and JJAS seasonal series computed",
        status: step4Status,
        reason: step4Reason,
      },
      {
        label: "Significance: modified Mann–Kendall test and Sen's slope computed",
        status: step5Status,
        reason: step5Reason,
      },
    ];
  }, [applied.endYear, applied.regionId, applied.startYear, draft.variable, uiState]);

  const trendDirectionVisual =
    !rawTrend || rawTrend.direction === "no_significant_trend"
      ? "neutral"
      : rawTrend.direction === "increasing"
        ? "increasing"
        : "decreasing";

  const fallbackProvenance: Provenance = useMemo(
    () => ({
      dataset_id: "gpm-imerg",
      dataset_name: "NASA GPM IMERG",
      version: "[version to verify]",
      agency: "NASA GES DISC / Earthdata",
      variable: applied.variable,
      unit: "mm",
      region_id: applied.regionId,
      period: { start_year: applied.startYear, end_year: applied.endYear },
      time_resolution: "seasonal",
      method: "Modified Mann–Kendall with Sen's slope",
      quality_control: "Awaiting verified seasonal trend calculation",
      limitations: [
        `${SUBREGION_CAVEAT}.`,
        "TRMM-to-GPM IMERG transition occurred in 2014; cross-sensor homogeneity caveats apply.",
      ],
      status: uiState === "dataset_not_verified" ? "candidate" : "verified",
      is_illustrative: true,
    }),
    [applied.endYear, applied.regionId, applied.startYear, applied.variable, uiState]
  );

  const liveAnnouncement = trendQuery.isFetching
    ? "Calculating analysis…"
    : uiState === "success" || uiState === "non_significant"
      ? `Trend analysis complete for ${REGION_LABELS[applied.regionId]}, ${applied.startYear} to ${applied.endYear}.`
      : "";

  const unitLine = buildTrendUnitLine(applied.regionId, applied.startYear, applied.endYear);

  const anomalySummary = useMemo(() => {
    if (!rawTrend) return "";
    const stats = computeSeasonalAnomalies(rawTrend);
    const meanStr = stats.baselineMean !== null ? `${stats.baselineMean.toFixed(1)} ${rawTrend.unit}` : "[value]";
    return `Annual JJAS precipitation anomalies relative to the ${meanStr} period mean across ${REGION_LABELS[rawTrend.region_id]} (${rawTrend.provenance.period.start_year}–${rawTrend.provenance.period.end_year}): ${stats.aboveCount} seasons above mean and ${stats.belowCount} seasons below mean.`;
  }, [rawTrend]);

  const analyticalMetrics = useMemo<AnalyticalSummaryMetric[]>(() => {
    if (!rawTrend) return [];
    const stats = computeSeasonalAnomalies(rawTrend);
    const validPoints = stats.points.filter((pt) => pt.value !== null);
    let maxPt = validPoints[0] ?? null;
    let minPt = validPoints[0] ?? null;
    for (const pt of validPoints) {
      if (maxPt && pt.value! > maxPt.value!) maxPt = pt;
      if (minPt && pt.value! < minPt.value!) minPt = pt;
    }

    return [
      {
        label: "Period baseline mean",
        value: stats.baselineMean !== null ? stats.baselineMean.toFixed(1) : "[value]",
        unit: rawTrend.unit,
        note: `${stats.aboveCount} above · ${stats.belowCount} below baseline`,
      },
      {
        label: "Highest JJAS season",
        value: maxPt && maxPt.value !== null ? maxPt.value.toFixed(1) : "[value]",
        unit: rawTrend.unit,
        note: maxPt ? `Recorded in ${maxPt.label}` : "No valid observations",
      },
      {
        label: "Lowest JJAS season",
        value: minPt && minPt.value !== null ? minPt.value.toFixed(1) : "[value]",
        unit: rawTrend.unit,
        note: minPt ? `Recorded in ${minPt.label}` : "No valid observations",
      },
      {
        label: "Valid seasons analyzed",
        value: String(rawTrend.sample_count),
        unit: "JJAS seasons",
        note:
          rawTrend.breakpoint_2014
            ? `2014 step check p = ${rawTrend.breakpoint_2014.p_value.toFixed(3)}`
            : "Missing seasons remain explicit gaps",
      },
    ];
  }, [rawTrend]);

  return (
    <div className="flex flex-col gap-6">
      {/* Polite live region announcing loading and completion */}
      <div role="status" aria-live="polite" className="sr-only">
        {liveAnnouncement}
      </div>

      {/* Page Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-[32px] font-bold leading-tight text-[#F2F5F7]">
            {TAB_LABELS.trend}
          </h1>
          <p className="mt-1 text-base text-[#B5C8CE]">
            Discover how environmental conditions have changed over time.
          </p>
          <p className="mt-1 text-xs text-[#8FA8AF]">
            {formatContextSummary(
              applied.variable,
              applied.regionId,
              applied.startYear,
              applied.endYear
            )}{" "}
            · {ANALYSIS_PERIOD.seasonLabel}
          </p>
        </div>
        <span className="text-xs text-[#8FA8AF]">{SUBREGION_CAVEAT}</span>
      </div>

      {/* Sticky Parameter Control Bar (shared with Atmospheric Investigator) */}
      <WorkspaceControlBar
        draft={draft}
        onDraftChange={setDraft}
        onApply={handleApplyAnalysis}
        isStale={isStale}
        hasExistingResults={hasExistingResults}
        isLoading={trendQuery.isFetching}
        loadingText="Calculating analysis…"
        idPrefix="trend"
        applyButtonId="trend-apply-button"
        applyButtonRef={applyButtonRef}
      />

      {/* Stale parameter banner: focuses the primary Apply Analysis button */}
      {isStale && <StaleBanner applyButtonRef={applyButtonRef} />}

      {/* 5-step non-interactive ordered stepper */}
      <Stepper steps={stepperSteps} />

      {/* Study Area Map (compact height; selecting updates draft region only, does not apply) */}
      <StudyAreaMap
        selectedRegionId={draft.regionId}
        appliedRegionId={applied.regionId}
        onRegionSelect={(regionId) => setDraft({ regionId })}
        hoveredRegionId={hoveredRegionId}
        onHoverRegion={setHoveredRegionId}
        compact
        showAerosolLayer={false}
      />

      {/* Unified 7-state results area (dimmed to 70% while draft parameters differ from applied URL) */}
      <div
        id="analysis-results"
        ref={resultsRef}
        className={`scroll-mt-32 ${isStale ? "es-stale-dim flex flex-col gap-6" : "flex flex-col gap-6"}`}
      >
        {uiState === "loading" ? (
          <>
            <TrendLoadingSkeleton />
            <ProvenanceBar provenance={fallbackProvenance} />
          </>
        ) : uiState === "success" || uiState === "non_significant" ? (
          rawTrend && (
            <div
              key={`${rawTrend.region_id}-${rawTrend.provenance.period.start_year}-${rawTrend.provenance.period.end_year}`}
              className="es-result-fade flex flex-col gap-6"
            >
              {/* Primary Time-Series Card + ProvenanceBar directly underneath */}
              <div className="flex flex-col gap-3">
                <TimeSeriesChart
                  title="Monthly and JJAS seasonal precipitation"
                  unit="mm"
                  unitLine={unitLine}
                  sourceLine={`${rawTrend.provenance.dataset_name} ${rawTrend.provenance.version}, ${rawTrend.provenance.agency}`}
                  methodLine={`Modified Mann–Kendall with Sen's slope; autocorrelation treatment: ${rawTrend.autocorrelation_treatment}`}
                  summary={buildTrendChartSummary(rawTrend)}
                  trend={rawTrend}
                  showTrendLine={showTrendLine}
                  onShowTrendLineChange={setShowTrendLine}
                  variableLabel="Precipitation"
                />

                <ProvenanceBar provenance={rawTrend.provenance} />
              </div>

              {/* Interactive Seasonal Precipitation Anomaly Bar Chart */}
              <AnomalyBarChart
                title="JJAS seasonal precipitation anomalies"
                unit={rawTrend.unit}
                unitLine={unitLine}
                sourceLine={`${rawTrend.provenance.dataset_name} ${rawTrend.provenance.version}, ${rawTrend.provenance.agency}`}
                methodLine="Annual JJAS departure from period mean; missing seasons left as explicit gaps"
                summary={anomalySummary}
                trend={rawTrend}
              />

              {/* Non-significant notice rendered directly above the four statistic cards */}
              {uiState === "non_significant" && (
                <div
                  role="status"
                  className="flex items-start gap-3 rounded-[12px] border border-[#5C8A94] bg-[#0B2228] px-4 py-3 text-sm text-[#F2F5F7]"
                >
                  <Minus
                    className="mt-0.5 h-5 w-5 shrink-0 text-[#F2F5F7]"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  <p className="m-0 font-semibold text-[#F2F5F7]">{NON_SIGNIFICANT_MESSAGE}</p>
                </div>
              )}

              {/* Four Statistic Cards (<dl> grid) */}
              <section
                aria-label="Trend summary statistics"
                className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4"
              >
                <StatisticCard
                  label="Direction"
                  value={rawTrend.sens_slope}
                  displayValue={formatDirectionLabel(rawTrend.direction)}
                  spokenValue={`Direction, ${formatDirectionPhrase(rawTrend.direction)}`}
                  unit=""
                  method="Modified Mann–Kendall directional sign"
                  state="success"
                  direction={trendDirectionVisual}
                  definition="Observed monotonic direction across the selected JJAS (June–September) window. Neutral pearl arrow styling reflects direction without implying positive or negative value judgement."
                  detail={`Evaluated across ${rawTrend.sample_count} JJAS seasons`}
                  isIllustrative={rawTrend.provenance.is_illustrative}
                />

                <StatisticCard
                  label="Sen's slope"
                  value={rawTrend.sens_slope}
                  unit={rawTrend.slope_unit}
                  spokenValue={formatSpokenSlope(rawTrend.sens_slope, rawTrend.slope_unit)}
                  method="Theil–Sen non-parametric median slope"
                  state="success"
                  formatValue={(val) => `${val >= 0 ? "+" : "−"}${Math.abs(val).toFixed(2)}`}
                  definition="Non-parametric median rate of change across all pairwise seasonal intervals, resistant to single-season outliers."
                  detail={
                    rawTrend.total_change !== null && rawTrend.total_change !== undefined
                      ? `Cumulative shift: ${rawTrend.total_change >= 0 ? "+" : "−"}${Math.abs(rawTrend.total_change).toFixed(1)} ${rawTrend.unit}`
                      : undefined
                  }
                  highlight
                  isIllustrative={rawTrend.provenance.is_illustrative}
                />

                <StatisticCard
                  label="MK (Mann–Kendall)"
                  value={rawTrend.p_value}
                  unit="two-sided p"
                  spokenValue={
                    rawTrend.p_value !== null
                      ? `Mann–Kendall p-value, ${rawTrend.p_value.toFixed(4)}, ${
                          rawTrend.significant ? "significant at 95%" : "not significant"
                        }`
                      : "Mann–Kendall p-value, [value]"
                  }
                  method={`Modified Mann–Kendall (${rawTrend.autocorrelation_treatment})`}
                  state="success"
                  significant={rawTrend.significant}
                  formatValue={(val) => val.toFixed(4)}
                  definition="Two-sided probability from the Hamed & Rao (1998) Modified Mann–Kendall (MK) rank test adjusted for lag-1 serial autocorrelation. Values below 0.05 indicate statistical significance at the 95% level."
                  detail={
                    rawTrend.mk_statistic !== null
                      ? `Test statistic z = ${rawTrend.mk_statistic.toFixed(2)}`
                      : "Test statistic z = [value]"
                  }
                  isIllustrative={rawTrend.provenance.is_illustrative}
                />

                <StatisticCard
                  label="95% CI (confidence interval)"
                  value={rawTrend.ci ? rawTrend.ci.lower : null}
                  displayValue={
                    rawTrend.ci
                      ? `[${rawTrend.ci.lower.toFixed(2)}, ${rawTrend.ci.upper.toFixed(2)}]`
                      : "[value]"
                  }
                  unit={rawTrend.slope_unit}
                  spokenValue={formatSpokenConfidenceInterval(rawTrend.ci, rawTrend.slope_unit)}
                  method="Non-parametric Sen's slope 95% confidence interval"
                  state="success"
                  definition="Two-sided 95% confidence interval (CI) around the Theil–Sen median slope estimate. Intervals spanning zero indicate high directional uncertainty."
                  detail={
                    rawTrend.breakpoint_2014
                      ? `2014 TRMM → GPM step check: p = ${rawTrend.breakpoint_2014.p_value.toFixed(3)}`
                      : "2014 TRMM → GPM step check: not computed"
                  }
                  isIllustrative={rawTrend.provenance.is_illustrative}
                />
              </section>

              {/* Inline Analytical Summary Cards & Dataset Details Table */}
              <AnalysisDatasetPanel
                heading="Analytical Breakdown & Dataset Details"
                description={`Derived seasonal metrics and Earth observation dataset verification lineage for ${REGION_LABELS[rawTrend.region_id]} (${rawTrend.provenance.period.start_year}–${rawTrend.provenance.period.end_year}).`}
                metrics={analyticalMetrics}
                datasets={datasetsQuery.data ?? []}
                activeDatasetId={rawTrend.provenance.dataset_id}
                isIllustrative={rawTrend.provenance.is_illustrative}
              />

              {/* Extremes Section: ExtremeIndexChart only when extremes exist; otherwise exact daily-data notice */}
              {rawTrend.extremes && rawTrend.extremes.length > 0 ? (
                <ExtremeIndexChart
                  title="Daily Extreme Precipitation Indices (Rx1day, R95p, SDII, CDD)"
                  unit="daily index units"
                  sourceLine={`${rawTrend.provenance.dataset_name} ${rawTrend.provenance.version}, ${rawTrend.provenance.agency}`}
                  methodLine="ETCCDI daily extreme index suite evaluated per individual unit axis"
                  summary={`Daily extreme precipitation indices for ${REGION_LABELS[rawTrend.region_id]} (${rawTrend.provenance.period.start_year}–${rawTrend.provenance.period.end_year}), displayed one unit axis at a time.`}
                  extremes={rawTrend.extremes}
                  isIllustrative={rawTrend.provenance.is_illustrative}
                />
              ) : (
                <Card tone="navy" className="border border-[#5C8A94]">
                  <div
                    role="region"
                    aria-label="Daily extreme precipitation indices"
                    data-state="dataset_not_verified"
                    className="flex flex-col gap-3"
                  >
                    <h2 className="font-display text-lg font-bold text-[#F2F5F7]">
                      Daily extreme precipitation indices
                    </h2>
                    <EmptyState
                      icon={<Circle className="h-5 w-5 text-[#8FA8AF]" strokeWidth={1.75} />}
                      heading="Daily extreme indices unavailable"
                      message={EXTREMES_DAILY_PRECIP_MESSAGE}
                      actionLabel="See dataset status."
                      actionHref="/#datasets-heading"
                    />
                  </div>
                </Card>
              )}

              {/* Interpretation Card with exact template and dashed auto-generated gear tag */}
              <Card tone="cream" className="border border-[#5C8A94] bg-[#0B2228]">
                <div className="flex flex-col gap-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="font-display text-lg font-bold text-[#F2F5F7]">
                      Interpretation
                    </h2>
                    <span className="inline-flex items-center gap-1.5 rounded-[8px] border border-dashed border-[#5C8A94] bg-[#04161A] px-2.5 py-1 text-xs font-medium text-[#B5C8CE]">
                      <Settings className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                      <span>Auto-generated from data</span>
                    </span>
                  </div>

                  <p className="m-0 text-sm leading-relaxed text-[#F2F5F7]">
                    {buildTrendInterpretationTemplate(rawTrend)}
                  </p>
                </div>
              </Card>
            </div>
          )
        ) : (
          <>
            <StateView
              state={uiState}
              errorCode={
                trendQuery.error instanceof ApiError
                  ? trendQuery.error.detail.code
                  : uiState === "dataset_not_verified"
                    ? "DATASET_NOT_VERIFIED"
                    : "INTERNAL"
              }
              retryable={
                trendQuery.error instanceof ApiError ? trendQuery.error.detail.retryable : true
              }
              onRetry={() => void trendQuery.refetch()}
              nextActionHref={uiState === "dataset_not_verified" ? "/#datasets-heading" : undefined}
              onNextAction={
                uiState === "dataset_not_verified"
                  ? undefined
                  : () => {
                      setDraft({
                        variable: "precipitation",
                        regionId: "sahel",
                        startYear: ANALYSIS_PERIOD.startYear,
                        endYear: ANALYSIS_PERIOD.endYear,
                      });
                      applyButtonRef.current?.focus();
                    }
              }
            />
            <ProvenanceBar provenance={rawTrend?.provenance ?? fallbackProvenance} />
          </>
        )}
      </div>

      {/* Footer actions: View methodology modal trigger & Generate Evidence Report */}
      <div className="no-print flex flex-col gap-3 border-t border-[#3E6B75] pt-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <Button
          variant="secondary"
          size="md"
          onClick={() => setMethodologyOpen(true)}
          className="w-full sm:w-auto"
        >
          <BookOpen className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          <span>View methodology</span>
        </Button>

        <Button variant="primary" size="md" asChild className="w-full sm:w-auto">
          <Link to="/report">
            <span>Generate Evidence Report</span>
            <ArrowRight className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          </Link>
        </Button>
      </div>

      {/* Trend Explorer Methodology Modal */}
      <Modal
        open={methodologyOpen}
        onOpenChange={setMethodologyOpen}
        title="Trend Explorer methodology"
        description="Statistical workflow, autocorrelation treatment, and scientific boundaries applied to 1998–2025 precipitation series."
      >
        <div className="flex flex-col gap-4 text-sm leading-relaxed text-[#B5C8CE]">
          <section className="flex flex-col gap-1">
            <h3 className="font-display text-base font-bold text-[#F2F5F7]">
              Seasonal aggregation (JJAS: June–September)
            </h3>
            <p className="m-0">
              Precipitation is aggregated across the core West African monsoon season (June through
              September, 1998–2025) over the provisional Sahel study area (10°N–20°N, 18°W–20°E) or
              equal-longitude subregions. Missing seasons remain explicit gaps and are never
              interpolated.
            </p>
          </section>

          <section className="flex flex-col gap-1">
            <h3 className="font-display text-base font-bold text-[#F2F5F7]">
              Modified Mann–Kendall (MK) &amp; Sen&apos;s slope
            </h3>
            <p className="m-0">
              Monotonic tendencies are quantified with the non-parametric Theil–Sen median slope and
              two-sided 95% confidence interval (CI). Statistical significance is evaluated using the
              Hamed &amp; Rao (1998) Modified Mann–Kendall variance correction for serial
              autocorrelation. A non-significant test result is a valid finding and does not prove
              absence of change.
            </p>
          </section>

          <section className="flex flex-col gap-1">
            <h3 className="font-display text-base font-bold text-[#F2F5F7]">
              Sensor transition &amp; verification limits
            </h3>
            <p className="m-0">
              The 2014 transition from TRMM to GPM IMERG is marked explicitly whenever a breakpoint
              check is available. Daily extreme precipitation indices (Rx1day, R95p, SDII, CDD) are
              computed only when verified daily precipitation records are present.
            </p>
          </section>
        </div>
      </Modal>
    </div>
  );
}
