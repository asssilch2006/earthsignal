import { useQuery } from "@tanstack/react-query";
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  Compass,
  FileText,
  Info,
  LineChart,
  Loader2,
  RefreshCw,
  Search,
} from "lucide-react";
import { lazy, Suspense, useState } from "react";
import { Link } from "react-router";
import { importWithRetry } from "@/app/lazyImport";
import {
  DatasetStatusCard,
  GlossarySection,
  IllustrativeTag,
  StateView,
} from "@/components/domain";
import {
  DetectIllustration,
  ExplainIllustration,
  HeroGraticuleGlobeSvg,
  InvestigateIllustration,
  ReportIllustration,
  SatelliteConstellationIllustration,
} from "@/components/icons/MissionIllustrations";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Modal } from "@/components/ui/Modal";
import { ANALYSIS_PERIOD, ATTRIBUTION_FOOTER, SUBREGION_CAVEAT } from "@/lib/constants";
import { fetchDatasets, fetchFeaturedInvestigation } from "@/services/api/endpoints";
import { ApiError, mapErrorToUiState } from "@/services/api/errors";

const LazyOverviewGlobe = lazy(() =>
  importWithRetry(() => import("@/maps/OverviewGlobe")).then((m) => ({
    default: m.OverviewGlobe,
  }))
);

