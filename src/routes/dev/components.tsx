import {
  Activity,
  BookOpen,
  Compass,
  Database,
  Filter,
  Info,
  Layers,
  ShieldCheck,
} from "lucide-react";
import { useRef, useState } from "react";
import { useSearchParams } from "react-router";
import {
  ConfidencePill,
  EmptyState,
  ErrorState,
  Expander,
  LoadingState,
  MockBadge,
  PeriodSelect,
  ProvenanceBar,
  StaleBanner,
  StateView,
  StatusBadge,
  Stepper,
  type ConfidenceLevel,
  type StepperStep,
} from "@/components/domain";
import {
  Button,
  Card,
  Chip,
  EvidenceStatusChip,
  InPageTabs,
  Modal,
  Pill,
  RouteTabs,
  Select,
  SkeletonLoader,
  Toggle,
  Tooltip,
  type CardHeadingLevel,
} from "@/components/ui";
import type { UiRequestState } from "@/services/api/errors";
import type { DatasetStatus, Provenance } from "@/types/api";

const CATALOG_SECTIONS = [
  { id: "sec-button", label: "1. Button", group: "UI Primitives" },
  { id: "sec-card", label: "2. Card", group: "UI Primitives" },
  { id: "sec-pill-chip", label: "3–4. Pill & Chip", group: "UI Primitives" },
  { id: "sec-tabs", label: "9. RouteTabs & InPageTabs", group: "UI Primitives" },
  { id: "sec-select", label: "10. Select", group: "UI Primitives" },
  { id: "sec-toggle", label: "12. Toggle", group: "UI Primitives" },
  { id: "sec-tooltip", label: "13. Tooltip", group: "UI Primitives" },
  { id: "sec-modal", label: "14. Modal", group: "UI Primitives" },
  { id: "sec-expander", label: "15. Expander", group: "UI Primitives" },
  { id: "sec-skeleton", label: "16. SkeletonLoader", group: "UI Primitives" },
  { id: "sec-status-badge", label: "5. StatusBadge", group: "Domain Components" },
  { id: "sec-confidence-pill", label: "6. ConfidencePill", group: "Domain Components" },
  { id: "sec-provenance", label: "7. ProvenanceBar", group: "Domain Components" },
  { id: "sec-stepper", label: "8. Stepper", group: "Domain Components" },
  { id: "sec-period", label: "11. PeriodSelect", group: "Domain Components" },
  { id: "sec-empty-error-loading", label: "17–19. Empty, Error & Loading", group: "Domain Components" },
  { id: "sec-stale", label: "20. StaleBanner", group: "Domain Components" },
  { id: "sec-state-view", label: "21. StateView (7 States)", group: "Domain Components" },
  { id: "sec-mock-badge", label: "22. MockBadge", group: "Domain Components" },
] as const;

const SAMPLE_PROVENANCE: Provenance = {
  dataset_id: "gpm-imerg-v07",
  dataset_name: "NASA GPM IMERG Final Run",
  version: "V07B",
  agency: "NASA / JAXA",
  variable: "precipitation",
  unit: "mm/season",
  region_id: "sahel",
  period: { start_year: 1998, end_year: 2025 },
  time_resolution: "seasonal",
  method: "Modified Mann–Kendall (Hamed & Rao, 1998) + Theil–Sen slope",
  quality_control: "Gauge-calibrated monthly merges; 2014 TRMM-to-GPM homogeneity check logged.",
  limitations: [
    "Provisional Sahel subregion boxes; not hydrologically validated boundaries.",
    "Correlation and monotonic slope describe temporal consistency, not physical proof.",
  ],
  status: "verified",
  is_illustrative: true,
};

const DATASET_STATUSES: DatasetStatus[] = ["candidate", "verified", "acquired", "used"];
const CONFIDENCE_LEVELS: ConfidenceLevel[] = [
  "strong_support",
  "moderate_support",
  "limited_support",
  "inconclusive",
];
const ALL_UI_STATES: UiRequestState[] = [
  "loading",
  "no_data",
  "dataset_not_verified",
  "insufficient_observations",
  "non_significant",
  "error",
  "success",
];

