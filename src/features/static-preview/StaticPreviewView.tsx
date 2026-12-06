import {
  AlertTriangle,
  ArrowRight,
  ArrowUp,
  Check,
  Circle,
  Diamond,
  Download,
  FileText,
  Info,
  LineChart,
} from "lucide-react";
import { useState } from "react";
import { EarthSignalLogo, HeroGraticuleGlobeSvg } from "@/components/icons/MissionIllustrations";
import { Tooltip, TooltipProvider } from "@/components/ui/Tooltip";
import { ATTRIBUTION_FOOTER, SUBREGION_CAVEAT } from "@/lib/constants";

type PreviewPane = "all" | "overview" | "trend" | "report";

interface StaticPoint {
  year: number;
  observed: number;
  trend: number;
  upper: number;
  lower: number;
}

const STATIC_SERIES: StaticPoint[] = [
  { year: 1998, observed: 482, trend: 478, upper: 505, lower: 451 },
  { year: 2001, observed: 465, trend: 485, upper: 511, lower: 459 },
  { year: 2004, observed: 501, trend: 493, upper: 518, lower: 468 },
  { year: 2007, observed: 492, trend: 500, upper: 525, lower: 475 },
  { year: 2010, observed: 518, trend: 507, upper: 533, lower: 481 },
  { year: 2013, observed: 498, trend: 515, upper: 541, lower: 489 },
  { year: 2014, observed: 512, trend: 517, upper: 544, lower: 490 },
  { year: 2017, observed: 534, trend: 525, upper: 553, lower: 497 },
  { year: 2020, observed: 546, trend: 532, upper: 562, lower: 502 },
  { year: 2023, observed: 539, trend: 539, upper: 571, lower: 507 },
  { year: 2025, observed: 554, trend: 544, upper: 577, lower: 511 },
];

const STATIC_DATA_SOURCES = [
  {
    name: "NASA GPM IMERG",
    agency: "NASA GES DISC / Earthdata",
    version: "[version to verify]",
    coverage: "1998–2025 (JJAS)",
    status: "Verified" as const,
  },
  {
    name: "NASA MERRA-2",
    agency: "NASA GES DISC / Earthdata",
    version: "[version to verify]",
    coverage: "1998–2025 (JJAS)",
    status: "Verified" as const,
  },
  {
    name: "NASA MODIS Terra/Aqua",
    agency: "NASA Earthdata",
    version: "[version to verify]",
    coverage: "2000–2025",
    status: "Candidate" as const,
  },
  {
    name: "ESA/JAXA EarthCARE",
    agency: "ESA / JAXA",
    version: "[version to verify]",
    coverage: "2024–2025",
    status: "Acquired" as const,
  },
];

function IllustrativeStaticBadge() {
  return (
    <span className="inline-flex shrink-0 items-center rounded-full border border-[#FFD166] bg-[#04161A] px-2 py-0.5 text-xs font-semibold uppercase tracking-wide text-[#FFD166]">
      Illustrative
    </span>
  );
}