function SparklineSvg({ points }: { points: Array<{ year: number; value: number }> }) {
  if (points.length < 2) return null;
  const minVal = Math.min(...points.map((p) => p.value));
  const maxVal = Math.max(...points.map((p) => p.value));
  const span = Math.max(1, maxVal - minVal);
  const width = 320;
  const height = 74;

  const coords = points
    .map((pt, i) => {
      const x = (i / (points.length - 1)) * (width - 12) + 6;
      const y = height - 8 - ((pt.value - minVal) / span) * (height - 18);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="h-20 w-full rounded-[8px] border border-[#3E6B75] bg-[#04161A] p-2"
      role="img"
      aria-label="Illustrative 1998 to 2025 JJAS seasonal precipitation sparkline"
    >
      <polyline
        fill="none"
        stroke="#00B8FF"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={coords}
      />
    </svg>
  );
}

export function OverviewView() {
  const [methodologyOpen, setMethodologyOpen] = useState(false);

  const featuredQuery = useQuery({
    queryKey: ["featured-investigation"],
    queryFn: fetchFeaturedInvestigation,
  });

  const datasetsQuery = useQuery({
    queryKey: ["datasets"],
    queryFn: fetchDatasets,
    retry: false,
  });

  const workflowSteps = [
    {
      step: "1",
      title: "Detect",
      body: "Quantify 1998–2025 seasonal slopes and confidence bands with Modified Mann–Kendall.",
      icon: DetectIllustration,
      to: "/workspace/trend",
    },
    {
      step: "2",
      title: "Investigate",
      body: "Test moisture transport, convection, and candidate dust signals without claiming proof.",
      icon: InvestigateIllustration,
      to: "/workspace/atmosphere",
    },
    {
      step: "3",
      title: "Explain",
      body: "Compare provisional Sahel subregions side by side while tracking data coverage gaps.",
      icon: ExplainIllustration,
      to: "/workspace/regional",
    },
    {
      step: "4",
      title: "Report",
      body: "Export a transparent six-section Evidence Report with matched provenance statuses.",
      icon: ReportIllustration,
      to: "/report",
    },
  ];

  const datasets = datasetsQuery.data ?? [];

  return (
    <div className="flex flex-col gap-8">
      {/* Level 1 Hero with Interactive 3D Earth Globe */}
      <section aria-labelledby="hero-heading" className="surface-hero p-6 sm:p-8 lg:p-12">
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          <div className="flex flex-col gap-5 lg:col-span-7">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#8FA8AF]">
              NASA Space Apps Challenge 2026 · {ANALYSIS_PERIOD.startYear}–{ANALYSIS_PERIOD.endYear} Observation Window
            </p>
            <h1
              id="hero-heading"
              className="font-display text-[32px] font-bold leading-tight tracking-tight text-[#F2F5F7] [text-wrap:balance]"
            >
              Trace what changed in Earth&apos;s rainfall — with scientific restraint.
            </h1>
            <p className="max-w-2xl text-base leading-relaxed text-[#B5C8CE]">
              EarthSignal investigates multi-decadal precipitation trends across the Sahel,
              evaluates co-varying atmospheric observations, compares provisional subregions, and
              synthesizes an audit-ready Evidence Report.
            </p>

            <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:flex-wrap sm:items-center">
              <Button variant="primary" size="lg" asChild className="w-full sm:w-auto">
                <Link to="/workspace/trend?variable=precipitation&region=sahel&start=1998&end=2025">
                  <LineChart className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                  <span>Start Investigation</span>
                  <ArrowRight className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                </Link>
              </Button>

              <Modal
                open={methodologyOpen}
                onOpenChange={setMethodologyOpen}
                title="Methodology & Scientific Boundaries"
                description="How EarthSignal scores 1998–2025 trends and prevents causal overclaiming."
                trigger={
                  <Button variant="secondary" size="lg" className="w-full sm:w-auto">
                    <BookOpen className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                    <span>Methodology &amp; Limitations</span>
                  </Button>
                }
              >
                <div className="flex flex-col gap-4 text-sm leading-relaxed text-[#F2F5F7]">
                  <SatelliteConstellationIllustration className="h-24 w-full rounded-[8px] border border-[#3E6B75] bg-[#04161A] p-2" />
                  <div>
                    <h3 className="font-display text-lg font-bold text-[#00B8FF]">
                      1. Trend Detection (1998–2025)
                    </h3>
                    <p className="mt-1 text-[#B5C8CE]">
                      Seasonal totals (June–September) are evaluated using the Hamed &amp; Rao
                      (1998) Modified Mann–Kendall rank test and Theil–Sen median slope estimator.
                      A p-value ≥ 0.05 is a valid scientific finding, not an error.
                    </p>
                  </div>
                  <div>
                    <h3 className="font-display text-lg font-bold text-[#00B8FF]">
                      2. Atmospheric Co-Variability
                    </h3>
                    <p className="mt-1 text-[#B5C8CE]">
                      Atmospheric Investigator tests whether moisture transport or convection
                      co-vary with seasonal precipitation. Supporting evidence status is always
                      computed from statistical comparison outputs and never hard-coded.
                    </p>
                  </div>
                  <div>
                    <h3 className="font-display text-lg font-bold text-[#00B8FF]">
                      3. Provisional Subregions &amp; Attribution
                    </h3>
                    <p className="mt-1 text-[#B5C8CE]">
                      Western, Central, and Eastern Sahel boundaries are marked as{" "}
                      {SUBREGION_CAVEAT}. {ATTRIBUTION_FOOTER}
                    </p>
                  </div>
                </div>
              </Modal>
            </div>
          </div>

          <div className="lg:col-span-5">
            <Suspense
              fallback={
                <div className="h-[320px] rounded-[12px] border border-[#5C8A94] bg-[#04161A] p-3 sm:h-[360px]">
                  <HeroGraticuleGlobeSvg />
                </div>
              }
            >
              <LazyOverviewGlobe />
            </Suspense>
          </div>
        </div>
      </section>

      {/* 4-Step Workflow Strip */}
      <section aria-labelledby="workflow-heading" className="flex flex-col gap-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="workflow-heading" className="font-display text-2xl font-bold text-[#F2F5F7]">
            Four-stage investigation workflow
          </h2>
          <span className="text-xs text-[#8FA8AF]">
            One linear thread from observation to report
          </span>
        </div>

        <ol className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {workflowSteps.map((item) => {
            const IconComp = item.icon;
            return (
              <li key={item.title} className="flex">
                <Card tone="cream" className="flex w-full flex-col justify-between gap-4">
                  <div className="flex flex-col gap-3">
                    <div className="flex items-center justify-between">
                      <IconComp className="h-10 w-10" />
                      <span className="text-xs font-bold uppercase tracking-wider text-[#8FA8AF] tabular-nums">
                        Step {item.step}
                      </span>
                    </div>
                    <h3 className="font-display text-lg font-bold text-[#F2F5F7]">{item.title}</h3>
                    <p className="text-sm leading-relaxed text-[#B5C8CE]">{item.body}</p>
                  </div>
                  <Link
                    to={item.to}
                    className="inline-flex min-h-[44px] w-fit items-center gap-1.5 py-2 text-sm font-semibold text-[#00B8FF] underline decoration-[#5C8A94] underline-offset-4 hover:decoration-[#00B8FF]"
                  >
                    <span>Open {item.title}</span>
                    <ArrowRight className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                  </Link>
                </Card>
              </li>
            );
          })}
        </ol>
      </section>

      {/* Featured Investigation + How to Read */}
      <section
        aria-label="Featured investigation and reading guide"
        className="grid grid-cols-1 gap-6 lg:grid-cols-12"
      >
        <div className="lg:col-span-7">
          {featuredQuery.isLoading ? (
            <StateView state="loading" />
          ) : featuredQuery.isError ? (
            <StateView
              state={mapErrorToUiState(featuredQuery.error)}
              errorCode={
                featuredQuery.error instanceof ApiError
                  ? featuredQuery.error.detail.code
                  : "INTERNAL"
              }
              retryable
              onRetry={() => void featuredQuery.refetch()}
            />
          ) : featuredQuery.data ? (
            <Card tone="cream" className="flex h-full flex-col justify-between gap-5">
              <div className="flex flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#8FA8AF]">
                    Featured Investigation · Full study area (1998–2025)
                  </span>
                  {featuredQuery.data.is_illustrative && <IllustrativeTag uppercase />}
                </div>

                <h2 className="font-display text-2xl font-bold text-[#F2F5F7]">
                  {featuredQuery.data.name}
                </h2>

                <p className="text-sm leading-relaxed text-[#B5C8CE]">
                  {featuredQuery.data.preview_summary}
                </p>

                {featuredQuery.data.preview_series && (
                  <SparklineSvg points={featuredQuery.data.preview_series} />
                )}

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="surface-subcard p-4">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#8FA8AF]">
                      Preview Theil–Sen Slope
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-2">
                      <span className="text-lg font-bold text-[#F2F5F7] tabular-nums">
                        +{featuredQuery.data.preview_slope?.toFixed(2) ?? "—"} mm/season/yr
                      </span>
                      {featuredQuery.data.is_illustrative && <IllustrativeTag />}
                    </div>
                  </div>

                  <div className="surface-subcard p-4">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#8FA8AF]">
                      Modified Mann–Kendall p-value
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-2">
                      <span className="text-lg font-bold text-[#F2F5F7] tabular-nums">
                        {featuredQuery.data.preview_p_value?.toFixed(4) ?? "—"}
                      </span>
                      {featuredQuery.data.is_illustrative && <IllustrativeTag />}
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#3E6B75] pt-4">
                <span className="text-xs text-[#8FA8AF]">
                  Season: JJAS (June–September) · {SUBREGION_CAVEAT}
                </span>
                <Button variant="secondary" size="md" asChild className="w-full sm:w-auto">
                  <Link to="/workspace/trend?variable=precipitation&region=sahel&start=1998&end=2025">
                    <Search className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                    <span>Open in Workspace</span>
                  </Link>
                </Button>
              </div>
            </Card>
          ) : null}
        </div>

        {/* How to read this */}
        <div className="flex flex-col gap-4 lg:col-span-5">
          <Card tone="navy" className="flex h-full flex-col justify-between gap-4">
            <div className="flex items-center gap-2">
              <Compass className="h-5 w-5 text-[#00B8FF]" strokeWidth={1.75} aria-hidden="true" />
              <h2 className="font-display text-2xl font-bold text-[#F2F5F7]">
                How to read these results
              </h2>
            </div>

            <div className="flex flex-col gap-3">
              <div className="surface-subcard p-4">
                <h3 className="font-display text-lg font-bold text-[#F2F5F7]">
                  p-value (&lt; 0.05)
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[#B5C8CE]">
                  Indicates whether a monotonic upward or downward tendency stands out from
                  autocorrelated seasonal variability. Higher p-values are valid findings and do
                  not prove zero change.
                </p>
              </div>

              <div className="surface-subcard p-4">
                <h3 className="font-display text-lg font-bold text-[#F2F5F7]">
                  Evidence status honesty
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[#B5C8CE]">
                  Mechanism support is computed directly from correlation and dataset verification
                  status. Uncomputed candidate comparisons display Not yet evaluated.
                </p>
              </div>

              <div className="surface-subcard p-4">
                <h3 className="font-display text-lg font-bold text-[#F2F5F7]">
                  Co-variability ≠ proof
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[#B5C8CE]">
                  Co-varying moisture or convective signals show consistency with candidate physical
                  processes; observational correlations alone cannot establish causation.
                </p>
              </div>
            </div>

            <Link
              to="/report"
              className="inline-flex min-h-[44px] w-fit items-center gap-1.5 py-2 text-sm font-semibold text-[#00B8FF] underline decoration-[#5C8A94] underline-offset-4 hover:decoration-[#00B8FF]"
            >
              <FileText className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span>Preview Evidence Report layout</span>
            </Link>
          </Card>
        </div>
      </section>

      {/* Dataset Registry Panel — full DatasetStatusCard grid with resilient states */}
      <section aria-labelledby="datasets-heading" className="flex flex-col gap-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="datasets-heading" className="font-display text-2xl font-bold text-[#F2F5F7]">
            Dataset Registry &amp; Verification Status
          </h2>
          <span className="text-xs text-[#8FA8AF]">
            Registry status governs provenance labels across every screen
          </span>
        </div>

        {datasetsQuery.isPending ? (
          <Card className="flex items-center gap-3 p-5 text-sm text-[#B5C8CE]" role="status">
            <Loader2
              className="es-apply-spinner h-4 w-4 shrink-0 text-[#00B8FF]"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <span>Checking dataset status…</span>
          </Card>
        ) : datasetsQuery.isError ? (
          <Card
            role="alert"
            className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-center gap-2.5 text-sm text-[#FF7A59]">
              <AlertCircle className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span>Dataset status could not be refreshed.</span>
            </div>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => void datasetsQuery.refetch()}
            >
              <RefreshCw className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span>Retry</span>
            </Button>
          </Card>
        ) : datasets.length === 0 ? (
          <Card role="status" className="flex items-center gap-2.5 p-5 text-sm text-[#B5C8CE]">
            <Info className="h-4 w-4 shrink-0 text-[#8FA8AF]" strokeWidth={1.75} aria-hidden="true" />
            <span>No dataset status is available yet.</span>
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {datasets.map((dataset) => (
              <DatasetStatusCard key={dataset.id} dataset={dataset} />
            ))}
          </div>
        )}
      </section>

      {/* Plain-Language Glossary */}
      <section aria-label="Statistical and Earth-observation glossary">
        <GlossarySection />
      </section>
    </div>
  );
}
