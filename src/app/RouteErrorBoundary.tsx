import { AlertTriangle, Home, RefreshCw } from "lucide-react";
import { useEffect } from "react";
import { isRouteErrorResponse, Link, useLocation, useRouteError } from "react-router";
import { attemptChunkReloadOnce, isDynamicImportError } from "@/app/lazyImport";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";

export interface RouteErrorBoundaryProps {
  /** Override used in tests to avoid triggering a real browser reload. */
  disableAutoReload?: boolean;
  onReload?: () => void;
}

export function RouteErrorBoundary({
  disableAutoReload = false,
  onReload,
}: RouteErrorBoundaryProps = {}) {
  const error = useRouteError();
  const location = useLocation();
  const isChunkError = isDynamicImportError(error);

  useEffect(() => {
    if (!isChunkError || disableAutoReload) {
      return;
    }
    attemptChunkReloadOnce(location.pathname, onReload);
  }, [disableAutoReload, isChunkError, location.pathname, onReload]);

  const title = isChunkError
    ? "Unable to load this view"
    : isRouteErrorResponse(error)
      ? `Page error (${error.status})`
      : "Unexpected application error";

  const description = isChunkError
    ? "A module required for this route could not be fetched. Reload the page to fetch the latest assets, or return to the Overview."
    : isRouteErrorResponse(error)
      ? error.statusText || "The requested view could not be rendered."
      : error instanceof Error && error.message
        ? error.message
        : "An unexpected error occurred while rendering this route.";

  const handleReload = () => {
    if (onReload) {
      onReload();
    } else if (typeof window !== "undefined") {
      window.location.reload();
    }
  };

  return (
    <div className="flex min-h-[60vh] items-center justify-center bg-[#04161A] px-4 py-12 text-[#F2F5F7]">
      <Card
        tone="navy"
        className="w-full max-w-xl border-2 border-[#FF7A59] bg-[#0B2228] p-6 sm:p-8"
      >
        <div role="alert" className="flex flex-col gap-4">
          <div className="flex items-center gap-2.5 text-[#FF7A59]">
            <AlertTriangle className="h-5 w-5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <h1 className="font-display text-xl font-bold text-[#F2F5F7]">{title}</h1>
          </div>

          <p className="text-sm leading-relaxed text-[#B5C8CE]">{description}</p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Button variant="primary" size="md" onClick={handleReload}>
              <RefreshCw className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              <span>Reload page</span>
            </Button>

            <Link
              to="/"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-[8px] border border-[#5C8A94] bg-[#04161A] px-4 py-2 text-sm font-semibold text-[#F2F5F7] hover:border-[#00B8FF] focus-visible:outline-2 focus-visible:outline-[#00B8FF] focus-visible:outline-offset-2"
            >
              <Home className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              <span>Return to Overview</span>
            </Link>
          </div>
        </div>
      </Card>
    </div>
  );
}