function StaticTrendChartSvg() {
  const width = 680;
  const height = 270;
  const padL = 56;
  const padR = 24;
  const padT = 24;
  const padB = 38;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const minYear = 1998;
  const maxYear = 2025;
  const minVal = 430;
  const maxVal = 590;

  const xFor = (year: number) => padL + ((year - minYear) / (maxYear - minYear)) * plotW;
  const yFor = (val: number) => padT + (1 - (val - minVal) / (maxVal - minVal)) * plotH;

  const observedLine = STATIC_SERIES.map(
    (p) => `${xFor(p.year).toFixed(1)},${yFor(p.observed).toFixed(1)}`
  ).join(" ");
  const trendLine = STATIC_SERIES.map(
    (p) => `${xFor(p.year).toFixed(1)},${yFor(p.trend).toFixed(1)}`
  ).join(" ");
  const bandPolygon = [
    ...STATIC_SERIES.map((p) => `${xFor(p.year).toFixed(1)},${yFor(p.upper).toFixed(1)}`),
    ...[...STATIC_SERIES]
      .reverse()
      .map((p) => `${xFor(p.year).toFixed(1)},${yFor(p.lower).toFixed(1)}`),
  ].join(" ");

  const x2014 = xFor(2014);

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label="Illustrative 1998 to 2025 JJAS seasonal precipitation line chart with Theil-Sen slope and 95 percent confidence band"
      className="h-auto w-full rounded-[12px] border border-[#3E6B75] bg-[#04161A] p-2"
    >
      {/* Horizontal reference grid */}
      {[450, 490, 530, 570].map((tick) => {
        const y = yFor(tick);
        return (
          <g key={tick}>
            <line
              x1={padL}
              y1={y}
              x2={width - padR}
              y2={y}
              stroke="#3E6B75"
              strokeDasharray="3 3"
            />
            <text
              x={padL - 8}
              y={y + 4}
              textAnchor="end"
              fill="#B5C8CE"
              fontSize="12"
              fontFamily="Inter Variable, Inter, sans-serif"
            >
              {tick}
            </text>
          </g>
        );
      })}

      {/* 95% confidence band */}
      <polygon points={bandPolygon} fill="#F2F5F7" fillOpacity="0.12" />

      {/* 2014 TRMM -> GPM breakpoint line */}
      <line
        x1={x2014}
        y1={padT}
        x2={x2014}
        y2={height - padB}
        stroke="#8FA8AF"
        strokeWidth="1.5"
        strokeDasharray="4 4"
      />
      <text
        x={x2014 + 6}
        y={padT + 14}
        fill="#F2F5F7"
        fontSize="12"
        fontFamily="Inter Variable, Inter, sans-serif"
      >
        2014 TRMM → GPM
      </text>

      {/* Series 1: Observed series (Aqua #00B8FF solid with circles) */}
      <polyline
        fill="none"
        stroke="#00B8FF"
        strokeWidth="2.5"
        strokeLinejoin="round"
        points={observedLine}
      />
      {STATIC_SERIES.map((pt) => (
        <circle
          key={pt.year}
          cx={xFor(pt.year)}
          cy={yFor(pt.observed)}
          r="3.5"
          fill="#00B8FF"
        />
      ))}

      {/* Series 2: Theil-Sen trend line (Gold #FFD166 dashed with squares) */}
      <polyline
        fill="none"
        stroke="#FFD166"
        strokeWidth="2.25"
        strokeDasharray="6 4"
        strokeLinecap="round"
        points={trendLine}
      />
      {STATIC_SERIES.filter((_, idx) => idx % 2 === 0).map((pt) => (
        <rect
          key={pt.year}
          x={xFor(pt.year) - 3}
          y={yFor(pt.trend) - 3}
          width="6"
          height="6"
          fill="#FFD166"
        />
      ))}

      {/* Year ticks */}
      {[1998, 2004, 2010, 2014, 2020, 2025].map((yr) => (
        <text
          key={yr}
          x={xFor(yr)}
          y={height - 12}
          textAnchor="middle"
          fill="#B5C8CE"
          fontSize="12"
          fontFamily="Inter Variable, Inter, sans-serif"
        >
          {yr}
        </text>
      ))}

      {/* Y-axis label */}
      <text
        x={14}
        y={padT + plotH / 2}
        textAnchor="middle"
        fill="#B5C8CE"
        fontSize="12"
        transform={`rotate(-90 14 ${padT + plotH / 2})`}
      >
        mm / JJAS season
      </text>
    </svg>
  );
}

