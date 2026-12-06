import { Compass, FileText, LineChart, PanelLeftOpen } from "lucide-react";
import { useRef, useState } from "react";
import { Link, useLocation } from "react-router";
import {
  PRIMARY_NAV_ITEMS,
  resolvePrimarySection,
  type PrimarySectionKey,
} from "@/app/routeConfig";
import { StatusBadge } from "@/components/domain/StatusBadge";
import { Sheet } from "@/components/ui/Sheet";
import { Tooltip } from "@/components/ui/Tooltip";
import { cn } from "@/lib/utils";
import type { Dataset } from "@/types/api";

interface SidebarProps {
  datasets: Dataset[];
  onNavigate?: () => void;
  className?: string;
}

function SectionIcon({ section }: { section: PrimarySectionKey }) {
  if (section === "overview") {
    return <Compass className="h-5 w-5 shrink-0" strokeWidth={1.75} aria-hidden="true" />;
  }
  if (section === "workspace") {
    return <LineChart className="h-5 w-5 shrink-0" strokeWidth={1.75} aria-hidden="true" />;
  }
  return <FileText className="h-5 w-5 shrink-0" strokeWidth={1.75} aria-hidden="true" />;
}

/**
 * Primary navigation sidebar (240px on Desktop >= 1280px, or embedded inside Sheet overlays):
 * - Exactly three navigation items: Overview (/), Investigation Workspace (/workspace/trend), Evidence Report (/report).
 * - Below them: read-only dataset status list populated from the datasets API.
 * - No other items.
 */
export function Sidebar({ datasets, onNavigate, className }: SidebarProps) {
  const location = useLocation();
  const activeSection = resolvePrimarySection(location.pathname);

  return (
    <aside
      aria-label="Primary navigation and dataset status"
      className={cn(
        "no-print flex w-[240px] shrink-0 flex-col gap-6 border-r border-[#3E6B75] bg-[#0B2228] p-4",
        className
      )}
    >
      <nav aria-label="Primary navigation" className="flex flex-col gap-1.5">
        {PRIMARY_NAV_ITEMS.map((item) => {
          const isActive = activeSection === item.key;
          const target =
            item.key === "workspace" && location.search
              ? `${item.to}${location.search}`
              : item.to;

          return (
            <Link
              key={item.key}
              to={target}
              aria-current={isActive ? "page" : undefined}
              onClick={onNavigate}
              className={`flex min-h-[44px] min-w-[44px] items-center gap-2.5 rounded-[8px] border px-3 py-2 text-sm font-medium ${
                isActive
                  ? "border-[#00B8FF] bg-[#04161A] font-semibold text-[#F2F5F7]"
                  : "border-transparent text-[#B5C8CE] hover:border-[#5C8A94] hover:bg-[#04161A] hover:text-[#F2F5F7]"
              }`}
            >
              <SectionIcon section={item.key} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Read-only Dataset Status List populated from the API */}
      <section
        aria-label="Dataset status list"
        className="flex flex-col gap-2.5 border-t border-[#3E6B75] pt-4"
      >
        <h2 className="font-display text-xs font-bold uppercase tracking-wider text-[#8FA8AF]">
          Dataset Status
        </h2>
        {datasets.length === 0 ? (
          <p className="text-xs text-[#8FA8AF]">Checking dataset status…</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {datasets.map((dataset) => (
              <li
                key={dataset.id}
                className="rounded-[8px] border border-[#3E6B75] bg-[#04161A] p-2.5"
              >
                <p className="text-xs font-semibold text-[#F2F5F7]">{dataset.name}</p>
                <div className="mt-1.5 flex items-center justify-between gap-2">
                  <span className="text-xs text-[#8FA8AF] tabular-nums">
                    {dataset.temporal_coverage.start}–{dataset.temporal_coverage.end}
                  </span>
                  <StatusBadge status={dataset.status} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </aside>
  );
}

/**
 * Tablet-only (768px–1279px) 56px collapsed icon rail with an aria-expanded toggle button
 * that expands to a 240px focus-trapped Sheet overlay (Escape closes, focus returns to toggle).
 */
export function TabletIconRail({ datasets }: { datasets: Dataset[] }) {
  const [expanded, setExpanded] = useState(false);
  const toggleRef = useRef<HTMLButtonElement | null>(null);
  const location = useLocation();
  const activeSection = resolvePrimarySection(location.pathname);

  return (
    <aside
      aria-label="Collapsed tablet navigation rail"
      className="no-print hidden w-[56px] shrink-0 flex-col items-center gap-3 border-r border-[#3E6B75] bg-[#0B2228] px-1.5 py-3 md:flex xl:hidden"
    >
      <Tooltip content="Expand navigation sidebar" side="right">
        <button
          ref={toggleRef}
          type="button"
          aria-label="Expand navigation sidebar"
          aria-expanded={expanded}
          onClick={() => setExpanded((prev) => !prev)}
          className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-[8px] border border-[#5C8A94] bg-[#04161A] text-[#F2F5F7] hover:border-[#00B8FF]"
        >
          <PanelLeftOpen className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
        </button>
      </Tooltip>

      <nav aria-label="Tablet icon navigation" className="flex flex-col items-center gap-2">
        {PRIMARY_NAV_ITEMS.map((item) => {
          const isActive = activeSection === item.key;
          const target =
            item.key === "workspace" && location.search
              ? `${item.to}${location.search}`
              : item.to;

          return (
            <Tooltip key={item.key} content={item.label} side="right">
              <Link
                to={target}
                aria-label={item.label}
                aria-current={isActive ? "page" : undefined}
                className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[8px] border ${
                  isActive
                    ? "border-[#00B8FF] bg-[#04161A] text-[#00B8FF]"
                    : "border-transparent text-[#B5C8CE] hover:border-[#5C8A94] hover:bg-[#04161A] hover:text-[#F2F5F7]"
                }`}
              >
                <SectionIcon section={item.key} />
              </Link>
            </Tooltip>
          );
        })}
      </nav>

      <Sheet
        open={expanded}
        onOpenChange={setExpanded}
        title="EarthSignal"
        variant="rail"
        returnFocusRef={toggleRef}
      >
        <Sidebar
          datasets={datasets}
          onNavigate={() => setExpanded(false)}
          className="w-full border-r-0 bg-transparent p-0"
        />
      </Sheet>
    </aside>
  );
}
