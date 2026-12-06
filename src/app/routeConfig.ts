export type PrimarySectionKey = "overview" | "workspace" | "report";
export type WorkspaceStepKey = "trend" | "atmosphere" | "regional";

export interface PrimaryRouteItem {
  key: PrimarySectionKey;
  label: string;
  to: string;
}

export interface WorkspaceStepItem {
  key: WorkspaceStepKey;
  step: number;
  label: string;
  to: string;
}

export interface BreadcrumbTrailItem {
  label: string;
  to?: string;
}

export const PRIMARY_NAV_ITEMS: PrimaryRouteItem[] = [
  { key: "overview", label: "Overview", to: "/" },
  { key: "workspace", label: "Investigation Workspace", to: "/workspace/trend" },
  { key: "report", label: "Evidence Report", to: "/report" },
];

export const WORKSPACE_STEPS: WorkspaceStepItem[] = [
  { key: "trend", step: 1, label: "Trend Explorer", to: "/workspace/trend" },
  { key: "atmosphere", step: 2, label: "Atmospheric Investigator", to: "/workspace/atmosphere" },
  { key: "regional", step: 3, label: "Regional Comparison", to: "/workspace/regional" },
];

export function resolvePrimarySection(pathname: string): PrimarySectionKey {
  if (pathname.startsWith("/workspace")) return "workspace";
  if (pathname.startsWith("/report")) return "report";
  return "overview";
}

export function resolveWorkspaceStep(pathname: string): WorkspaceStepItem {
  return (
    WORKSPACE_STEPS.find((step) => pathname.startsWith(step.to)) ?? WORKSPACE_STEPS[0]!
  );
}

/**
 * Derives the Breadcrumb trail strictly from the route-config object.
 * Examples:
 *  - /                     -> Overview
 *  - /workspace/trend      -> Investigation Workspace > Trend Explorer
 *  - /workspace/atmosphere -> Investigation Workspace > Atmospheric Investigator
 *  - /workspace/regional   -> Investigation Workspace > Regional Comparison
 *  - /report               -> Evidence Report
 */
export function resolveBreadcrumbs(pathname: string, search = ""): BreadcrumbTrailItem[] {
  const section = resolvePrimarySection(pathname);

  if (section === "workspace") {
    const step = resolveWorkspaceStep(pathname);
    if (step.key === "atmosphere") {
      const params = new URLSearchParams(search);
      params.delete("mech");
      const trendSearch = params.toString() ? `?${params.toString()}` : "";
      return [
        { label: "← Overview", to: "/" },
        { label: "← Trend Explorer", to: `/workspace/trend${trendSearch}` },
        { label: step.label },
      ];
    }
    return [
      { label: "← Overview", to: "/" },
      { label: "Investigation Workspace", to: `/workspace/trend${search}` },
      { label: step.label },
    ];
  }

  if (section === "report") {
    return [{ label: "Evidence Report" }];
  }

  return [{ label: "Overview" }];
}
