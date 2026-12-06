import { ArrowLeft, ArrowRight, Clock, SlidersHorizontal } from "lucide-react";
import { useEffect } from "react";
import { Link, Outlet, useLocation, useNavigate } from "react-router";
import { WORKSPACE_STEPS, resolveWorkspaceStep } from "@/app/routeConfig";
import { Pill } from "@/components/ui/Pill";
import { Select } from "@/components/ui/Select";
import { RouteTabs } from "@/components/ui/Tabs";
import { useDraftStore, type WorkspaceTabPath } from "@/features/investigation/draftStore";
import { useAppliedParams } from "@/hooks/useAppliedParams";
import { ANALYSIS_PERIOD } from "@/lib/constants";

export function WorkspaceLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const activeStep = resolveWorkspaceStep(location.pathname);
  const search = location.search;

  const { applied, isFeaturedDefault } = useAppliedParams();
  const lastRunAt = useDraftStore((s) => s.lastRunAt);
  const hasComputedTrend = useDraftStore((s) => s.hasComputedTrend);
  const setLastWorkspaceTab = useDraftStore((s) => s.setLastWorkspaceTab);

  useEffect(() => {
    const tabPath = activeStep.to as WorkspaceTabPath;
    setLastWorkspaceTab(tabPath, search);
  }, [activeStep.to, search, setLastWorkspaceTab]);

  const formattedRunTime = (() => {
    if (!hasComputedTrend || !lastRunAt) return "Not yet run";
    const dt = new Date(lastRunAt);
    if (Number.isNaN(dt.getTime())) return lastRunAt;
    return `${dt.toISOString().slice(0, 16).replace("T", " ")} UTC`;
  })();

  const previousLink =
    activeStep.key === "trend"
      ? { label: "Back: Overview", to: "/" }
      : activeStep.key === "atmosphere"
        ? { label: "Previous: Trend Explorer", to: `/workspace/trend${search}` }
        : { label: "Previous: Atmospheric Investigator", to: `/workspace/atmosphere${search}` };

  const nextLink =
    activeStep.key === "trend"
      ? {
          label: "Next: Atmospheric Investigator",
          to: `/workspace/atmosphere${search}`,
          isReport: false,
        }
      : activeStep.key === "atmosphere"
        ? {
            label: "Next: Regional Comparison",
            to: `/workspace/regional${search}`,
            isReport: false,
          }
        : {
            label: "Generate Evidence Report",
            to: "/report",
            isReport: true,
          };

  return (
    <div className="flex min-w-0 flex-col gap-6">
      {/* Workspace Header: Investigation Name + Featured/Custom Pill + Analysis-Run Time */}
      <header className="surface-card flex flex-wrap items-center justify-between gap-4 p-4 sm:p-5">
        <div className="flex min-w-0 flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <p className="font-display text-lg font-bold text-[#F2F5F7]">
              Sahel Precipitation Investigation
            </p>
            <Pill tone={isFeaturedDefault ? "brand" : "warning"}>
              {isFeaturedDefault ? "Featured investigation" : "Custom analysis"}
            </Pill>
          </div>
          <p className="text-xs text-[#B5C8CE]">
            Season: {ANALYSIS_PERIOD.seasonLabel} · {ANALYSIS_PERIOD.startYear}–
            {ANALYSIS_PERIOD.endYear} observation window
          </p>
        </div>

        <div className="flex w-full flex-wrap items-center justify-between gap-3 text-xs text-[#8FA8AF] sm:w-auto sm:justify-end">
          <span className="inline-flex items-center gap-1.5 tabular-nums">
            <Clock className="h-4 w-4 shrink-0 text-[#00B8FF]" strokeWidth={1.75} aria-hidden="true" />
            <span>Analysis run: {formattedRunTime}</span>
          </span>
          <Link
            to="/report"
            className="no-print inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-[8px] border border-[#5C8A94] bg-[#04161A] px-3.5 py-2 font-semibold text-[#F2F5F7] hover:border-[#00B8FF] w-full sm:w-auto"
          >
            <span>Generate Evidence Report</span>
            <ArrowRight className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          </Link>
        </div>
      </header>

      {/* Mobile Select enhancement for Workspace sections (< 768px) */}
      <div className="no-print md:hidden">
        <Select
          id="workspace-section-select"
          label="Workspace section"
          value={activeStep.to}
          onValueChange={(nextPath) => {
            void navigate(`${nextPath}${search}`);
          }}
          options={WORKSPACE_STEPS.map((step) => ({
            value: step.to,
            label: `${step.step}. ${step.label}`,
          }))}
        />
      </div>

      {/* Route-based Workspace Tab Navigation (stays in DOM at all widths for crawlers & AT) */}
      <RouteTabs
        ariaLabel="Workspace sections"
        className="sr-only md:not-sr-only md:flex"
        items={WORKSPACE_STEPS.map((step) => ({
          key: step.key,
          label: step.label,
          to: `${step.to}${search}`,
          step: step.step,
          current: step.key === activeStep.key,
        }))}
      />

      {/* Global Control Bar container slot (active applied query summary) */}
      <section
        aria-label="Global workspace control bar"
        className="no-print flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-[#3E6B75] bg-[#0B2228] px-4 py-2.5 text-xs text-[#B5C8CE]"
      >
        <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
          <SlidersHorizontal
            className="h-4 w-4 shrink-0 text-[#00B8FF]"
            strokeWidth={1.75}
            aria-hidden="true"
          />
          <span className="font-semibold text-[#F2F5F7]">Applied parameters:</span>
          <span className="break-words tabular-nums">
            variable={applied.variable} · region={applied.regionId} · period={applied.startYear}–
            {applied.endYear}
          </span>
        </div>
        <span className="text-[#8FA8AF]">URL-backed applied state · 1998–2025 window</span>
      </section>

      {/* Active Workspace Tab View */}
      <Outlet />

      {/* Single Previous / Next Footer */}
      <nav
        aria-label="Workspace step navigation"
        className="no-print flex flex-col gap-3 border-t border-[#3E6B75] pt-6 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between"
      >
        <Link
          to={previousLink.to}
          className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-[8px] border border-[#5C8A94] bg-[#0B2228] px-4 py-2 text-sm font-medium text-[#F2F5F7] sm:w-auto"
        >
          <ArrowLeft className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          <span>{previousLink.label}</span>
        </Link>

        <Link
          to={nextLink.to}
          className={`inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-[8px] px-5 py-2 text-sm font-semibold sm:w-auto ${
            nextLink.isReport
              ? "bg-[#00B8FF] text-[#0A0A0A]"
              : "border border-[#5C8A94] bg-[#0B2228] text-[#F2F5F7]"
          }`}
        >
          <span>{nextLink.label}</span>
          <ArrowRight className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
        </Link>
      </nav>
    </div>
  );
}