export function StaticPreviewView() {
  const [activePane, setActivePane] = useState<PreviewPane>("all");

  const showOverview = activePane === "all" || activePane === "overview";
  const showTrend = activePane === "all" || activePane === "trend";
  const showReport = activePane === "all" || activePane === "report";

  function jumpToPane(target: Exclude<PreviewPane, "all">, elementId: string) {
    if (activePane !== "all") {
      setActivePane(target);
      return;
    }
    document.getElementById(elementId)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <TooltipProvider>
      <div className="min-h-screen bg-[#04161A] text-[#F2F5F7]">
      {/* Self-contained static top navigation (flat surface, zero blur, zero network calls) */}
      <header className="no-print sticky top-0 z-40 border-b border-[#3E6B75] bg-[#04161A]">
        <div className="mx-auto flex min-h-[64px] max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-2 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <EarthSignalLogo />
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#5C8A94] bg-[#0B2228] px-3 py-1 text-xs font-semibold text-[#00B8FF]">
              Static Preview · Offline Mode
            </span>
          </div>

          <nav
            aria-label="Static preview screen switcher"
            className="flex flex-wrap items-center gap-2"
          >
            {(
              [
                { id: "all", label: "All 3 Screens" },
                { id: "overview", label: "1. Overview" },
                { id: "trend", label: "2. Trend Explorer" },
                { id: "report", label: "3. Evidence Report" },
              ] as const
            ).map((tab) => {
              const selected = activePane === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setActivePane(tab.id)}
                  className={`min-h-[40px] cursor-pointer rounded-[8px] px-3 py-1.5 text-xs font-semibold ${
                    selected
                      ? "bg-[#00B8FF] text-[#0A0A0A]"
                      : "border border-[#5C8A94] bg-[#0B2228] text-[#F2F5F7] hover:border-[#00B8FF]"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-7xl flex-col gap-12 px-4 py-8 sm:px-6 lg:px-8">
        {/* SCREEN 1: OVERVIEW */}
        {showOverview && (
          <section
            id="preview-overview"
            aria-labelledby="static-overview-heading"
            className="flex flex-col gap-6"
          >
            <div className="no-print flex items-center justify-between border-b border-[#3E6B75] pb-2">
              <span className="font-display text-xs font-bold uppercase tracking-widest text-[#8FA8AF]">
                Screen 1 · Overview (/)
              </span>
              <span className="text-xs text-[#8FA8AF]">Self-contained · Zero network calls</span>
            </div>

            <div className="surface-hero p-6 sm:p-8 lg:p-12">
              <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
                <div className="flex flex-col gap-5 lg:col-span-7">
                  <p className="text-xs font-semibold uppercase tracking-widest text-[#8FA8AF]">
                    NASA Space Apps Challenge 2026 · 1998–2025 Observation Window
                  </p>
                  <h1
                    id="static-overview-heading"
                    className="font-display text-[32px] font-bold leading-tight tracking-tight text-[#F2F5F7]"
                  >
                    Understand what is changing on Earth. Investigate why.
                  </h1>
                  <p className="max-w-2xl text-base leading-relaxed text-[#B5C8CE]">
                    EarthSignal evaluates 1998–2025 June–September precipitation across the Sahel,
                    examines co-varying atmospheric variables, compares provisional subregions, and
                    compiles an Evidence Report without claiming causal proof.
                  </p>

                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => jumpToPane("trend", "preview-trend")}
                      className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-[8px] bg-[#00B8FF] px-5 py-2.5 text-sm font-semibold text-[#0A0A0A] hover:opacity-90"
                    >
                      <LineChart className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                      <span>Start Investigation</span>
                      <ArrowRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                    </button>

                    <button
                      type="button"
                      onClick={() => jumpToPane("report", "preview-report")}
                      className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-[8px] border border-[#5C8A94] bg-[#04161A] px-5 py-2.5 text-sm font-semibold text-[#F2F5F7] hover:border-[#00B8FF]"
                    >
                      <FileText className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                      <span>View Evidence Report</span>
                    </button>
                  </div>
                </div>

                <div className="lg:col-span-5">
                  <div className="h-[300px] rounded-[12px] border border-[#5C8A94] bg-[#04161A] p-3 sm:h-[340px]">
                    <HeroGraticuleGlobeSvg paused />
                  </div>
                  <p className="mt-2 text-center text-xs text-[#8FA8AF]">
                    Full study area (10°N–20°N, 18°W–20°E) · {SUBREGION_CAVEAT}
                  </p>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* SCREEN 2: TREND EXPLORER */}
        {showTrend && (
          <section
            id="preview-trend"
            aria-labelledby="static-trend-heading"
            className="flex flex-col gap-6"
          >
            <div className="no-print flex items-center justify-between border-b border-[#3E6B75] pb-2">
              <span className="font-display text-xs font-bold uppercase tracking-widest text-[#8FA8AF]">
                Screen 2 · Trend Explorer (/workspace/trend)
              </span>
              <span className="text-xs text-[#8FA8AF]">
                Precipitation · Full study area · 1998–2025
              </span>
            </div>

            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2
                  id="static-trend-heading"
                  className="font-display text-2xl font-bold text-[#F2F5F7]"
                >
                  Trend Explorer
                </h2>
                <p className="mt-1 text-sm text-[#B5C8CE]">
                  Precipitation · Full study area · 1998–2025 · JJAS (June–September)
                </p>
              </div>
              <IllustrativeStaticBadge />
            </div>

            {/* Static parameter bar */}
            <div className="surface-card-elevated grid grid-cols-1 gap-3 p-4 sm:grid-cols-3">
              <div className="surface-subcard px-3 py-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#8FA8AF]">
                  Variable
                </p>
                <p className="text-sm font-bold text-[#F2F5F7]">Seasonal Precipitation (JJAS)</p>
              </div>
              <div className="surface-subcard px-3 py-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#8FA8AF]">
                  Study Region
                </p>
                <p className="text-sm font-bold text-[#F2F5F7]">Full study area</p>
              </div>
              <div className="surface-subcard px-3 py-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#8FA8AF]">
                  Analysis Period
                </p>
                <p className="text-sm font-bold text-[#F2F5F7] tabular-nums">
                  1998–2025 (28 seasons)
                </p>
              </div>
            </div>

            {/* Two-column Trend Dashboard */}
            <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-12">
              <div className="surface-card-elevated flex flex-col gap-4 p-5 xl:col-span-8">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-display text-lg font-bold text-[#F2F5F7]">
                      JJAS Seasonal Precipitation Time Series (1998–2025)
                    </h3>
                    <p className="text-xs text-[#B5C8CE]">
                      Observed seasonal totals (Aqua solid circle) with Theil–Sen slope (Gold
                      dashed square) and 95% CI band
                    </p>
                  </div>
                  <IllustrativeStaticBadge />
                </div>

                <StaticTrendChartSvg />

                <div className="flex flex-wrap items-center gap-4 border-t border-[#3E6B75] pt-3 text-xs text-[#8FA8AF]">
                  <span className="inline-flex items-center gap-1.5 text-[#F2F5F7]">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#00B8FF]" aria-hidden="true" />
                    Observed JJAS total
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-[#F2F5F7]">
                    <span
                      className="h-0.5 w-4 border-t-2 border-dashed border-[#FFD166]"
                      aria-hidden="true"
                    />
                    Theil–Sen trend line
                  </span>
                  <span>Dashed marker: 2014 TRMM → GPM sensor transition</span>
                </div>
              </div>

              {/* 4 Statistic Cards: Direction, Sen's Slope, p-value, CI */}
              <aside
                aria-label="Trend statistic cards"
                className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:col-span-4 xl:grid-cols-1"
              >
                <article className="surface-card surface-selected p-4">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#B5C8CE]">
                      Direction
                    </p>
                    <div className="flex items-center gap-1.5">
                      <IllustrativeStaticBadge />
                      <Tooltip content="Descriptive monotonic direction derived from the Modified Mann–Kendall rank test. Always rendered in neutral pearl with directional arrows.">
                        <button
                          type="button"
                          aria-label="About Direction"
                          className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-[8px] border border-[#5C8A94] bg-[#04161A] text-[#B5C8CE] hover:border-[#00B8FF] hover:text-[#F2F5F7]"
                        >
                          <Info className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                        </button>
                      </Tooltip>
                    </div>
                  </div>
                  <p className="mt-2 inline-flex items-center gap-2 text-lg font-bold text-[#F2F5F7]">
                    <ArrowUp className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
                    <span>Increasing tendency</span>
                  </p>
                  <p className="mt-1 text-xs text-[#8FA8AF]">
                    Positive monotonic tendency over 1998–2025 JJAS (descriptive only).
                  </p>
                </article>

                <article className="surface-card-elevated p-4">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#B5C8CE]">
                      Sen&apos;s Slope
                    </p>
                    <div className="flex items-center gap-1.5">
                      <IllustrativeStaticBadge />
                      <Tooltip content="Non-parametric median slope across all pairwise seasonal intervals, resistant to extreme single-year anomalies.">
                        <button
                          type="button"
                          aria-label="About Sen's Slope"
                          className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-[8px] border border-[#5C8A94] bg-[#04161A] text-[#B5C8CE] hover:border-[#00B8FF] hover:text-[#F2F5F7]"
                        >
                          <Info className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                        </button>
                      </Tooltip>
                    </div>
                  </div>
                  <p className="mt-2 text-2xl font-bold text-[#F2F5F7] tabular-nums">
                    +2.45 <span className="text-xs font-normal text-[#8FA8AF]">mm/season/yr</span>
                  </p>
                  <p className="mt-1 text-xs text-[#8FA8AF]">
                    Median pairwise slope across 28 JJAS seasons (+66.2 mm cumulative).
                  </p>
                </article>

                <article className="surface-card-elevated p-4">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#B5C8CE]">
                      p-value
                    </p>
                    <div className="flex items-center gap-1.5">
                      <IllustrativeStaticBadge />
                      <Tooltip content="Two-sided probability from the Hamed & Rao (1998) Modified Mann–Kendall rank test adjusted for autocorrelation.">
                        <button
                          type="button"
                          aria-label="About p-value"
                          className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-[8px] border border-[#5C8A94] bg-[#04161A] text-[#B5C8CE] hover:border-[#00B8FF] hover:text-[#F2F5F7]"
                        >
                          <Info className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                        </button>
                      </Tooltip>
                    </div>
                  </div>
                  <p className="mt-2 text-2xl font-bold text-[#F2F5F7] tabular-nums">0.0084</p>
                  <p className="mt-1 text-xs text-[#8FA8AF]">
                    Modified Mann–Kendall (z = 2.64, autocorrelation-adjusted).
                  </p>
                </article>

                <article className="surface-card-elevated p-4">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#B5C8CE]">
                      CI (95%)
                    </p>
                    <div className="flex items-center gap-1.5">
                      <IllustrativeStaticBadge />
                      <Tooltip content="Two-sided 95% confidence interval bounding the true median annual slope estimate.">
                        <button
                          type="button"
                          aria-label="About CI (95%)"
                          className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-[8px] border border-[#5C8A94] bg-[#04161A] text-[#B5C8CE] hover:border-[#00B8FF] hover:text-[#F2F5F7]"
                        >
                          <Info className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                        </button>
                      </Tooltip>
                    </div>
                  </div>
                  <p className="mt-2 text-2xl font-bold text-[#F2F5F7] tabular-nums">
                    +0.82 to +4.10
                  </p>
                  <p className="mt-1 text-xs text-[#8FA8AF]">
                    mm/season/yr two-sided Sen&apos;s slope confidence interval.
                  </p>
                </article>
              </aside>
            </div>

            {/* Provenance Footer */}
            <footer
              aria-label="Provenance"
              className="surface-subcard flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs text-[#B5C8CE]"
            >
              <div className="flex flex-wrap items-center gap-3">
                <span className="font-display font-bold uppercase tracking-wider text-[#F2F5F7]">
                  Provenance
                </span>
                <span>Dataset: NASA GPM IMERG ([version to verify])</span>
                <span className="inline-flex items-center gap-1 rounded-full border border-[#2DFFD0] bg-[#04161A] px-2.5 py-0.5 font-semibold text-[#2DFFD0]">
                  <Check className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                  Verified
                </span>
                <span>Window: 1998–2025 (JJAS)</span>
                <span className="tabular-nums">Completeness: 98.4%</span>
              </div>
              <IllustrativeStaticBadge />
            </footer>
          </section>
        )}

        {/* SCREEN 3: EVIDENCE REPORT */}
        {showReport && (
          <section
            id="preview-report"
            aria-labelledby="static-report-heading"
            className="flex flex-col gap-6"
          >
            <div className="no-print flex items-center justify-between border-b border-[#3E6B75] pb-2">
              <span className="font-display text-xs font-bold uppercase tracking-widest text-[#8FA8AF]">
                Screen 3 · Evidence Report (/report)
              </span>
              <span className="text-xs text-[#8FA8AF]">
                Print-ready synthesis · Bioluminescence dark theme
              </span>
            </div>

            <div className="mx-auto flex w-full max-w-[880px] flex-col gap-5">
              <div className="no-print flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2
                    id="static-report-heading"
                    className="font-display text-2xl font-bold text-[#F2F5F7]"
                  >
                    Evidence Report
                  </h2>
                  <p className="mt-1 text-sm text-[#B5C8CE]">
                    Precipitation · Full study area · 1998–2025
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-[8px] bg-[#00B8FF] px-5 py-2.5 text-sm font-semibold text-[#0A0A0A] hover:opacity-90"
                >
                  <Download className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                  <span>Download PDF</span>
                </button>
              </div>

              <article className="surface-card-elevated flex flex-col gap-7 p-6 sm:p-10">
                <div
                  role="note"
                  className="flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-[#FFD166] bg-[#04161A] px-4 py-3 text-xs font-semibold text-[#F2F5F7]"
                >
                  <span>
                    ILLUSTRATIVE STATIC PREVIEW — Placeholder observational values displayed for
                    layout and accessibility review.
                  </span>
                  <IllustrativeStaticBadge />
                </div>

                <header className="border-b border-[#3E6B75] pb-5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#8FA8AF]">
                    EarthSignal · JJAS (June–September)
                  </p>
                  <h3 className="mt-1 font-display text-2xl font-bold text-[#F2F5F7]">
                    Sahel Precipitation &amp; Atmospheric Evidence Synthesis (1998–2025)
                  </h3>
                </header>

                <section className="flex flex-col gap-2">
                  <h4 className="font-display text-lg font-bold text-[#F2F5F7]">
                    Executive Summary
                  </h4>
                  <p className="text-sm leading-relaxed text-[#B5C8CE]">
                    Across 1998–2025 JJAS seasons in the Full study area, illustrative GPM IMERG
                    precipitation records exhibit an increasing monotonic tendency (+2.45
                    mm/season/yr, Modified Mann–Kendall p = 0.0084). Co-varying atmospheric moisture
                    flux and convective instability align with observed regional timing, while
                    candidate dust–radiation metrics remain uncomputed and unverified.
                  </p>
                </section>

                <section className="flex flex-col gap-3">
                  <h4 className="font-display text-lg font-bold text-[#F2F5F7]">Data Sources</h4>
                  <div
                    tabIndex={0}
                    role="region"
                    aria-label="Static preview data sources table"
                    className="overflow-x-auto rounded-[8px] border border-[#5C8A94] bg-[#04161A]"
                  >
                    <table className="w-full border-collapse text-left text-xs">
                      <thead className="bg-[#0B2228] text-[#B5C8CE]">
                        <tr>
                          <th className="px-3 py-2.5 font-semibold">Dataset</th>
                          <th className="px-3 py-2.5 font-semibold">Agency</th>
                          <th className="px-3 py-2.5 font-semibold">Version</th>
                          <th className="px-3 py-2.5 font-semibold">Coverage</th>
                          <th className="px-3 py-2.5 font-semibold">Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {STATIC_DATA_SOURCES.map((ds) => (
                          <tr
                            key={ds.name}
                            className="border-t border-[#3E6B75] text-[#F2F5F7]"
                          >
                            <td className="px-3 py-2.5 font-semibold">{ds.name}</td>
                            <td className="px-3 py-2.5 text-[#B5C8CE]">{ds.agency}</td>
                            <td className="px-3 py-2.5 text-[#B5C8CE]">{ds.version}</td>
                            <td className="px-3 py-2.5 text-[#B5C8CE] tabular-nums">
                              {ds.coverage}
                            </td>
                            <td className="px-3 py-2.5">
                              <span
                                className={`inline-flex items-center gap-1 rounded-full border bg-[#04161A] px-2.5 py-0.5 font-semibold ${
                                  ds.status === "Verified"
                                    ? "border-[#2DFFD0] text-[#2DFFD0]"
                                    : ds.status === "Acquired"
                                      ? "border-[#00B8FF] text-[#00B8FF]"
                                      : "border-[#5C8A94] text-[#B5C8CE]"
                                }`}
                              >
                                {ds.status === "Verified" ? (
                                  <Check className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                                ) : ds.status === "Acquired" ? (
                                  <Diamond
                                    className="h-4 w-4"
                                    strokeWidth={1.75}
                                    aria-hidden="true"
                                  />
                                ) : (
                                  <Circle
                                    className="h-4 w-4"
                                    strokeWidth={1.75}
                                    aria-hidden="true"
                                  />
                                )}
                                {ds.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>

                <section className="flex flex-col gap-3">
                  <h4 className="font-display text-lg font-bold text-[#F2F5F7]">Trend Results</h4>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div className="surface-subcard p-4">
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#8FA8AF]">
                        Sen&apos;s Slope
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-2">
                        <span className="text-lg font-bold text-[#F2F5F7] tabular-nums">
                          +2.45 mm/season/yr
                        </span>
                        <IllustrativeStaticBadge />
                      </div>
                    </div>

                    <div className="surface-subcard p-4">
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#8FA8AF]">
                        p-value
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-2">
                        <span className="text-lg font-bold text-[#F2F5F7] tabular-nums">
                          0.0084
                        </span>
                        <IllustrativeStaticBadge />
                      </div>
                    </div>

                    <div className="surface-subcard p-4">
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#8FA8AF]">
                        95% Confidence Interval
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-2">
                        <span className="text-lg font-bold text-[#F2F5F7] tabular-nums">
                          +0.82 to +4.10
                        </span>
                        <IllustrativeStaticBadge />
                      </div>
                    </div>
                  </div>
                </section>

                <section className="flex flex-col gap-3">
                  <h4 className="font-display text-lg font-bold text-[#F2F5F7]">
                    Atmospheric Evidence
                  </h4>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="surface-subcard p-4">
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-display text-sm font-bold text-[#F2F5F7]">
                          Moisture transport convergence
                        </p>
                        <span className="inline-flex items-center gap-1 rounded-full border border-[#2DFFD0] bg-[#04161A] px-2.5 py-0.5 text-xs font-semibold text-[#2DFFD0]">
                          <Check className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                          Supporting
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-[#B5C8CE] tabular-nums">
                        NASA MERRA-2 ([version to verify]) · r = +0.64 (illustrative, p = 0.0012).
                      </p>
                    </div>

                    <div className="surface-subcard p-4">
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-display text-sm font-bold text-[#F2F5F7]">
                          Dust–radiation interaction (candidate mechanism)
                        </p>
                        <span className="inline-flex items-center gap-1 rounded-full border border-[#5C8A94] bg-[#04161A] px-2.5 py-0.5 text-xs font-semibold text-[#B5C8CE]">
                          <Circle className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                          Not yet evaluated
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-[#B5C8CE]">
                        NASA MODIS Terra/Aqua candidate record; ESA/JAXA EarthCARE 2024–2025 vertical
                        curtain only.
                      </p>
                    </div>
                  </div>
                </section>

                <section className="flex flex-col gap-2">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h4 className="font-display text-lg font-bold text-[#F2F5F7]">
                      Regional Breakdown
                    </h4>
                    <span className="text-xs text-[#8FA8AF]">{SUBREGION_CAVEAT}</span>
                  </div>
                  <p className="text-sm text-[#B5C8CE] tabular-nums">
                    Western Sahel (+1.95 mm/season/yr), Central Sahel (+2.68 mm/season/yr), and
                    Eastern Sahel (+2.12 mm/season/yr) — illustrative values pending boundary
                    validation.
                  </p>
                </section>

                <section className="flex flex-col gap-2 border-t border-[#3E6B75] pt-4">
                  <div className="flex items-center gap-2">
                    <AlertTriangle
                      className="h-4 w-4 text-[#FFD166]"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                    <h4 className="font-display text-lg font-bold text-[#F2F5F7]">
                      Scientific Limitations
                    </h4>
                  </div>
                  <ul className="list-disc space-y-1 pl-5 text-sm text-[#B5C8CE]">
                    <li>
                      Statistical trend tests and co-varying atmospheric comparisons do not
                      establish physical causation.
                    </li>
                    <li>
                      Subregion boundaries are provisional ({SUBREGION_CAVEAT}).
                    </li>
                    <li>
                      2014 marks the TRMM to GPM IMERG sensor transition and requires homogeneity
                      screening.
                    </li>
                  </ul>
                  <p className="mt-2 flex items-center gap-1.5 text-xs text-[#8FA8AF]">
                    <Info className="h-4 w-4 shrink-0 text-[#00B8FF]" strokeWidth={1.75} aria-hidden="true" />
                    <span>{ATTRIBUTION_FOOTER}</span>
                  </p>
                </section>
              </article>
            </div>
          </section>
        )}
      </main>
      </div>
    </TooltipProvider>
  );
}
