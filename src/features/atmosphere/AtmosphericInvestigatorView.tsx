import { useQuery } from "@tanstack/react-query";
import {
  AlertTriangle,
  ArrowRight,
  Circle,
  FolderOpen,
  Info,
  Loader2,
  Minus,
  Satellite,
  Settings,
} from "lucide-react";
import { useCallback, useId, useMemo, useRef } from "react";
import { Link, useLocation } from "react-router";
import { EarthcareProfileChart, EvidenceSeriesChart } from "@/charts";
import {
  AnalysisDatasetPanel,
  type AnalyticalSummaryMetric,
  ConfidencePill,
  EmptyState,
  ErrorState,
  Expander,
  IllustrativeTag,
  ProvenanceBar,
  StaleBanner,
} from "@/components/domain";
import {
  AtmosphereCrossSectionIllustration,
  ConvectionIllustration,
  DustIllustration,
  MoistureIllustration,
} from "@/components/icons/MissionIllustrations";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { MechanismEvidenceChip } from "@/components/ui/Chip";
import { SkeletonLoader } from "@/components/ui/SkeletonLoader";
import { InPageTabs } from "@/components/ui/Tabs";
import { WorkspaceControlBar } from "@/features/workspace/WorkspaceControlBar";
import { useAppliedParams } from "@/hooks/useAppliedParams";
import {
  ANALYSIS_PERIOD,
  MECHANISM_TABS,
  REGION_LABELS,
  SUBREGION_CAVEAT,
  TAB_LABELS,
  type MechanismSlug,
} from "@/lib/constants";
import { formatContextSummary } from "@/lib/utils";
import {
  computeEvidenceAnalysis,
  fetchDatasets,
  fetchEarthcareProfile,
  fetchMechanisms,
} from "@/services/api/endpoints";
import { ApiError, mapErrorToUiState, type UiRequestState } from "@/services/api/errors";
import { useInvestigationStore } from "@/stores/investigationStore";
import {
  ATMOSPHERE_INTERPRETATION_TEXT,
  buildAppliedAnalysisId,
  EARTHCARE_NO_DATA_TEXT,
  EARTHCARE_NOT_VERIFIED_TEXT,
  EARTHCARE_WARNING_TEXT,
  EVIDENCE_NON_SIGNIFICANT_TEXT,
  formatContradictoryEvidence,
  formatOverpassLocation,
  formatOverpassMetric,
  formatRainfallComparisonLine,
  formatSupportingObservationLine,
} from "./atmosphereFormatting";

function MechanismIcon({ slug }: { slug: MechanismSlug }) {
  if (slug === "moisture") return <MoistureIllustration className="h-14 w-24 shrink-0" />;
  if (slug === "convection") return <ConvectionIllustration className="h-14 w-24 shrink-0" />;
  return <DustIllustration className="h-14 w-24 shrink-0" />;
}

function ObservationsLoadingSkeleton({ heading }: { heading?: string }) {
  return (
    <Card tone="navy" className="border border-[#3E6B75]" aria-busy="true">
      <div role="status" aria-live="polite" className="mb-4 flex items-center gap-2 text-sm font-semibold text-[#F2F5F7]">
        <Loader2
          className="es-apply-spinner h-4 w-4 shrink-0 text-[#00B8FF]"
          strokeWidth={1.75}
          aria-hidden="true"
        />
        <span>Calculating supporting observations…</span>
      </div>
      {heading && <p className="mb-3 text-xs text-[#8FA8AF]">{heading}</p>}
      <SkeletonLoader hideLabel />
    </Card>
  );
}

