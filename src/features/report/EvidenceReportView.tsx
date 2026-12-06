import { useQuery } from "@tanstack/react-query";
import {
  AlertOctagon,
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Circle,
  Clock,
  Copy,
  Download,
  FileWarning,
  Info,
  Minus,
  Printer,
  Satellite,
  Settings,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router";
import { EarthcareProfileChart, TimeSeriesChart } from "@/charts";
import {
  ConfidencePill,
  EmptyState,
  ErrorState,
  IllustrativeTag,
  LoadingState,
  ProvenanceBar,
  StatusBadge,
} from "@/components/domain";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Tooltip } from "@/components/ui/Tooltip";
import {
  formatContradictoryEvidence,
  formatOverpassLocation,
  formatOverpassMetric,
  formatRainfallComparisonLine,
  formatSupportingObservationLine,
} from "@/features/atmosphere/atmosphereFormatting";
import {
  buildRegionalInterpretation,
  buildRegionalRows,
  formatRegionalDirection,
  formatSignedSlope,
} from "@/features/regional/regionalFormatting";
import {
  buildExecutiveSummaryCopyText,
  buildProcessedTrendCsv,
  buildStrongestVerifiedFinding,
  collectDatasetLimitations,
  EARTHCARE_REPORT_WARNING,
  FIXED_SCIENTIFIC_LIMITATIONS,
  formatDatasetTableRow,
  formatReportSubtitle,
  formatReportTimestamp,
  getMissingReportSections,
  REPORT_RESEARCH_QUESTION,
} from "@/features/report/reportFormatting";
import {
  buildTrendChartSummary,
  buildTrendUnitLine,
  formatDirectionLabel,
  isDatasetVerifiedStatus,
} from "@/features/trend/trendFormatting";
import {
  REGION_LABELS,
  SUBREGION_CAVEAT,
  SUBREGION_IDS,
  type MechanismSlug,
} from "@/lib/constants";
import { getVariableLabel } from "@/lib/utils";
import { RegionalComparisonMap, type RegionalSubregionStatus, type SubregionId } from "@/maps";
import { fetchEvidenceReport } from "@/services/api/endpoints";
import { ApiError, mapErrorToUiState } from "@/services/api/errors";
import { useInvestigationStore } from "@/stores/investigationStore";
import type { EvidenceResult, MechanismAssessment, TrendDirection } from "@/types/api";

// JSON and PNG exports from the Document C spec are deferred and intentionally not built.

const MVP_MECHANISM_ORDER: readonly MechanismSlug[] = ["moisture", "convection", "dust"];