const DEMO_STEPS: StepperStep[] = [
  { label: "Variable", status: "complete" },
  { label: "Region", status: "complete" },
  { label: "Period", status: "active" },
  { label: "Time series", status: "pending" },
  { label: "Dust overlay", status: "blocked", reason: "Dataset not verified" },
];

/**
 * Development-only Storybook-free component catalog at `/dev/components`.
 * Excluded from production builds via `import.meta.env.DEV` in the router.
 */
export function DevComponentsRoute() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [btnLoading, setBtnLoading] = useState(false);
  const [btnDownloaded, setBtnDownloaded] = useState(false);
  const [cardHeadingLevel, setCardHeadingLevel] = useState<CardHeadingLevel>("h3");
  const [selectedVariable, setSelectedVariable] = useState("precipitation");
  const [selectedRegion, setSelectedRegion] = useState("sahel");
  const [period, setPeriod] = useState({ startYear: 1998, endYear: 2025 });
  const [showTrendLine, setShowTrendLine] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [provenanceIllustrative, setProvenanceIllustrative] = useState(true);
  const [activeStateView, setActiveStateView] = useState<UiRequestState>("success");
  const [retryCount, setRetryCount] = useState(0);
  const demoApplyRef = useRef<HTMLButtonElement | null>(null);

  const mechParam = searchParams.get("mech") ?? "moisture";
  const activeMech =
    mechParam === "convection" || mechParam === "dust" ? mechParam : "moisture";

  function handleMechChange(next: "moisture" | "convection" | "dust") {
    const updated = new URLSearchParams(searchParams);
    updated.set("mech", next);
    setSearchParams(updated, { replace: true });
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <header className="surface-hero flex flex-col gap-2 p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="font-display text-[32px] font-bold leading-tight text-[#F2F5F7]">
            EarthSignal Component Catalog
          </h1>
          <Pill tone="warning">Dev build only</Pill>
        </div>
        <p className="max-w-3xl text-sm text-[#B5C8CE]">
          Interactive WCAG 2.2 AA workbench for all 22 Bioluminescence UI primitives and scientific
          domain components. Excluded from production bundles via static dev gating.
        </p>
      </header>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Sticky Jump-Navigation Index */}
        <aside
          aria-label="Component catalog index"
          className="surface-card flex flex-col gap-4 p-4 lg:sticky lg:top-20 lg:col-span-3"
        >
          {(["UI Primitives", "Domain Components"] as const).map((group) => (
            <nav key={group} aria-label={group} className="flex flex-col gap-1">
              <p className="px-2 pb-1 text-xs font-bold uppercase tracking-wider text-[#8FA8AF]">
                {group}
              </p>
              {CATALOG_SECTIONS.filter((s) => s.group === group).map((item) => (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  className="rounded-[8px] px-2.5 py-1.5 text-xs font-medium text-[#B5C8CE] hover:bg-[#04161A] hover:text-[#00B8FF] focus-visible:outline-2 focus-visible:outline-[#00B8FF] focus-visible:outline-offset-2"
                >
                  {item.label}
                </a>
              ))}
            </nav>
          ))}
        </aside>

        {/* Interactive Playgrounds */}
        <div className="flex flex-col gap-6 lg:col-span-9">
          {/* 1. Button */}
          <section id="sec-button">
            <Card heading="1. Button" headingLevel="h2">
              <div className="flex flex-col gap-4">
                <div className="flex flex-wrap items-center gap-3">
                  <Button variant="primary">Primary action</Button>
                  <Button variant="secondary">Secondary action</Button>
                  <Button variant="ghost">Ghost action</Button>
                  <Button
                    variant="download"
                    downloaded={btnDownloaded}
                    onClick={() => {
                      setBtnDownloaded(true);
                      window.setTimeout(() => setBtnDownloaded(false), 2000);
                    }}
                  >
                    {btnDownloaded ? "Downloaded" : "Download CSV"}
                  </Button>
                </div>

                <div className="flex flex-wrap items-center gap-3 border-t border-[#3E6B75] pt-4">
                  <Button
                    variant="primary"
                    loading={btnLoading}
                    loadingText="Calculating analysis…"
                    onClick={() => setBtnLoading(true)}
                  >
                    Trigger loading state
                  </Button>
                  {btnLoading && (
                    <Button variant="secondary" size="sm" onClick={() => setBtnLoading(false)}>
                      Stop loading
                    </Button>
                  )}
                  <Button
                    variant="secondary"
                    disabled
                    disabledReason="Select at least one subregion before comparing."
                  >
                    Disabled with reason
                  </Button>
                </div>
              </div>
            </Card>
          </section>

          {/* 2. Card */}
          <section id="sec-card">
            <Card heading="2. Card" headingLevel={cardHeadingLevel}>
              <div className="flex flex-col gap-3">
                <p className="text-sm text-[#B5C8CE]">
                  Flat surface container (#0B2228), 1px decorative border (#3E6B75), 12px radius,
                  with configurable semantic heading level (currently{" "}
                  <strong className="text-[#F2F5F7]">{cardHeadingLevel}</strong>).
                </p>
                <div className="flex flex-wrap gap-2">
                  {(["h2", "h3", "h4"] as const).map((lvl) => (
                    <Button
                      key={lvl}
                      size="sm"
                      variant={cardHeadingLevel === lvl ? "primary" : "secondary"}
                      onClick={() => setCardHeadingLevel(lvl)}
                    >
                      Use {lvl}
                    </Button>
                  ))}
                </div>
              </div>
            </Card>
          </section>

          {/* 3-4. Pill & Chip */}
          <section id="sec-pill-chip">
            <Card heading="3–4. Pill & Chip" headingLevel="h2">
              <div className="flex flex-col gap-4">
                <div className="flex flex-wrap items-center gap-2">
                  <Pill tone="default">JJAS Season</Pill>
                  <Pill tone="brand">Featured</Pill>
                  <Pill tone="supporting">Verified record</Pill>
                  <Pill tone="warning">Provisional</Pill>
                  <Pill tone="error">Failed request</Pill>
                  <Pill tone="muted">1998–2025</Pill>
                </div>
                <div className="flex flex-wrap items-center gap-2 border-t border-[#3E6B75] pt-4">
                  <Chip
                    tone="brand"
                    icon={<Filter className="h-3.5 w-3.5" strokeWidth={1.75} />}
                    label="Precipitation"
                  />
                  <Chip
                    tone="default"
                    icon={<Layers className="h-3.5 w-3.5" strokeWidth={1.75} />}
                    label="Sahel study area"
                  />
                  <EvidenceStatusChip status="Supporting" />
                  <EvidenceStatusChip status="Inconclusive" />
                  <EvidenceStatusChip status="Not yet evaluated" />
                </div>
              </div>
            </Card>
          </section>

          {/* 9. Tabs */}
          <section id="sec-tabs">
            <Card heading="9. Tabs (RouteTabs & InPageTabs)" headingLevel="h2">
              <div className="flex flex-col gap-5">
                <div>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#8FA8AF]">
                    RouteTabs (nav + anchor links + aria-current=&quot;page&quot;)
                  </p>
                  <RouteTabs
                    ariaLabel="Sample workspace routes"
                    items={[
                      { key: "trend", label: "Trend Explorer", to: "/workspace/trend", step: 1, current: true },
                      {
                        key: "atmosphere",
                        label: "Atmospheric Investigator",
                        to: "/workspace/atmosphere",
                        step: 2,
                        current: false,
                      },
                      {
                        key: "regional",
                        label: "Regional Comparison",
                        to: "/workspace/regional",
                        step: 3,
                        current: false,
                      },
                    ]}
                  />
                </div>

                <div className="border-t border-[#3E6B75] pt-4">
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#8FA8AF]">
                    InPageTabs (role=&quot;tablist&quot;, roving tabindex, Arrow / Home / End, writes ?mech=)
                  </p>
                  <InPageTabs
                    ariaLabel="Preview atmospheric mechanisms"
                    value={activeMech}
                    onValueChange={handleMechChange}
                    items={[
                      {
                        value: "moisture",
                        label: "Moisture",
                        description: "Integrated vapor transport",
                        content: (
                          <p className="rounded-[8px] border border-[#3E6B75] bg-[#04161A] p-3 text-xs text-[#B5C8CE]">
                            Active URL query: <code className="text-[#00B8FF]">?mech=moisture</code>
                          </p>
                        ),
                      },
                      {
                        value: "convection",
                        label: "Convection",
                        description: "Outgoing longwave radiation",
                        content: (
                          <p className="rounded-[8px] border border-[#3E6B75] bg-[#04161A] p-3 text-xs text-[#B5C8CE]">
                            Active URL query: <code className="text-[#00B8FF]">?mech=convection</code>
                          </p>
                        ),
                      },
                      {
                        value: "dust",
                        label: "Dust",
                        description: "Candidate aerosol optical depth",
                        content: (
                          <p className="rounded-[8px] border border-[#3E6B75] bg-[#04161A] p-3 text-xs text-[#B5C8CE]">
                            Active URL query: <code className="text-[#00B8FF]">?mech=dust</code>
                          </p>
                        ),
                      },
                    ]}
                  />
                </div>
              </div>
            </Card>
          </section>

          {/* 10. Select */}
          <section id="sec-select">
            <Card heading="10. Select (Radix + Disabled Tooltips)" headingLevel="h2">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Select
                  id="dev-variable-select"
                  label="Variable"
                  value={selectedVariable}
                  onValueChange={setSelectedVariable}
                  options={[
                    { value: "precipitation", label: "Precipitation (JJAS)" },
                    {
                      value: "temperature",
                      label: "Surface Temperature",
                      disabled: true,
                      disabledReason: "Not in MVP trend analysis",
                    },
                    {
                      value: "dust_aod",
                      label: "Dust Aerosol Optical Depth",
                      disabled: true,
                      disabledReason: "Dataset not verified",
                    },
                  ]}
                />

                <Select
                  id="dev-region-select"
                  label="Region"
                  value={selectedRegion}
                  onValueChange={setSelectedRegion}
                  options={[
                    { value: "sahel", label: "Sahel (Full study area)" },
                    { value: "western", label: "Western Sahel" },
                    { value: "central", label: "Central Sahel" },
                    { value: "eastern", label: "Eastern Sahel" },
                  ]}
                />
              </div>
            </Card>
          </section>

          {/* 12. Toggle */}
          <section id="sec-toggle">
            <Card heading="12. Toggle (role=&quot;switch&quot;)" headingLevel="h2">
              <div className="flex flex-wrap items-center gap-4">
                <Toggle
                  label="Toggle trend line"
                  checked={showTrendLine}
                  onCheckedChange={setShowTrendLine}
                />
                <span className="text-xs text-[#B5C8CE]">
                  Trend line overlay is currently{" "}
                  <strong className="text-[#F2F5F7]">{showTrendLine ? "visible" : "hidden"}</strong>.
                </span>
              </div>
            </Card>
          </section>

          {/* 13. Tooltip */}
          <section id="sec-tooltip">
            <Card heading="13. Tooltip (Hover + Focus + Escape + aria-describedby)" headingLevel="h2">
              <div className="flex flex-wrap items-center gap-4">
                <Tooltip content="Theil–Sen slope computes the median slope across all pairwise seasonal intervals and resists single-year outliers.">
                  <Button variant="secondary" size="sm">
                    <Info className="h-4 w-4 text-[#00B8FF]" strokeWidth={1.75} aria-hidden="true" />
                    <span>Hover or focus for Theil–Sen definition</span>
                  </Button>
                </Tooltip>
              </div>
            </Card>
          </section>

          {/* 14. Modal */}
          <section id="sec-modal">
            <Card heading="14. Modal (Radix Dialog)" headingLevel="h2">
              <Modal
                open={modalOpen}
                onOpenChange={setModalOpen}
                title="Methodology & Statistical Guardrails"
                description="Focus-trapped modal dialog; press Escape or Close to restore focus to trigger."
                trigger={
                  <Button variant="secondary">
                    <BookOpen className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                    <span>Open Methodology Modal</span>
                  </Button>
                }
              >
                <p className="text-sm leading-relaxed text-[#B5C8CE]">
                  EarthSignal evaluates 1998–2025 June–September rainfall with Modified Mann–Kendall
                  and Theil–Sen slopes. A non-significant p-value is a valid result and does not
                  prove that no change occurred.
                </p>
              </Modal>
            </Card>
          </section>

          {/* 15. Expander */}
          <section id="sec-expander">
            <Card heading="15. Expander (Radix Collapsible, 150ms)" headingLevel="h2">
              <Expander>
                <p className="text-sm text-[#B5C8CE]">
                  Default trigger label is &quot;Scientific details&quot; with maintained{" "}
                  <code>aria-expanded</code> and 150ms height transition.
                </p>
              </Expander>
            </Card>
          </section>

          {/* 16. SkeletonLoader */}
          <section id="sec-skeleton">
            <Card heading="16. SkeletonLoader (Static, Zero Pulsing)" headingLevel="h2">
              <SkeletonLoader label="Calculating analysis…" />
            </Card>
          </section>

          {/* 5. StatusBadge */}
          <section id="sec-status-badge">
            <Card heading="5. StatusBadge (Dataset Lifecycle)" headingLevel="h2">
              <div className="flex flex-wrap items-center gap-3">
                {DATASET_STATUSES.map((status) => (
                  <StatusBadge key={status} status={status} />
                ))}
              </div>
            </Card>
          </section>

          {/* 6. ConfidencePill */}
          <section id="sec-confidence-pill">
            <Card heading="6. ConfidencePill (4 Strict API Levels)" headingLevel="h2">
              <div className="flex flex-wrap items-center gap-3">
                {CONFIDENCE_LEVELS.map((level) => (
                  <ConfidencePill key={level} confidence={level} />
                ))}
              </div>
            </Card>
          </section>

          {/* 7. ProvenanceBar */}
          <section id="sec-provenance">
            <Card heading="7. ProvenanceBar (Collapsed by Default)" headingLevel="h2">
              <div className="flex flex-col gap-3">
                <Toggle
                  label="Illustrative mock data flag"
                  checked={provenanceIllustrative}
                  onCheckedChange={setProvenanceIllustrative}
                />
                <ProvenanceBar
                  provenance={{
                    ...SAMPLE_PROVENANCE,
                    is_illustrative: provenanceIllustrative,
                  }}
                />
              </div>
            </Card>
          </section>

          {/* 8. Stepper */}
          <section id="sec-stepper">
            <Card heading="8. Stepper (Ordered List + Visible Status Text)" headingLevel="h2">
              <Stepper steps={DEMO_STEPS} />
            </Card>
          </section>

          {/* 11. PeriodSelect */}
          <section id="sec-period">
            <Card heading="11. PeriodSelect (1998–2025, end >= start)" headingLevel="h2">
              <div className="flex flex-col gap-3">
                <PeriodSelect
                  idPrefix="dev-period"
                  startYear={period.startYear}
                  endYear={period.endYear}
                  onChange={setPeriod}
                />
                <p className="text-xs text-[#B5C8CE] tabular-nums">
                  Active window: <strong className="text-[#F2F5F7]">{period.startYear}–{period.endYear}</strong>
                </p>
              </div>
            </Card>
          </section>

          {/* 17-19. EmptyState, ErrorState, LoadingState */}
          <section id="sec-empty-error-loading">
            <Card heading="17–19. EmptyState, ErrorState & LoadingState" headingLevel="h2">
              <div className="flex flex-col gap-4">
                <EmptyState
                  icon={<Compass className="h-5 w-5 text-[#00B8FF]" strokeWidth={1.75} />}
                  heading="No verified data for this variable and period."
                  message="Select a verified 1998–2025 precipitation window to inspect seasonal trends."
                  actionLabel="Choose another period or variable."
                  onAction={() => setPeriod({ startYear: 1998, endYear: 2025 })}
                />
                <ErrorState
                  code="UPSTREAM_TIMEOUT"
                  timestamp="2026-10-04T12:00:00.000Z"
                  onRetry={() => setRetryCount((c) => c + 1)}
                />
                {retryCount > 0 && (
                  <p className="text-xs text-[#2DFFD0] tabular-nums">
                    Retry clicked {retryCount} time(s).
                  </p>
                )}
                <LoadingState />
              </div>
            </Card>
          </section>

          {/* 20. StaleBanner */}
          <section id="sec-stale">
            <Card heading="20. StaleBanner (Focuses Apply Button)" headingLevel="h2">
              <div className="flex flex-col gap-3">
                <StaleBanner applyButtonRef={demoApplyRef} />
                <div className="flex items-center gap-3">
                  <Button ref={demoApplyRef} variant="primary" size="md">
                    Target Apply Button
                  </Button>
                  <span className="text-xs text-[#B5C8CE]">
                    Click Apply in the banner above to move keyboard focus here.
                  </span>
                </div>
              </div>
            </Card>
          </section>

          {/* 21. StateView */}
          <section id="sec-state-view">
            <Card heading="21. StateView (All 7 States)" headingLevel="h2">
              <div className="flex flex-col gap-4">
                <div className="flex flex-wrap gap-2">
                  {ALL_UI_STATES.map((st) => (
                    <Button
                      key={st}
                      size="sm"
                      variant={activeStateView === st ? "primary" : "secondary"}
                      onClick={() => setActiveStateView(st)}
                    >
                      {st}
                    </Button>
                  ))}
                </div>
                <StateView
                  state={activeStateView}
                  errorCode="ANALYSIS_UNAVAILABLE"
                  errorTimestamp="2026-10-04T12:00:00.000Z"
                  onRetry={() => setActiveStateView("success")}
                  onNextAction={() => setActiveStateView("success")}
                >
                  <div className="surface-subcard flex items-center gap-3 p-4">
                    <Activity className="h-5 w-5 text-[#00B8FF]" strokeWidth={1.75} aria-hidden="true" />
                    <p className="text-sm text-[#F2F5F7]">
                      Child analysis panel (renders strictly for <strong>success</strong> and{" "}
                      <strong>non_significant</strong>).
                    </p>
                  </div>
                </StateView>
              </div>
            </Card>
          </section>

          {/* 22. MockBadge */}
          <section id="sec-mock-badge">
            <Card heading="22. MockBadge (Env-Gated + Dev Scenario Selector)" headingLevel="h2">
              <div className="flex flex-wrap items-center gap-4">
                <MockBadge forceVisible showScenarioSelector />
                <span className="inline-flex items-center gap-1.5 text-xs text-[#B5C8CE]">
                  <ShieldCheck className="h-4 w-4 text-[#2DFFD0]" strokeWidth={1.75} aria-hidden="true" />
                  <span>Production builds only render the pill when VITE_USE_MOCK=&quot;true&quot; (no selector).</span>
                </span>
                <span className="inline-flex items-center gap-1.5 text-xs text-[#8FA8AF]">
                  <Database className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                  <span>Scenario selector updates X-Mock-Scenario immediately.</span>
                </span>
              </div>
            </Card>
          </section>
        </div>
      </div>
    </div>
  );
}
