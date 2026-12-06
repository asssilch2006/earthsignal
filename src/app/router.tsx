import { createBrowserRouter, Navigate, useLocation, type RouteObject } from "react-router";
import { importWithRetry } from "@/app/lazyImport";
import { RouteErrorBoundary } from "@/app/RouteErrorBoundary";
import { StateView } from "@/components/domain/StateView";
import { RootShell } from "@/components/layout/Shell";
import { NotFoundRoute } from "@/routes/not-found";
import { OverviewRoute } from "@/routes/overview";
import { ReportRoute } from "@/routes/report";
import { AtmosphereRoute } from "@/routes/workspace/atmosphere";
import { WorkspaceLayout } from "@/routes/workspace/layout";
import { RegionalRoute } from "@/routes/workspace/regional";
import { TrendRoute } from "@/routes/workspace/trend";

function WorkspaceIndexRedirect() {
  const location = useLocation();
  return <Navigate to={`/workspace/trend${location.search}`} replace />;
}

function RouteLoadingFallback() {
  return <StateView state="loading" />;
}

function RootHydrateFallback() {
  return (
    <RootShell>
      <StateView state="loading" />
    </RootShell>
  );
}

export const appRoutes: RouteObject[] = [
  {
    path: "/static-preview",
    HydrateFallback: RouteLoadingFallback,
    ErrorBoundary: RouteErrorBoundary,
    lazy: async () => {
      const mod = await importWithRetry(
        () => import("@/features/static-preview/StaticPreviewView")
      );
      return { Component: mod.StaticPreviewView };
    },
  },
  {
    path: "/",
    Component: RootShell,
    HydrateFallback: RootHydrateFallback,
    ErrorBoundary: RouteErrorBoundary,
    children: [
      {
        index: true,
        Component: OverviewRoute,
      },
      {
        path: "workspace",
        Component: WorkspaceLayout,
        children: [
          {
            index: true,
            Component: WorkspaceIndexRedirect,
          },
          {
            path: "trend",
            Component: TrendRoute,
          },
          {
            path: "atmosphere",
            Component: AtmosphereRoute,
          },
          {
            path: "regional",
            Component: RegionalRoute,
          },
        ],
      },
      {
        path: "report",
        Component: ReportRoute,
      },
      ...(import.meta.env.DEV
        ? [
            {
              path: "dev/components",
              lazy: async () => {
                const mod = await importWithRetry(() => import("@/routes/dev/components"));
                return { Component: mod.DevComponentsRoute };
              },
            },
          ]
        : []),
      {
        path: "*",
        Component: NotFoundRoute,
      },
    ],
  },
];

export function createAppRouter() {
  return createBrowserRouter(appRoutes);
}