function DirectionIndicator({ direction }: { direction: TrendDirection }) {
  const label = formatDirectionLabel(direction);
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

function RegionalStatusBadge({
  status,
  label,
}: {
  status: RegionalSubregionStatus;
  label: string;
}) {
  if (status === "computed") {
    return (
      <span className="inline-flex items-center gap-1 rounded-[6px] border border-[#2DFFD0] bg-[#04161A] px-2 py-0.5 text-xs font-semibold text-[#2DFFD0]">
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
        <span>{label}</span>
      </span>
    );
  }
  if (status === "dataset_not_verified") {
    return (
      <span className="inline-flex items-center gap-1 rounded-[6px] border border-[#FFD166] bg-[#04161A] px-2 py-0.5 text-xs font-semibold text-[#FFD166]">
        <AlertTriangle className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
        <span>{label}</span>
      </span>
    );
  }
  if (status === "insufficient_observations") {
    return (
      <span className="inline-flex items-center gap-1 rounded-[6px] border border-[#FF7A59] bg-[#04161A] px-2 py-0.5 text-xs font-semibold text-[#FF7A59]">
        <AlertOctagon className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
        <span>{label}</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-[6px] border border-[#5C8A94] bg-[#04161A] px-2 py-0.5 text-xs font-semibold text-[#B5C8CE]">
      <Clock className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}

function ReportEvidenceCard({
  mechanism,
  evidence,
  hasVerifiedTrend,
}: {
  mechanism: MechanismAssessment;
  evidence: EvidenceResult | undefined;
  hasVerifiedTrend: boolean;
}) {
  const isEvidenceVerified = evidence ? isDatasetVerifiedStatus(evidence.provenance.status) : false;
  const supportingLine = formatSupportingObservationLine(mechanism, evidence);
  const comparisonLine = formatRainfallComparisonLine(evidence, hasVerifiedTrend);
  const contradictoryLine = formatContradictoryEvidence(mechanism, evidence, hasVerifiedTrend);
  const mergedLimitations = Array.from(
    new Set([...mechanism.limitations, ...(evidence?.limitations ?? [])])
  );

  return (
    <article className="print-avoid-break flex flex-col gap-4 rounded-[12px] border border-[#3E6B75] bg-[#04161A] p-5">
      <div className="flex flex-col items-start gap-2 border-b border-[#3E6B75] pb-3 md:flex-row md:items-center md:justify-between">
        <h3 className="font-display text-lg font-bold text-[#F2F5F7]">{mechanism.name}</h3>
        <ConfidencePill confidence={mechanism.confidence} />
      </div>

      <div className="grid grid-cols-1 gap-4">
        <section className="flex flex-col gap-1">
          <h4 className="font-display text-xs font-bold uppercase tracking-wider text-[#B5C8CE]">
            Proposed mechanism
          </h4>
          <p className="text-sm leading-relaxed text-[#F2F5F7]">
            {mechanism.proposed_mechanism ?? mechanism.description}
          </p>
        </section>

        <section className="flex flex-col gap-1">
          <h4 className="font-display text-xs font-bold uppercase tracking-wider text-[#B5C8CE]">
            Supporting observations
          </h4>
          {evidence && !isEvidenceVerified ? (
            <p className="flex items-center gap-2 text-sm text-[#FFD166]">
              <Circle className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span>This dataset has not yet been verified.</span>
            </p>
          ) : (
            <div className="flex flex-col gap-1 text-sm text-[#F2F5F7]">
              <p className="tabular-nums">
                {supportingLine}{" "}
                {evidence?.provenance.is_illustrative && <IllustrativeTag />}
              </p>
              <p className="text-xs text-[#B5C8CE] tabular-nums">
                Comparison with rainfall: {comparisonLine}
              </p>
            </div>
          )}
        </section>

        <section className="flex flex-col gap-1">
          <h4 className="font-display text-xs font-bold uppercase tracking-wider text-[#B5C8CE]">
            Contradictory evidence
          </h4>
          <p className="text-sm leading-relaxed text-[#F2F5F7]">{contradictoryLine}</p>
        </section>

        <section className="flex flex-col gap-1">
          <h4 className="font-display text-xs font-bold uppercase tracking-wider text-[#B5C8CE]">
            Limitations
          </h4>
          {mergedLimitations.length > 0 ? (
            <ul className="list-disc space-y-1 pl-5 text-sm text-[#B5C8CE]">
              {mergedLimitations.map((lim) => (
                <li key={lim}>{lim}</li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-[#B5C8CE]">No additional mechanism limitations reported.</p>
          )}
        </section>

        <section className="flex flex-col gap-1.5 border-t border-[#3E6B75] pt-3">
          <h4 className="font-display text-xs font-bold uppercase tracking-wider text-[#B5C8CE]">
            Confidence label
          </h4>
          <div className="flex flex-wrap items-center gap-2.5 text-xs text-[#B5C8CE]">
            <ConfidencePill confidence={mechanism.confidence} />
            <span>Confidence follows the documented evidence rubric.</span>
            {mechanism.confidence === "inconclusive" && (
              <span className="font-semibold text-[#FFD166]">Inconclusive, pending rubric</span>
            )}
          </div>
        </section>
      </div>
    </article>
  );
}

export function EvidenceReportView() {
  const navigate = useNavigate();
  const draft = useInvestigationStore((s) => s.draft);
  const setDraft = useInvestigationStore((s) => s.setDraft);
  const activeAnalysisId = useInvestigationStore((s) => s.activeAnalysisId);
  const hasComputedTrend = useInvestigationStore((s) => s.hasComputedTrend);
  const lastRunAt = useInvestigationStore((s) => s.lastRunAt);
  const lastWorkspaceTab = useInvestigationStore((s) => s.lastWorkspaceTab);
  const lastWorkspaceSearch = useInvestigationStore((s) => s.lastWorkspaceSearch);

  const [showTrendLine, setShowTrendLine] = useState(true);
  const [pdfConfirmed, setPdfConfirmed] = useState(false);
  const [csvConfirmed, setCsvConfirmed] = useState(false);
  const [copyFeedback, setCopyFeedback] = useState<{
    status: "idle" | "copied" | "error";
    message: string;
  }>({ status: "idle", message: "" });

  const hasRunAnalysis = hasComputedTrend && Boolean(activeAnalysisId);

  const reportQuery = useQuery({
    queryKey: ["evidence-report", activeAnalysisId],
    queryFn: () => fetchEvidenceReport(activeAnalysisId),
    enabled: hasRunAnalysis,
  });

  const report = reportQuery.data;

  const backToWorkspaceHref = `${lastWorkspaceTab || "/workspace/trend"}${lastWorkspaceSearch}`;

  const datasetRows = useMemo(
    () => (report ? report.datasets.map(formatDatasetTableRow) : []),
    [report]
  );

  const verifiedCoreTrend = useMemo(() => {
    if (!report?.trend) return null;
    return isDatasetVerifiedStatus(report.trend.provenance.status) ? report.trend : null;
  }, [report]);

  const processedCsv = useMemo(
    () => buildProcessedTrendCsv(verifiedCoreTrend),
    [verifiedCoreTrend]
  );

  const missingSections = useMemo(
    () => (report ? getMissingReportSections(report) : []),
    [report]
  );

  const regionalSubregionList = useMemo<SubregionId[]>(() => {
    if (!report || report.regional.length === 0) return [];
    const present = new Set(
      report.regional
        .map((item) => item.region_id)
        .filter((id): id is SubregionId => id === "western" || id === "central" || id === "eastern")
    );
    return SUBREGION_IDS.filter((id) => present.has(id));
  }, [report]);

  const regionalSummary = useMemo(
    () =>
      buildRegionalRows(
        regionalSubregionList,
        report?.regional,
        regionalSubregionList.length > 0
      ),
    [regionalSubregionList, report?.regional]
  );

  const regionalInterpretation = useMemo(
    () => buildRegionalInterpretation(regionalSubregionList, regionalSummary.verifiedTrends),
    [regionalSubregionList, regionalSummary.verifiedTrends]
  );

  const mvpMechanisms = useMemo(() => {
    if (!report) return [];
    return MVP_MECHANISM_ORDER.map((slug) =>
      report.mechanisms.find((m) => m.slug === slug)
    ).filter((m): m is MechanismAssessment => Boolean(m));
  }, [report]);

  const earthcareEvidence = useMemo(
    () => report?.evidence.find((ev) => ev.kind === "vertical_profile") ?? null,
    [report?.evidence]
  );

  const earthcareDataset = useMemo(
    () => report?.datasets.find((ds) => ds.id === "earthcare-atlid") ?? null,
    [report?.datasets]
  );

  const isEarthcareVerified = Boolean(
    earthcareEvidence &&
      isDatasetVerifiedStatus(earthcareEvidence.provenance.status) &&
      (!earthcareDataset || isDatasetVerifiedStatus(earthcareDataset.status))
  );

  const apiLimitations = useMemo(
    () => (report ? collectDatasetLimitations(report) : []),
    [report]
  );

  const isReportStale = Boolean(
    report &&
      (draft.variable !== report.applied_settings.variable ||
        draft.regionId !== report.applied_settings.region_id ||
        draft.startYear !== report.applied_settings.start_year ||
        draft.endYear !== report.applied_settings.end_year)
  );

  function handleDownloadPdf() {
    window.print();
    setPdfConfirmed(true);
    window.setTimeout(() => setPdfConfirmed(false), 2000);
  }

  function handleDownloadCsv() {
    if (!processedCsv || !report) return;
    const blob = new Blob([processedCsv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    const { region_id, start_year, end_year } = report.applied_settings;
    link.download = `earthsignal-processed-series-${region_id}-${start_year}-${end_year}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    setCsvConfirmed(true);
    window.setTimeout(() => setCsvConfirmed(false), 2000);
  }

  async function handleCopySummary() {
    if (!report) return;
    const text = buildExecutiveSummaryCopyText(report);
    try {
      if (!navigator.clipboard || typeof navigator.clipboard.writeText !== "function") {
        throw new Error("Clipboard API unavailable");
      }
      await navigator.clipboard.writeText(text);
      setCopyFeedback({ status: "copied", message: "Summary copied." });
      window.setTimeout(() => setCopyFeedback({ status: "idle", message: "" }), 2000);
    } catch {
      setCopyFeedback({
        status: "error",
        message: "Clipboard unavailable. Select and copy the Executive summary text directly.",
      });
    }
  }

  const backNav = (
    <div className="no-print">
      <Link
        to={backToWorkspaceHref}
        className="inline-flex min-h-[44px] items-center gap-2 rounded-[8px] border border-[#5C8A94] bg-[#0B2228] px-3.5 py-2 text-sm font-medium text-[#F2F5F7] hover:border-[#00B8FF]"
      >
        <ArrowLeft className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
        <span>← Back to Workspace</span>
      </Link>
    </div>
  );

  // Empty state: no analysis has been run yet (or backend returns NO_DATA)
  if (
    !hasRunAnalysis ||
    (reportQuery.isError && mapErrorToUiState(reportQuery.error) === "no_data")
  ) {
    return (
      <div className="mx-auto flex w-full max-w-[920px] flex-col gap-6">
        {backNav}
        <header className="flex flex-col gap-1">
          <h1 className="font-display text-[32px] font-bold leading-tight text-[#F2F5F7]">
            EarthSignal Scientific Investigation Report
          </h1>
          <p className="text-sm text-[#B5C8CE]">
            {formatReportSubtitle(draft.startYear, draft.endYear)}
          </p>
        </header>
        <EmptyState
          icon={<FileWarning className="h-5 w-5 text-[#B5C8CE]" strokeWidth={1.75} />}
          heading="No analysis has been run yet. Run the Trend Explorer to generate this report."
          message="The report compiles already-computed Workspace results and does not run statistical calculations itself."
          actionLabel="Go to Trend Explorer"
          actionHref="/workspace/trend"
        />
      </div>
    );
  }

  if (reportQuery.isLoading) {
    return (
      <div className="mx-auto flex w-full max-w-[920px] flex-col gap-6">
        {backNav}
        <LoadingState message="Loading scientific investigation report…" />
      </div>
    );
  }

  if (reportQuery.isError) {
    return (
      <div className="mx-auto flex w-full max-w-[920px] flex-col gap-6">
        {backNav}
        <ErrorState
          heading="Report could not be generated. See details."
          code={
            reportQuery.error instanceof ApiError ? reportQuery.error.detail.code : "INTERNAL"
          }
          retryable={
            reportQuery.error instanceof ApiError ? reportQuery.error.detail.retryable : true
          }
          onRetry={() => void reportQuery.refetch()}
        />
      </div>
    );
  }

  if (!report) return null;

  const { variable, region_id, start_year, end_year } = report.applied_settings;
  const variableLabel = getVariableLabel(variable);
  const regionLabel = REGION_LABELS[region_id];
  const runTimeLabel = formatReportTimestamp(report.generated_at || lastRunAt);
  const strongestFinding = buildStrongestVerifiedFinding(report.trend);
  const hasCoreTrendData = Boolean(report.trend);
  const isCoreTrendUnverified = Boolean(
    report.trend && !isDatasetVerifiedStatus(report.trend.provenance.status)
  );
  const allRegionalUnverified =
    regionalSubregionList.length > 0 &&
    regionalSummary.verifiedTrends.length === 0 &&
    regionalSummary.failedNotices.length > 0 &&
    regionalSummary.failedNotices.every((n) => n.status === "dataset_not_verified");
  const hasPhysicalEvidence = mvpMechanisms.length > 0 || report.evidence.length > 0;
  const csvDisabled = !processedCsv;
  const regionalSlopeUnit =
    regionalSummary.verifiedTrends[0]?.slope_unit ??
    verifiedCoreTrend?.slope_unit ??
    "mm/season/yr";

  const csvButton = (
    <Button
      variant="secondary"
      size="md"
      disabled={csvDisabled}
      onClick={handleDownloadCsv}
      className="min-h-[44px] w-full md:w-auto"
    >
      {csvConfirmed ? (
        <>
          <Check
            className="es-download-confirm h-4 w-4 shrink-0 text-[#2DFFD0]"
            strokeWidth={2}
            aria-hidden="true"
          />
          <span>Download Data (CSV)</span>
        </>
      ) : (
        <>
          <Download className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          <span>Download Data (CSV)</span>
        </>
      )}
    </Button>
  );

  return (
    <div className="print-report-sheet mx-auto flex w-full max-w-[920px] flex-col gap-6">
      {backNav}

      {/* Report Header (no cover page, no table of contents, no logos, no decorative banners) */}
      <header className="flex flex-col gap-4 border-b border-[#3E6B75] pb-5">
        <div className="flex flex-col gap-1.5">
          <h1 className="font-display text-[32px] font-bold leading-tight text-[#F2F5F7]">
            EarthSignal Scientific Investigation Report
          </h1>
          <p className="text-base font-medium text-[#B5C8CE]">
            {formatReportSubtitle(start_year, end_year)}
          </p>
          <p className="text-xs text-[#8FA8AF] tabular-nums">
            Variable: {variableLabel} · Region: {regionLabel} · Period: {start_year}–{end_year} ·
            Analysis run: {runTimeLabel}
          </p>
        </div>

        <div className="no-print flex flex-col gap-2.5 md:flex-row md:flex-wrap md:items-center">
          <Button
            variant="primary"
            size="md"
            onClick={handleDownloadPdf}
            className="min-h-[44px] w-full md:w-auto"
          >
            {pdfConfirmed ? (
              <Check
                className="es-download-confirm h-4 w-4 shrink-0"
                strokeWidth={2.25}
                aria-hidden="true"
              />
            ) : (
              <Printer className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            )}
            <span>Download PDF</span>
          </Button>

          {csvDisabled ? (
            <Tooltip content="No processed series available">
              <span className="inline-flex w-full md:w-auto">{csvButton}</span>
            </Tooltip>
          ) : (
            csvButton
          )}

          <Button
            variant="outline"
            size="md"
            onClick={() => void handleCopySummary()}
            className="min-h-[44px] w-full md:w-auto"
          >
            {copyFeedback.status === "copied" ? (
              <Check
                className="es-download-confirm h-4 w-4 shrink-0 text-[#2DFFD0]"
                strokeWidth={2}
                aria-hidden="true"
              />
            ) : (
              <Copy className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            )}
            <span>Copy Summary</span>
          </Button>

          {copyFeedback.message && (
            <span
              role="status"
              aria-live="polite"
              className={`text-xs font-medium ${
                copyFeedback.status === "error" ? "text-[#FFD166]" : "text-[#2DFFD0]"
              }`}
            >
              {copyFeedback.message}
            </span>
          )}
        </div>
      </header>

      {/* Plain, non-sticky anchored list of report sections at the top (mobile-first jump links) */}
      <nav
        aria-label="Report sections"
        className="no-print rounded-[12px] border border-[#3E6B75] bg-[#0B2228] p-4"
      >
        <p className="text-xs font-semibold uppercase tracking-wider text-[#8FA8AF]">
          Sections in this report
        </p>
        <ol className="mt-2 grid grid-cols-1 gap-1 sm:grid-cols-2 lg:grid-cols-3">
          {[
            { id: "sec-1", label: "1. Executive summary" },
            { id: "sec-2", label: "2. Data sources" },
            { id: "sec-3", label: "3. Trend results" },
            { id: "sec-4", label: "4. Regional comparison" },
            { id: "sec-5", label: "5. Physical evidence" },
            { id: "sec-6", label: "6. Scientific limitations" },
          ].map((sec) => (
            <li key={sec.id}>
              <a
                href={`#${sec.id}`}
                className="inline-flex min-h-[44px] w-full items-center rounded-[8px] px-2.5 py-2 text-sm font-medium text-[#00B8FF] hover:bg-[#04161A] hover:underline focus-visible:outline-2 focus-visible:outline-[#00B8FF] focus-visible:outline-offset-2"
              >
                {sec.label}
              </a>
            </li>
          ))}
        </ol>
      </nav>

      {/* Stale Banner (role="status") — report still displays the applied results below */}
      {isReportStale && (
        <div
          role="status"
          aria-live="polite"
          className="no-print flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-[#FFD166] bg-[#0B2228] px-4 py-3 text-sm text-[#F2F5F7]"
        >
          <div className="flex items-start gap-2.5">
            <AlertTriangle
              className="mt-0.5 h-4 w-4 shrink-0 text-[#FFD166]"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <span className="font-medium">
              Stale: this report reflects a run at {runTimeLabel} with different settings.
            </span>
          </div>
          <Link
            to={backToWorkspaceHref}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[8px] border border-[#FFD166] bg-[#04161A] px-3 py-2 text-xs font-semibold text-[#FFD166] hover:bg-[#0B2228]"
          >
            <span>Go to Workspace to update</span>
            <ArrowUpRight className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          </Link>
        </div>
      )}

      {/* Partial Report Banner (role="status") */}
      {missingSections.length > 0 && (
        <div
          role="status"
          aria-live="polite"
          className="flex items-start gap-2.5 rounded-[12px] border border-[#00B8FF] bg-[#0B2228] px-4 py-3 text-sm text-[#F2F5F7]"
        >
          <Info
            className="mt-0.5 h-4 w-4 shrink-0 text-[#00B8FF]"
            strokeWidth={1.75}
            aria-hidden="true"
          />
          <span>
            Some sections are not computed: {missingSections.map((s) => s.label).join(", ")}.
          </span>
        </div>
      )}

      {/* Report Body — Exactly Six Sections in Strict Order */}
      <Card tone="cream" className="es-result-fade flex flex-col gap-10 p-6 sm:p-8">
        {/* 1. Executive summary */}
        <section aria-labelledby="sec-1" className="flex flex-col gap-4">
          <h2
            id="sec-1"
            className="border-b border-[#3E6B75] pb-2 font-display text-2xl font-bold text-[#F2F5F7]"
          >
            Executive summary
          </h2>

          <div className="flex flex-col gap-3 text-sm leading-relaxed text-[#F2F5F7]">
            <div>
              <h3 className="font-display text-xs font-bold uppercase tracking-wider text-[#B5C8CE]">
                Research question
              </h3>
              <p className="mt-1 text-base text-[#F2F5F7]">{REPORT_RESEARCH_QUESTION}</p>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-[10px] border border-[#3E6B75] bg-[#04161A] p-4">
                <h3 className="font-display text-xs font-bold uppercase tracking-wider text-[#B5C8CE]">
                  Strongest verified finding
                </h3>
                <p className="mt-1 text-sm text-[#F2F5F7] tabular-nums">
                  {strongestFinding}{" "}
                  {verifiedCoreTrend?.provenance.is_illustrative && <IllustrativeTag />}
                </p>
              </div>

              <div className="rounded-[10px] border border-[#3E6B75] bg-[#04161A] p-4">
                <h3 className="font-display text-xs font-bold uppercase tracking-wider text-[#B5C8CE]">
                  Region and variables
                </h3>
                <p className="mt-1 text-sm text-[#F2F5F7]">
                  Region: {regionLabel} ({start_year}–{end_year})
                </p>
                <p className="mt-0.5 text-xs text-[#B5C8CE]">
                  Variables: {variableLabel} (primary); total-column water vapour, convective
                  activity, dust optical depth, and EarthCARE vertical extinction profile.
                </p>
              </div>
            </div>

            <div className="rounded-[10px] border border-dashed border-[#5C8A94] bg-[#04161A] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="inline-flex items-center gap-2 font-display text-sm font-bold text-[#F2F5F7]">
                  <Settings
                    className="h-4 w-4 text-[#00B8FF]"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  <span>Summary interpretation</span>
                </h3>
                <span className="rounded-[4px] border border-[#3E6B75] bg-[#0B2228] px-2 py-0.5 text-xs font-semibold uppercase tracking-wider text-[#B5C8CE]">
                  Auto-generated
                </span>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-[#F2F5F7]">
                {isCoreTrendUnverified
                  ? "This dataset has not yet been verified. Quantitative summary interpretation is withheld until dataset verification completes."
                  : report.summary}
              </p>
            </div>
          </div>
        </section>

        {/* 2. Data sources */}
        <section aria-labelledby="sec-2" className="flex flex-col gap-4">
          <h2
            id="sec-2"
            className="border-b border-[#3E6B75] pb-2 font-display text-2xl font-bold text-[#F2F5F7]"
          >
            Data sources
          </h2>

          <div
            tabIndex={0}
            role="region"
            aria-label="Data sources and status"
            className="overflow-x-auto rounded-[8px] border border-[#5C8A94] bg-[#04161A]"
          >
            <table className="w-full border-collapse text-left text-xs tabular-nums">
              <caption className="border-b border-[#3E6B75] bg-[#0B2228] px-4 py-3 text-left font-display text-sm font-bold text-[#F2F5F7]">
                Data sources and status
              </caption>
              <thead className="bg-[#0B2228] text-[#B5C8CE]">
                <tr>
                  <th scope="col" className="sticky left-0 z-10 bg-[#0B2228] px-3 py-2.5 font-semibold">
                    Dataset
                  </th>
                  <th scope="col" className="px-3 py-2.5 font-semibold">
                    Version
                  </th>
                  <th scope="col" className="px-3 py-2.5 font-semibold">
                    Agency
                  </th>
                  <th scope="col" className="px-3 py-2.5 font-semibold">
                    Variable
                  </th>
                  <th scope="col" className="px-3 py-2.5 font-semibold">
                    Units
                  </th>
                  <th scope="col" className="px-3 py-2.5 font-semibold">
                    Region
                  </th>
                  <th scope="col" className="px-3 py-2.5 font-semibold">
                    Period
                  </th>
                  <th scope="col" className="px-3 py-2.5 font-semibold">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody>
                {datasetRows.map((row) => (
                  <tr key={row.id} className="border-t border-[#3E6B75] text-[#F2F5F7]">
                    <th scope="row" className="sticky left-0 z-10 bg-[#04161A] px-3 py-2.5 font-semibold text-[#F2F5F7]">
                      {row.name}
                    </th>
                    <td className="px-3 py-2.5 text-[#B5C8CE]">{row.version}</td>
                    <td className="px-3 py-2.5 text-[#B5C8CE]">{row.agency}</td>
                    <td className="px-3 py-2.5 text-[#F2F5F7]">{row.variableLabel}</td>
                    <td className="px-3 py-2.5 text-[#B5C8CE]">{row.unitsLabel}</td>
                    <td className="px-3 py-2.5 text-[#B5C8CE]">{row.regionLabel}</td>
                    <td className="px-3 py-2.5 text-[#B5C8CE]">{row.periodLabel}</td>
                    <td className="px-3 py-2.5">
                      {row.isVerified ? (
                        <StatusBadge status={row.status} />
                      ) : (
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FFD166] bg-[#04161A] px-3 py-0.5 text-xs font-semibold text-[#FFD166]">
                          <Circle className="h-3 w-3 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                          <span>Not verified</span>
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* 3. Trend results */}
        <section aria-labelledby="sec-3" className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#3E6B75] pb-2">
            <h2 id="sec-3" className="font-display text-2xl font-bold text-[#F2F5F7]">
              <Link
                to="/workspace/trend"
                className="inline-flex min-h-[44px] items-center gap-1.5 py-1 text-[#F2F5F7] hover:text-[#00B8FF] hover:underline"
              >
                <span>Trend results</span>
                <ArrowUpRight
                  className="no-print h-4 w-4 shrink-0 text-[#00B8FF]"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
              </Link>
            </h2>
          </div>

          {!hasCoreTrendData ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-[#3E6B75] bg-[#04161A] p-4 text-sm text-[#B5C8CE]">
              <span>Not computed</span>
              <Link
                to="/workspace/trend"
                className="no-print inline-flex min-h-[44px] items-center gap-1 px-2 py-2 text-xs font-semibold text-[#00B8FF] hover:underline"
              >
                <span>Open Trend Explorer</span>
                <ArrowUpRight className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              </Link>
            </div>
          ) : isCoreTrendUnverified ? (
            <div
              role="status"
              className="flex items-start gap-2.5 rounded-[10px] border border-[#FFD166] bg-[#04161A] p-4 text-sm text-[#FFD166]"
            >
              <Circle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span>This dataset has not yet been verified.</span>
            </div>
          ) : verifiedCoreTrend ? (
            <div className="flex flex-col gap-4">
              <TimeSeriesChart
                title="JJAS Seasonal Precipitation"
                unit={verifiedCoreTrend.unit}
                unitLine={buildTrendUnitLine(
                  verifiedCoreTrend.region_id,
                  verifiedCoreTrend.provenance.period.start_year,
                  verifiedCoreTrend.provenance.period.end_year
                )}
                sourceLine={`${verifiedCoreTrend.provenance.dataset_name} ${verifiedCoreTrend.provenance.version}, ${verifiedCoreTrend.provenance.agency}`}
                methodLine={`${verifiedCoreTrend.method} (${verifiedCoreTrend.autocorrelation_treatment})`}
                summary={buildTrendChartSummary(verifiedCoreTrend)}
                trend={verifiedCoreTrend}
                showTrendLine={showTrendLine}
                onShowTrendLineChange={setShowTrendLine}
                variableLabel={variableLabel}
              />

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div className="print-avoid-break rounded-[10px] border border-[#3E6B75] bg-[#04161A] p-4">
                  <h3 className="font-display text-xs font-bold uppercase tracking-wider text-[#B5C8CE]">
                    Direction
                  </h3>
                  <p className="mt-1.5 text-base font-bold text-[#F2F5F7]">
                    <DirectionIndicator direction={verifiedCoreTrend.direction} />
                  </p>
                </div>

                <div className="print-avoid-break rounded-[10px] border border-[#3E6B75] bg-[#04161A] p-4">
                  <h3 className="font-display text-xs font-bold uppercase tracking-wider text-[#B5C8CE]">
                    Sen&apos;s slope
                  </h3>
                  <p className="mt-1.5 flex flex-wrap items-center gap-1.5 text-base font-bold text-[#F2F5F7] tabular-nums">
                    <span>
                      {formatSignedSlope(verifiedCoreTrend.sens_slope)}{" "}
                      {verifiedCoreTrend.slope_unit}
                    </span>
                    {verifiedCoreTrend.provenance.is_illustrative && <IllustrativeTag />}
                  </p>
                </div>

                <div className="print-avoid-break rounded-[10px] border border-[#3E6B75] bg-[#04161A] p-4">
                  <h3 className="font-display text-xs font-bold uppercase tracking-wider text-[#B5C8CE]">
                    Mann–Kendall p-value
                  </h3>
                  <div className="mt-1.5 flex flex-col gap-1.5">
                    <span className="text-base font-bold text-[#F2F5F7] tabular-nums">
                      {verifiedCoreTrend.p_value !== null
                        ? verifiedCoreTrend.p_value.toFixed(4)
                        : "—"}
                    </span>
                    <span
                      className={`inline-flex w-fit items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                        verifiedCoreTrend.significant === true
                          ? "border-[#2DFFD0] bg-[#0B2228] text-[#2DFFD0]"
                          : "border-[#5C8A94] bg-[#0B2228] text-[#B5C8CE]"
                      }`}
                    >
                      {verifiedCoreTrend.significant === true
                        ? "Statistically significant"
                        : "Not statistically significant"}
                    </span>
                  </div>
                </div>

                <div className="print-avoid-break rounded-[10px] border border-[#3E6B75] bg-[#04161A] p-4">
                  <h3 className="font-display text-xs font-bold uppercase tracking-wider text-[#B5C8CE]">
                    95% CI
                  </h3>
                  <p className="mt-1.5 text-base font-bold text-[#F2F5F7] tabular-nums">
                    {verifiedCoreTrend.ci
                      ? `[${formatSignedSlope(verifiedCoreTrend.ci.lower)}, ${formatSignedSlope(verifiedCoreTrend.ci.upper)}] ${verifiedCoreTrend.slope_unit}`
                      : "—"}
                  </p>
                </div>
              </div>

              <p className="text-xs text-[#B5C8CE]">
                Method: {verifiedCoreTrend.method} ({verifiedCoreTrend.autocorrelation_treatment}).
              </p>

              <ProvenanceBar provenance={verifiedCoreTrend.provenance} />
            </div>
          ) : null}
        </section>

        {/* 4. Regional comparison */}
        <section aria-labelledby="sec-4" className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#3E6B75] pb-2">
            <h2 id="sec-4" className="font-display text-2xl font-bold text-[#F2F5F7]">
              <Link
                to="/workspace/regional"
                className="inline-flex min-h-[44px] items-center gap-1.5 py-1 text-[#F2F5F7] hover:text-[#00B8FF] hover:underline"
              >
                <span>Regional comparison</span>
                <ArrowUpRight
                  className="no-print h-4 w-4 shrink-0 text-[#00B8FF]"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
              </Link>
            </h2>
            <span className="text-xs text-[#8FA8AF]">{SUBREGION_CAVEAT}</span>
          </div>

          {regionalSubregionList.length === 0 ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-[#3E6B75] bg-[#04161A] p-4 text-sm text-[#B5C8CE]">
              <div className="flex flex-col gap-0.5">
                <p className="font-semibold text-[#F2F5F7]">
                  Regional comparison not computed for this report.
                </p>
                <p className="text-xs text-[#8FA8AF]">Not computed</p>
              </div>
              <Link
                to="/workspace/regional"
                className="no-print inline-flex min-h-[44px] items-center gap-1 px-2 py-2 text-xs font-semibold text-[#00B8FF] hover:underline"
              >
                <span>Open Regional Comparison</span>
                <ArrowUpRight className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              </Link>
            </div>
          ) : allRegionalUnverified ? (
            <div
              role="status"
              className="flex items-start gap-2.5 rounded-[10px] border border-[#FFD166] bg-[#04161A] p-4 text-sm text-[#FFD166]"
            >
              <Circle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span>This dataset has not yet been verified.</span>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              <RegionalComparisonMap
                comparedRegions={regionalSubregionList}
                regionStatuses={regionalSummary.regionStatuses}
                webglSupportedOverride={false}
                onRegionClick={(subregionId) => {
                  setDraft({ regionId: subregionId });
                  void navigate("/workspace/trend");
                }}
              />

              <div
                tabIndex={0}
                role="region"
                aria-label="Regional comparison summary table"
                className="overflow-x-auto rounded-[8px] border border-[#5C8A94] bg-[#04161A]"
              >
                <table className="w-full border-collapse text-left text-xs tabular-nums">
                  <caption className="border-b border-[#3E6B75] bg-[#0B2228] px-4 py-3 text-left font-display text-sm font-bold text-[#F2F5F7]">
                    Regional trend comparison ({start_year}–{end_year})
                  </caption>
                  <thead className="bg-[#0B2228] text-[#B5C8CE]">
                    <tr>
                      <th scope="col" className="sticky left-0 z-10 bg-[#0B2228] px-3 py-2.5 font-semibold">
                        Region
                      </th>
                      <th scope="col" className="px-3 py-2.5 font-semibold">
                        Direction
                      </th>
                      <th scope="col" className="px-3 py-2.5 font-semibold">
                        Sen&apos;s slope ({regionalSlopeUnit})
                      </th>
                      <th scope="col" className="px-3 py-2.5 font-semibold">
                        p-value
                      </th>
                      <th scope="col" className="px-3 py-2.5 font-semibold">
                        Status
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {regionalSummary.rows.map((row) => (
                      <tr key={row.regionId} className="border-t border-[#3E6B75] text-[#F2F5F7]">
                        <th scope="row" className="sticky left-0 z-10 bg-[#04161A] px-3 py-2.5 font-semibold text-[#F2F5F7]">
                          {row.regionLabel}
                        </th>
                        <td className="px-3 py-2.5">
                          {row.trend ? formatRegionalDirection(row.trend.direction) : "—"}
                        </td>
                        <td className="px-3 py-2.5">
                          {row.trend ? (
                            <span className="inline-flex flex-wrap items-center gap-1.5">
                              <span>{formatSignedSlope(row.trend.sens_slope)}</span>
                              {row.trend.provenance.is_illustrative && <IllustrativeTag />}
                            </span>
                          ) : (
                            "—"
                          )}
                        </td>
                        <td className="px-3 py-2.5">
                          {row.trend && row.trend.p_value !== null
                            ? row.trend.p_value.toFixed(4)
                            : "—"}
                        </td>
                        <td className="px-3 py-2.5">
                          <RegionalStatusBadge status={row.status} label={row.statusLabel} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {regionalSummary.verifiedTrends.length > 0 && (
                <div className="print-avoid-break rounded-[10px] border border-dashed border-[#5C8A94] bg-[#04161A] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-display text-sm font-bold text-[#F2F5F7]">
                      Regional interpretation
                    </h3>
                    <span className="rounded-[4px] border border-[#3E6B75] bg-[#0B2228] px-2 py-0.5 text-xs font-semibold uppercase tracking-wider text-[#B5C8CE]">
                      Auto-generated
                    </span>
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-[#F2F5F7]">
                    {regionalInterpretation}
                  </p>
                </div>
              )}
            </div>
          )}
        </section>

        {/* 5. Physical evidence */}
        <section aria-labelledby="sec-5" className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#3E6B75] pb-2">
            <h2 id="sec-5" className="font-display text-2xl font-bold text-[#F2F5F7]">
              <Link
                to="/workspace/atmosphere"
                className="inline-flex min-h-[44px] items-center gap-1.5 py-1 text-[#F2F5F7] hover:text-[#00B8FF] hover:underline"
              >
                <span>Physical evidence</span>
                <ArrowUpRight
                  className="no-print h-4 w-4 shrink-0 text-[#00B8FF]"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
              </Link>
            </h2>
          </div>

          {!hasPhysicalEvidence ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-[#3E6B75] bg-[#04161A] p-4 text-sm text-[#B5C8CE]">
              <span>Not computed</span>
              <Link
                to="/workspace/atmosphere"
                className="no-print inline-flex min-h-[44px] items-center gap-1 px-2 py-2 text-xs font-semibold text-[#00B8FF] hover:underline"
              >
                <span>Open Atmospheric Investigator</span>
                <ArrowUpRight className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              </Link>
            </div>
          ) : (
            <div className="flex flex-col gap-5">
              {mvpMechanisms.map((mechanism) => {
                const matchedEvidence = report.evidence.find(
                  (ev) => ev.mechanism_id === mechanism.slug
                );
                return (
                  <ReportEvidenceCard
                    key={mechanism.id}
                    mechanism={mechanism}
                    evidence={matchedEvidence}
                    hasVerifiedTrend={Boolean(verifiedCoreTrend)}
                  />
                );
              })}

              {/* EarthCARE case study card */}
              <article className="print-avoid-break flex flex-col gap-4 rounded-[12px] border border-[#3E6B75] bg-[#04161A] p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#3E6B75] pb-3">
                  <div className="flex items-center gap-2">
                    <Satellite
                      className="h-4 w-4 shrink-0 text-[#00B8FF]"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                    <h3 className="font-display text-lg font-bold text-[#F2F5F7]">
                      ESA/JAXA EarthCARE — Present-Day Case Study
                    </h3>
                  </div>
                  {earthcareEvidence && (
                    <StatusBadge status={earthcareEvidence.provenance.status} />
                  )}
                </div>

                {/* Mandatory warning callout */}
                <div
                  role="note"
                  className="flex items-start gap-2.5 rounded-[8px] border border-[#FFD166] bg-[#0B2228] px-3.5 py-2.5 text-xs font-medium text-[#FFD166]"
                >
                  <AlertTriangle
                    className="mt-0.5 h-4 w-4 shrink-0"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  <span>{EARTHCARE_REPORT_WARNING}</span>
                </div>

                {!earthcareEvidence ? (
                  <p className="text-sm text-[#B5C8CE]">
                    EarthCARE overpass profile not computed for this report.
                  </p>
                ) : !isEarthcareVerified ? (
                  <p className="flex items-center gap-2 text-sm text-[#FFD166]">
                    <Circle className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                    <span>This dataset has not yet been verified.</span>
                  </p>
                ) : (
                  <div className="flex flex-col gap-4">
                    <dl className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2 lg:grid-cols-4">
                      <div className="rounded-[8px] border border-[#3E6B75] bg-[#0B2228] p-3">
                        <dt className="font-semibold text-[#8FA8AF]">Overpass date</dt>
                        <dd className="mt-1 font-mono text-sm text-[#F2F5F7] tabular-nums">
                          {earthcareEvidence.overpass?.date ?? "—"}
                        </dd>
                      </div>
                      <div className="rounded-[8px] border border-[#3E6B75] bg-[#0B2228] p-3">
                        <dt className="font-semibold text-[#8FA8AF]">Location</dt>
                        <dd className="mt-1 text-sm text-[#F2F5F7] tabular-nums">
                          {formatOverpassLocation(earthcareEvidence.overpass)}
                        </dd>
                      </div>
                      <div className="rounded-[8px] border border-[#3E6B75] bg-[#0B2228] p-3">
                        <dt className="font-semibold text-[#8FA8AF]">Echo top height</dt>
                        <dd className="mt-1 text-sm text-[#F2F5F7] tabular-nums">
                          {formatOverpassMetric(
                            earthcareEvidence.overpass?.echo_top_km,
                            earthcareEvidence.overpass?.echo_top_unit,
                            "km"
                          )}
                        </dd>
                      </div>
                      <div className="rounded-[8px] border border-[#3E6B75] bg-[#0B2228] p-3">
                        <dt className="font-semibold text-[#8FA8AF]">Dust layer height</dt>
                        <dd className="mt-1 text-sm text-[#F2F5F7] tabular-nums">
                          {formatOverpassMetric(
                            earthcareEvidence.overpass?.dust_layer_km,
                            earthcareEvidence.overpass?.dust_layer_unit,
                            "km"
                          )}
                        </dd>
                      </div>
                    </dl>

                    {earthcareEvidence.profile && earthcareEvidence.profile.length > 0 && (
                      <EarthcareProfileChart
                        title="EarthCARE Vertical Atmospheric Profile"
                        unit={earthcareEvidence.unit}
                        sourceLine={`${earthcareEvidence.provenance.dataset_name} ${earthcareEvidence.provenance.version}, ${earthcareEvidence.provenance.agency}`}
                        methodLine="Single-overpass ATLID/CPR vertical profile snapshot (2024–2025 present-day context only)"
                        summary={
                          earthcareEvidence.summary ??
                          `${earthcareEvidence.variable} vertical profile on ${earthcareEvidence.overpass?.date ?? "2024–2025"} over ${formatOverpassLocation(earthcareEvidence.overpass)} (${earthcareEvidence.unit}).`
                        }
                        evidence={earthcareEvidence}
                      />
                    )}
                  </div>
                )}
              </article>
            </div>
          )}
        </section>

        {/* 6. Scientific limitations */}
        <section aria-labelledby="sec-6" className="flex flex-col gap-4">
          <h2
            id="sec-6"
            className="border-b border-[#3E6B75] pb-2 font-display text-2xl font-bold text-[#F2F5F7]"
          >
            Scientific limitations
          </h2>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="print-avoid-break rounded-[10px] border border-[#3E6B75] bg-[#04161A] p-4">
              <h3 className="font-display text-sm font-bold text-[#F2F5F7]">
                Statistical &amp; causal-interpretation boundaries
              </h3>
              <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-[#F2F5F7]">
                {FIXED_SCIENTIFIC_LIMITATIONS.map((statement) => (
                  <li key={statement}>{statement}</li>
                ))}
              </ul>
            </div>

            <div className="print-avoid-break rounded-[10px] border border-[#3E6B75] bg-[#04161A] p-4">
              <h3 className="font-display text-sm font-bold text-[#F2F5F7]">
                Coverage, missing data, resolution &amp; uncertainty
              </h3>
              <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-[#B5C8CE]">
                <li>
                  Temporal coverage spans {start_year}–{end_year} (JJAS seasonal window).
                  {end_year >= 2025
                    ? " Note: 2025 coverage may be partial pending final satellite archive verification."
                    : ""}
                </li>
                <li>
                  Missing observations reduce effective degrees of freedom and widen Sen&apos;s
                  slope 95% confidence bounds.
                </li>
                <li>
                  Spatial resolution averages gridded satellite and reanalysis cells across
                  provisional study boundaries, smoothing local convective extremes.
                </li>
                <li>
                  Statistical uncertainty reflects inter-annual variability, lag-1 autocorrelation
                  adjustment, and cross-sensor calibration transitions.
                </li>
              </ul>
            </div>
          </div>

          {apiLimitations.length > 0 && (
            <div className="print-avoid-break rounded-[10px] border border-[#3E6B75] bg-[#04161A] p-4">
              <h3 className="font-display text-sm font-bold text-[#F2F5F7]">
                Dataset-specific limitations
              </h3>
              <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-[#B5C8CE]">
                {apiLimitations.map((lim) => (
                  <li key={lim}>{lim}</li>
                ))}
              </ul>
            </div>
          )}
        </section>
      </Card>
    </div>
  );
}
