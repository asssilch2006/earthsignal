import { useQuery } from "@tanstack/react-query";
import { Info } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Outlet, useLocation } from "react-router";
import { resolveBreadcrumbs } from "@/app/routeConfig";
import { Breadcrumb } from "@/components/layout/Breadcrumb";
import { Sidebar, TabletIconRail } from "@/components/layout/Sidebar";
import { TopBar } from "@/components/layout/TopBar";
import { useAppliedParams, useSyncDraftWithUrl } from "@/hooks/useAppliedParams";
import { ATTRIBUTION_FOOTER } from "@/lib/constants";
import { fetchDatasets } from "@/services/api/endpoints";
import { MOCK_DATASETS } from "@/services/mocks/fixtures/datasets";
import type { Dataset } from "@/types/api";

interface RootShellProps {
  datasets?: Dataset[];
  children?: ReactNode;
}

export function RootShell({ datasets: providedDatasets, children }: RootShellProps) {
  const location = useLocation();
  useSyncDraftWithUrl();
  const { wasAdjusted } = useAppliedParams();

  const mainRef = useRef<HTMLElement | null>(null);
  const prevPathRef = useRef<string>(location.pathname);
  const [routeAnnouncement, setRouteAnnouncement] = useState("");

  // Focus moves cleanly to page h1 after client-side route navigation so focus is never lost.
  useEffect(() => {
    if (prevPathRef.current === location.pathname) return;
    prevPathRef.current = location.pathname;

    let cancelled = false;
    let attempts = 0;

    const focusHeading = () => {
      if (cancelled) return;
      const h1 = mainRef.current?.querySelector("h1");
      if (h1 instanceof HTMLElement) {
        if (!h1.hasAttribute("tabindex")) {
          h1.setAttribute("tabindex", "-1");
        }
        h1.focus({ preventScroll: false });
        const text = h1.textContent?.trim() ?? "";
        if (text) {
          setRouteAnnouncement(`Navigated to ${text}`);
        }
        return;
      }
      // Retry briefly if lazy route chunk is still mounting
      if (attempts < 10) {
        attempts += 1;
        window.setTimeout(focusHeading, 60);
      }
    };

    const rafId = window.requestAnimationFrame(focusHeading);
    return () => {
      cancelled = true;
      window.cancelAnimationFrame(rafId);
    };
  }, [location.pathname]);

  const datasetsQuery = useQuery({
    queryKey: ["datasets"],
    queryFn: fetchDatasets,
    enabled: !providedDatasets,
  });

  const datasets = providedDatasets ?? datasetsQuery.data ?? MOCK_DATASETS;
  const breadcrumbs = resolveBreadcrumbs(location.pathname, location.search);

  return (
    <div className="flex min-h-screen flex-col overflow-x-clip bg-[#04161A] text-[#F2F5F7]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:inline-flex focus:min-h-[44px] focus:items-center focus:rounded-[8px] focus:bg-[#00B8FF] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-[#0A0A0A]"
      >
        Skip to main content
      </a>

      <div role="status" aria-live="polite" aria-atomic="true" className="sr-only">
        {routeAnnouncement}
      </div>

      <TopBar datasets={datasets} />

      <div className="flex min-w-0 flex-1">
        {/* Desktop Sidebar (>= 1280px): full 240px with 3 links + read-only dataset status list */}
        <Sidebar datasets={datasets} className="hidden xl:flex" />

        {/* Tablet Icon Rail (768px–1279px): 56px icon rail expanding to 240px Sheet overlay */}
        <TabletIconRail datasets={datasets} />

        <div className="flex min-w-0 flex-1 flex-col">
          <main
            ref={mainRef}
            id="main-content"
            tabIndex={-1}
            className="mx-auto flex w-full min-w-0 max-w-6xl flex-1 flex-col gap-5 px-3 py-5 sm:px-6 sm:py-8 xl:px-8 focus:outline-none"
          >
            <div className="no-print">
              <Breadcrumb items={breadcrumbs} />
            </div>

            {wasAdjusted && (
              <div
                role="status"
                aria-live="polite"
                className="no-print flex items-center gap-2 rounded-[12px] border border-[#00B8FF] bg-[#0B2228] px-4 py-2.5 text-sm text-[#F2F5F7]"
              >
                <Info
                  className="h-4 w-4 shrink-0 text-[#00B8FF]"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <span>Selection adjusted to a supported value.</span>
              </div>
            )}

            {children ?? <Outlet />}
          </main>

          <footer className="no-print border-t border-[#3E6B75] bg-[#04161A] py-5 text-xs text-[#8FA8AF]">
            <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 sm:flex-row sm:items-center sm:justify-between sm:px-6 xl:px-8">
              <p>{ATTRIBUTION_FOOTER}</p>
              <p>
                Results do not imply NASA endorsement. Correlation does not establish causation.
              </p>
            </div>
          </footer>
        </div>
      </div>
    </div>
  );
}

export const Shell = RootShell;