export function AtmosphericInvestigatorView() {
  const location = useLocation();
  const { applied, mech, isStale, applyDraft, setMechanism } = useAppliedParams();
  const draft = useInvestigationStore((s) => s.draft);
  const setDraft = useInvestigationStore((s) => s.setDraft);
  const activeAnalysisId = useInvestigationStore((s) => s.activeAnalysisId);
  const computedTrendIds = useInvestigationStore((s) => s.computedTrendIds);
  const hasComputedTrend = useInvestigationStore((s) => s.hasComputedTrend);

  const applyButtonRef = useRef<HTMLButtonElement | null>(null);
  const resultsRef = useRef<HTMLDivElement | null>(null);
  const cardHeadingId = useId();
  const earthcareHeadingId = useId();
  const interpretationHeadingId = useId();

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

  const appliedAnalysisId = buildAppliedAnalysisId(
    applied.regionId,
    applied.startYear,
    applied.endYear
  );

  // Trend dependency check for the currently applied analysis ID
  const hasTrendForApplied =
    hasComputedTrend &&
    (computedTrendIds.includes(appliedAnalysisId) || activeAnalysisId === appliedAnalysisId);

  const mechanismsQuery = useQuery({
    queryKey: ["mechanisms", "inv-sahel-jjas-1998-2025"],
    queryFn: () => fetchMechanisms("inv-sahel-jjas-1998-2025"),
  });

  const evidenceQuery = useQuery({
    queryKey: [
      "evidence",
      appliedAnalysisId,
      mech,
      applied.variable,
      applied.regionId,
      applied.startYear,
      applied.endYear,
    ],
    queryFn: () => computeEvidenceAnalysis(appliedAnalysisId, mech),
  });

  const earthcareQuery = useQuery({
    queryKey: ["earthcare", appliedAnalysisId],
    queryFn: () => fetchEarthcareProfile(appliedAnalysisId),
  });

  const datasetsQuery = useQuery({
    queryKey: ["datasets"],
    queryFn: fetchDatasets,
  });

  const handleApplyAnalysis = useCallback(() => {
    if (isStale) {
      applyDraft();
    } else {
      void evidenceQuery.refetch();
      void earthcareQuery.refetch();
    }
    scrollToResults();
  }, [applyDraft, earthcareQuery, evidenceQuery, isStale, scrollToResults]);

  // Strictly scope to the 3 MVP mechanisms (Moisture, Convection, Dust); never render soil moisture / NDVI / surface energy.
  const mvpMechanisms = useMemo(
    () =>
      (mechanismsQuery.data ?? []).filter(
        (m) =>
          m.in_mvp &&
          (m.slug === "moisture" || m.slug === "convection" || m.slug === "dust")
      ),
    [mechanismsQuery.data]
  );

  const activeMechMeta = mvpMechanisms.find((m) => m.slug === mech);
  const evidence = evidenceQuery.data;

  const evidenceUiState: UiRequestState = evidenceQuery.isLoading
    ? "loading"
    : evidenceQuery.isError
      ? mapErrorToUiState(evidenceQuery.error)
      : !evidence
        ? "no_data"
        : evidence.observation_trend?.significant === false
          ? "non_significant"
          : "success";

  const earthcare = earthcareQuery.data;
  const earthcareUiState: UiRequestState = earthcareQuery.isLoading
    ? "loading"
    : earthcareQuery.isError
      ? mapErrorToUiState(earthcareQuery.error)
      : !earthcare
        ? "no_data"
        : earthcare.provenance.status === "candidate"
          ? "dataset_not_verified"
          : "success";

  const hasExistingResults =
    evidenceUiState === "success" ||
    evidenceUiState === "non_significant" ||
    earthcareUiState === "success";

  const mergedLimitations = useMemo(() => {
    const combined = [
      ...(activeMechMeta?.limitations ?? []),
      ...(evidence?.limitations ?? []),
    ];
    return Array.from(new Set(combined));
  }, [activeMechMeta?.limitations, evidence?.limitations]);

  const supportingLine = formatSupportingObservationLine(activeMechMeta, evidence);
  const rainfallComparisonLine = formatRainfallComparisonLine(evidence, hasTrendForApplied);
  const contradictoryText = formatContradictoryEvidence(
    activeMechMeta,
    evidence,
    hasTrendForApplied
  );

  const reportSearchParams = new URLSearchParams(location.search);
  reportSearchParams.delete("mech");
  const reportSearch = reportSearchParams.toString() ? `?${reportSearchParams.toString()}` : "";

  const trendSearch = reportSearch;

  const earthcareFigureAriaLabel = earthcare
    ? `${earthcare.variable} vertical profile on ${earthcare.overpass?.date ?? "2024–2025"} over ${formatOverpassLocation(earthcare.overpass)} (${earthcare.unit}).`
    : undefined;

  return (
    <div className="flex flex-col gap-6">
      {/* Page Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-[32px] font-bold leading-tight text-[#F2F5F7]">
            {TAB_LABELS.atmosphere}
          </h1>
          <p className="mt-1 text-base text-[#B5C8CE]">
            Investigate the atmospheric conditions associated with observed environmental changes.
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

      {/* Shared Sticky Workspace Control Bar */}
      <WorkspaceControlBar
        draft={draft}
        onDraftChange={setDraft}
        onApply={handleApplyAnalysis}
        isStale={isStale}
        hasExistingResults={hasExistingResults}
        isLoading={evidenceQuery.isFetching || earthcareQuery.isFetching}
        loadingText="Calculating analysis…"
        idPrefix="atmosphere"
        applyButtonId="atmosphere-apply-button"
        applyButtonRef={applyButtonRef}
      />

      {/* Stale Banner focuses Apply Analysis button; results dim to 70% */}
      {isStale && <StaleBanner applyButtonRef={applyButtonRef} />}

      {/* Trend Dependency Note (cards still render; Comparison with rainfall reads "Not yet computed.") */}
      {!hasTrendForApplied && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-[#FFD166] bg-[#0B2228] px-4 py-3 text-sm text-[#F2F5F7]"
        >
          <div className="flex items-start gap-2.5">
            <AlertTriangle
              className="mt-0.5 h-4 w-4 shrink-0 text-[#FFD166]"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <span>Run Trend Explorer first to compare with rainfall.</span>
          </div>
          <Link
            to={`/workspace/trend${trendSearch}`}
            className="inline-flex min-h-[44px] min-w-[44px] items-center rounded-[8px] px-2.5 py-2 text-xs font-semibold text-[#00B8FF] hover:underline focus-visible:outline-2 focus-visible:outline-[#00B8FF] focus-visible:outline-offset-2 whitespace-nowrap"
          >
            Open Trend Explorer
          </Link>
        </div>
      )}

      {/* Sub-tabs: Moisture, Convection, Dust (?mech= query param; never marks results stale) */}
      <InPageTabs
        ariaLabel="Candidate atmospheric mechanisms"
        idPrefix="atmosphere-mech"
        value={mech}
        onValueChange={setMechanism}
        items={MECHANISM_TABS.map((tab) => ({
          value: tab.slug,
          label: tab.shortLabel,
          description: tab.label,
        }))}
      />

      {/* Results container (dimmed to 70% while draft differs from applied URL) */}
      <div
        id="analysis-results"
        ref={resultsRef}
        className={`scroll-mt-32 ${isStale ? "es-stale-dim flex flex-col gap-6" : "flex flex-col gap-6"}`}
      >
        {/* 1. Mechanism Evidence Card (7-state gated) */}
        <div
          role="tabpanel"
          id={`atmosphere-mech-panel-${mech}`}
          aria-labelledby={`atmosphere-mech-tab-${mech}`}
        >
          {evidenceUiState === "loading" ? (
            <ObservationsLoadingSkeleton heading="Loading mechanism evidence card" />
          ) : evidenceUiState === "no_data" ? (
            <EmptyState
              icon={<FolderOpen className="h-5 w-5 text-[#B5C8CE]" strokeWidth={1.75} />}
              heading="No verified data for this mechanism and period."
              message="Select another period or region in the control bar to check available supporting observations."
            />
          ) : evidenceUiState === "dataset_not_verified" ? (
            <EmptyState
              icon={<Circle className="h-5 w-5 text-[#8FA8AF]" strokeWidth={1.75} />}
              heading="This dataset has not yet been verified."
              message="Supporting evidence calculations remain disabled until verification is completed."
              actionLabel="See dataset status."
              actionHref="/"
            />
          ) : evidenceUiState === "insufficient_observations" ? (
            <EmptyState
              icon={<Info className="h-5 w-5 text-[#FFD166]" strokeWidth={1.75} />}
              heading="Too few valid observations for this evidence card."
              message="Choose a longer analysis period or the full Sahel study area to evaluate this mechanism."
            />
          ) : evidenceUiState === "error" ? (
            <ErrorState
              heading="This evidence card could not be completed. See details."
              code={
                evidenceQuery.error instanceof ApiError
                  ? evidenceQuery.error.detail.code
                  : "INTERNAL"
              }
              retryable={
                evidenceQuery.error instanceof ApiError
                  ? evidenceQuery.error.detail.retryable
                  : true
              }
              onRetry={() => void evidenceQuery.refetch()}
            />
          ) : evidence ? (
            <section
              key={mech}
              aria-labelledby={cardHeadingId}
              className="es-result-fade rounded-[12px] border border-[#5C8A94] bg-[#0B2228] p-5 flex flex-col gap-5"
            >
              {/* Card Header: Illustration + h2 + API ConfidencePill (directly below title on mobile) */}
              <div className="flex flex-col gap-3 border-b border-[#3E6B75] pb-4 md:flex-row md:items-start md:justify-between md:gap-4">
                <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-start sm:gap-4">
                  <div className="w-fit shrink-0 rounded-[8px] border border-[#3E6B75] bg-[#04161A] p-2">
                    <MechanismIcon slug={mech} />
                  </div>
                  <div className="min-w-0">
                    <h2
                      id={cardHeadingId}
                      className="font-display text-2xl font-bold leading-snug text-[#F2F5F7]"
                    >
                      {activeMechMeta?.name ??
                        MECHANISM_TABS.find((t) => t.slug === mech)?.label}
                    </h2>
                    {/* ConfidencePill sits directly beneath title on mobile */}
                    <div className="mt-2 flex flex-wrap items-center gap-2 md:hidden">
                      {activeMechMeta && (
                        <ConfidencePill confidence={activeMechMeta.confidence} withTooltip />
                      )}
                      <MechanismEvidenceChip status={evidence.evidence_status} />
                      {evidence.provenance.is_illustrative && <IllustrativeTag uppercase />}
                    </div>
                    <p className="mt-2 text-sm text-[#B5C8CE] md:mt-1">
                      {activeMechMeta?.description ?? evidence.summary}
                    </p>
                  </div>
                </div>

                <div className="hidden shrink-0 flex-wrap items-center gap-2 md:flex">
                  {activeMechMeta && (
                    <ConfidencePill confidence={activeMechMeta.confidence} withTooltip />
                  )}
                  <MechanismEvidenceChip status={evidence.evidence_status} />
                  {evidence.provenance.is_illustrative && <IllustrativeTag uppercase />}
                </div>
              </div>

              {/* Non-significant supporting observation notice */}
              {evidenceUiState === "non_significant" && (
                <div
                  role="status"
                  className="flex items-start gap-3 rounded-[12px] border border-[#5C8A94] bg-[#04161A] px-4 py-3 text-sm text-[#F2F5F7]"
                >
                  <Minus
                    className="mt-0.5 h-5 w-5 shrink-0 text-[#F2F5F7]"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  <p className="font-semibold text-[#F2F5F7]">{EVIDENCE_NON_SIGNIFICANT_TEXT}</p>
                </div>
              )}

              {/* Interactive Atmospheric Co-Variability Bar + Line Chart (when verified seasonal series is present) */}
              {evidence.series && evidence.series.length > 0 && (
                <EvidenceSeriesChart
                  title={`${evidence.variable} vs JJAS precipitation (${applied.startYear}–${applied.endYear})`}
                  unit={evidence.unit}
                  sourceLine={`${evidence.provenance.dataset_name} ${evidence.provenance.version}, ${evidence.provenance.agency}`}
                  methodLine={evidence.provenance.method}
                  summary={
                    evidence.summary ??
                    `${evidence.variable} seasonal series across ${REGION_LABELS[applied.regionId]} (${applied.startYear}–${applied.endYear}) paired with JJAS seasonal precipitation.`
                  }
                  evidence={evidence}
                />
              )}

              {/* Five Required Sections (h3 labels in exact order) */}
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {/* 1. Proposed mechanism */}
                <div className="rounded-[8px] border border-[#3E6B75] bg-[#04161A] p-4">
                  <h3 className="font-display text-base font-bold text-[#F2F5F7]">
                    Proposed mechanism
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#B5C8CE]">
                    {activeMechMeta?.proposed_mechanism ?? activeMechMeta?.description}
                  </p>
                </div>

                {/* 2. Supporting observations */}
                <div className="rounded-[8px] border border-[#3E6B75] bg-[#04161A] p-4">
                  <h3 className="font-display text-base font-bold text-[#F2F5F7]">
                    Supporting observations
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#F2F5F7] tabular-nums">
                    {supportingLine}
                  </p>
                  <dl className="mt-3 grid grid-cols-1 gap-2 border-t border-[#3E6B75] pt-3 text-xs sm:grid-cols-2">
                    <div>
                      <dt className="font-semibold text-[#8FA8AF]">Comparison with rainfall</dt>
                      <dd className="mt-0.5 font-semibold text-[#F2F5F7] tabular-nums">
                        {rainfallComparisonLine}
                      </dd>
                    </div>
                    <div>
                      <dt className="font-semibold text-[#8FA8AF]">Evidence status</dt>
                      <dd className="mt-1">
                        <MechanismEvidenceChip status={evidence.evidence_status} />
                      </dd>
                    </div>
                  </dl>
                </div>

                {/* 3. Contradictory evidence */}
                <div className="rounded-[8px] border border-[#3E6B75] bg-[#04161A] p-4">
                  <h3 className="font-display text-base font-bold text-[#F2F5F7]">
                    Contradictory evidence
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#B5C8CE]">
                    {contradictoryText}
                  </p>
                </div>

                {/* 4. Limitations */}
                <div className="rounded-[8px] border border-[#3E6B75] bg-[#04161A] p-4">
                  <h3 className="font-display text-base font-bold text-[#F2F5F7]">
                    Limitations
                  </h3>
                  <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-[#B5C8CE]">
                    {mergedLimitations.map((lim) => (
                      <li key={lim}>{lim}</li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* 5. Confidence label */}
              <div className="rounded-[8px] border border-[#3E6B75] bg-[#04161A] p-4">
                <h3 className="font-display text-base font-bold text-[#F2F5F7]">
                  Confidence label
                </h3>
                <div className="mt-2 flex flex-wrap items-center gap-3">
                  {activeMechMeta && (
                    <ConfidencePill confidence={activeMechMeta.confidence} withTooltip />
                  )}
                  <p className="text-sm text-[#B5C8CE]">
                    Confidence follows the documented evidence rubric.
                  </p>
                  {activeMechMeta?.confidence === "inconclusive" && (
                    <span className="text-sm font-semibold text-[#F2F5F7]">
                      Inconclusive, pending rubric
                    </span>
                  )}
                </div>
              </div>

              {/* Collapsible Scientific Details Expander */}
              <Expander title="Scientific details">
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div>
                    <p className="text-xs font-semibold text-[#8FA8AF]">Expected observations</p>
                    <ul className="mt-1.5 list-disc space-y-1 pl-5 text-xs leading-relaxed text-[#B5C8CE]">
                      {(activeMechMeta?.expected_observations ?? []).map((obs) => (
                        <li key={obs}>{obs}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-[#8FA8AF]">Alternative explanations</p>
                    <ul className="mt-1.5 list-disc space-y-1 pl-5 text-xs leading-relaxed text-[#B5C8CE]">
                      {(activeMechMeta?.alternative_explanations ?? []).map((alt) => (
                        <li key={alt}>{alt}</li>
                      ))}
                    </ul>
                  </div>
                </div>
                {activeMechMeta && activeMechMeta.references.length > 0 && (
                  <div className="mt-3 border-t border-[#3E6B75] pt-3">
                    <p className="text-xs font-semibold text-[#8FA8AF]">References</p>
                    <ul className="mt-1 list-disc space-y-1 pl-5 text-xs text-[#B5C8CE]">
                      {activeMechMeta.references.map((ref) => (
                        <li key={ref.label}>{ref.label}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </Expander>

              {/* Inline Analytical Metrics & Linked Dataset Lineage */}
              <AnalysisDatasetPanel
                heading="Supporting Observation Metrics & Dataset Details"
                description={`Statistical association metrics and linked dataset record for ${activeMechMeta?.name ?? mech} over ${REGION_LABELS[applied.regionId]}.`}
                metrics={((): AnalyticalSummaryMetric[] => {
                  const obs = evidence.observation_trend;
                  const comp = evidence.comparison;
                  return [
                    {
                      label: "Observation trend",
                      value:
                        obs && obs.value !== null
                          ? `${obs.value >= 0 ? "+" : "−"}${Math.abs(obs.value).toFixed(2)}`
                          : "[value]",
                      unit: obs ? `${obs.unit} ${obs.per_label}` : evidence.unit,
                      note: obs?.dataset_short ?? evidence.provenance.dataset_name,
                    },
                    {
                      label: "Spearman correlation (ρ)",
                      value:
                        hasTrendForApplied && comp.relationship !== null
                          ? comp.relationship.toFixed(2)
                          : "—",
                      note: hasTrendForApplied
                        ? comp.statistic_p !== null
                          ? `Two-sided p = ${comp.statistic_p.toFixed(4)}`
                          : "Association p-value pending"
                        : "Run Trend Explorer first",
                    },
                    {
                      label: "Overlap period",
                      value: comp.overlap
                        ? `${comp.overlap.start}–${comp.overlap.end}`
                        : "—",
                      unit: comp.overlap ? "JJAS" : undefined,
                      note:
                        evidence.series && evidence.series.length > 0
                          ? `${evidence.series.length} paired seasons plotted`
                          : "No verified seasonal series yet",
                    },
                    {
                      label: "Dataset verification",
                      value:
                        evidence.provenance.status.charAt(0).toUpperCase() +
                        evidence.provenance.status.slice(1),
                      note: `${evidence.provenance.dataset_name} ${evidence.provenance.version}`,
                    },
                  ];
                })()}
                datasets={(datasetsQuery.data ?? []).filter(
                  (d) => d.id === evidence.dataset_id || d.id === "gpm-imerg"
                )}
                activeDatasetId={evidence.dataset_id}
                isIllustrative={evidence.provenance.is_illustrative}
              />

              {/* Provenance Bar */}
              <ProvenanceBar provenance={evidence.provenance} />
            </section>
          ) : null}
        </div>

        {/* 2. EarthCARE Overpass Block (below sub-tabs, always visible) */}
        <section
          aria-labelledby={earthcareHeadingId}
          className="rounded-[12px] border border-[#5C8A94] bg-[#0B2228] p-5 flex flex-col gap-4"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <Satellite
                className="mt-1 h-5 w-5 shrink-0 text-[#00B8FF]"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <div>
                <h2
                  id={earthcareHeadingId}
                  className="font-display text-2xl font-bold leading-snug text-[#F2F5F7]"
                >
                  EarthCARE overpass (present-day case study)
                </h2>
                <p className="mt-1 text-sm text-[#B5C8CE]">
                  ESA/JAXA EarthCARE CPR / ATLID vertical cloud and aerosol profile snapshot.
                </p>
              </div>
            </div>
          </div>

          {/* Permanent Warning Callout ABOVE the figure (gold #FFD166, triangle icon, role="note", visible "Warning") */}
          <div
            role="note"
            className="flex items-start gap-2.5 rounded-[8px] border border-[#FFD166] bg-[#04161A] px-4 py-3 text-sm leading-relaxed text-[#FFD166]"
          >
            <AlertTriangle
              className="mt-0.5 h-4 w-4 shrink-0 text-[#FFD166]"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <p>
              <strong className="font-bold text-[#FFD166]">Warning:</strong>{" "}
              <span className="text-[#F2F5F7]">{EARTHCARE_WARNING_TEXT}</span>
            </p>
          </div>

          {/* Figure Area + Integrated Atmosphere Cross-Section Illustration */}
          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <AtmosphereCrossSectionIllustration className="h-48 w-full rounded-[12px] border border-[#3E6B75] bg-[#04161A] p-2" />
            </div>

            <div className="lg:col-span-8">
              {earthcareUiState === "loading" ? (
                <ObservationsLoadingSkeleton heading="Loading EarthCARE overpass profile" />
              ) : earthcareUiState === "dataset_not_verified" ? (
                <div
                  role="status"
                  className="flex items-start gap-3 rounded-[12px] border border-[#5C8A94] bg-[#04161A] p-4 text-sm text-[#F2F5F7]"
                >
                  <Circle
                    className="mt-0.5 h-5 w-5 shrink-0 text-[#8FA8AF]"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  <p>{EARTHCARE_NOT_VERIFIED_TEXT}</p>
                </div>
              ) : earthcareUiState === "no_data" ? (
                <div
                  role="status"
                  className="flex items-start gap-3 rounded-[12px] border border-[#5C8A94] bg-[#04161A] p-4 text-sm text-[#F2F5F7]"
                >
                  <FolderOpen
                    className="mt-0.5 h-5 w-5 shrink-0 text-[#B5C8CE]"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  <p>{EARTHCARE_NO_DATA_TEXT}</p>
                </div>
              ) : earthcareUiState === "insufficient_observations" ? (
                <EmptyState
                  headingLevel="h3"
                  icon={<Info className="h-5 w-5 text-[#FFD166]" strokeWidth={1.75} />}
                  heading="Too few valid observations for this evidence card."
                  message="Additional valid overpass curtains are required for this selection."
                />
              ) : earthcareUiState === "error" ? (
                <ErrorState
                  headingLevel="h3"
                  heading="This evidence card could not be completed. See details."
                  code={
                    earthcareQuery.error instanceof ApiError
                      ? earthcareQuery.error.detail.code
                      : "INTERNAL"
                  }
                  retryable={
                    earthcareQuery.error instanceof ApiError
                      ? earthcareQuery.error.detail.retryable
                      : true
                  }
                  onRetry={() => void earthcareQuery.refetch()}
                />
              ) : earthcare ? (
                <EarthcareProfileChart
                  title="ESA/JAXA EarthCARE 355 nm Vertical Profile"
                  unit={earthcare.unit}
                  sourceLine="ESA/JAXA EarthCARE CPR / ATLID"
                  methodLine={earthcare.provenance.method}
                  summary={
                    earthcare.summary ??
                    "Present-day 2024–2025 ESA/JAXA EarthCARE vertical profile across 1 to 12 km altitude."
                  }
                  figureAriaLabel={earthcareFigureAriaLabel}
                  evidence={earthcare}
                />
              ) : null}
            </div>
          </div>

          {/* EarthCARE Metadata <dl> (shown when overpass data succeeds) */}
          {earthcareUiState === "success" && earthcare && (
            <>
              <dl className="grid grid-cols-1 gap-3 rounded-[8px] border border-[#3E6B75] bg-[#04161A] p-4 text-xs sm:grid-cols-2 lg:grid-cols-5">
                <div>
                  <dt className="font-semibold text-[#8FA8AF]">Date</dt>
                  <dd className="mt-0.5 font-semibold text-[#F2F5F7] tabular-nums">
                    {earthcare.overpass?.date ?? "[date]"}
                  </dd>
                </div>
                <div>
                  <dt className="font-semibold text-[#8FA8AF]">Location</dt>
                  <dd className="mt-0.5 font-semibold text-[#F2F5F7] tabular-nums">
                    {formatOverpassLocation(earthcare.overpass)}
                  </dd>
                </div>
                <div>
                  <dt className="font-semibold text-[#8FA8AF]">Echo-top height</dt>
                  <dd className="mt-0.5 font-semibold text-[#F2F5F7] tabular-nums">
                    {formatOverpassMetric(
                      earthcare.overpass?.echo_top_km,
                      earthcare.overpass?.echo_top_unit,
                      "km"
                    )}
                  </dd>
                </div>
                <div>
                  <dt className="font-semibold text-[#8FA8AF]">Doppler velocity</dt>
                  <dd className="mt-0.5 font-semibold text-[#F2F5F7] tabular-nums">
                    {formatOverpassMetric(
                      earthcare.overpass?.doppler_velocity_ms,
                      earthcare.overpass?.doppler_velocity_unit,
                      "m/s"
                    )}
                  </dd>
                </div>
                <div>
                  <dt className="font-semibold text-[#8FA8AF]">Dust layer</dt>
                  <dd className="mt-0.5 font-semibold text-[#F2F5F7] tabular-nums">
                    {formatOverpassMetric(
                      earthcare.overpass?.dust_layer_km,
                      earthcare.overpass?.dust_layer_unit,
                      "km"
                    )}
                  </dd>
                </div>
              </dl>

              <ProvenanceBar provenance={earthcare.provenance} />
            </>
          )}
        </section>

        {/* 3. Interpretation Card (auto-generated tag, gear icon, dashed border) */}
        <section
          aria-labelledby={interpretationHeadingId}
          className="rounded-[12px] border border-dashed border-[#5C8A94] bg-[#0B2228] p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2
              id={interpretationHeadingId}
              className="font-display text-lg font-bold text-[#F2F5F7]"
            >
              Interpretation
            </h2>
            <span className="inline-flex items-center gap-1.5 rounded-[8px] border border-dashed border-[#5C8A94] bg-[#04161A] px-2.5 py-1 text-xs font-semibold text-[#B5C8CE]">
              <Settings className="h-3.5 w-3.5 text-[#00B8FF]" strokeWidth={1.75} aria-hidden="true" />
              <span>Auto-generated</span>
            </span>
          </div>
          <p className="mt-2 text-sm leading-relaxed text-[#F2F5F7]">
            {ATMOSPHERE_INTERPRETATION_TEXT}
          </p>
        </section>
      </div>

      {/* Footer Actions: Generate Evidence Report -> /report (no "Add to report" control) */}
      <div className="no-print flex flex-wrap items-center justify-end gap-3 border-t border-[#3E6B75] pt-4">
        <Button variant="primary" size="md" asChild className="w-full sm:w-auto">
          <Link to="/report">
            <span>Generate Evidence Report</span>
            <ArrowRight className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          </Link>
        </Button>
      </div>
    </div>
  );
}
