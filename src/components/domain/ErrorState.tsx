import { AlertTriangle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Expander } from "@/components/ui/Expander";

export interface ErrorStateProps {
  /** Machine-readable API error code displayed inside the View details expander. */
  code?: string;
  /** ISO-8601 timestamp displayed inside the View details expander (never a stack trace). */
  timestamp?: string;
  /** Callback invoked when the user clicks Retry. */
  onRetry?: () => void;
  /** Whether retry is permitted (defaults to true). */
  retryable?: boolean;
  /** Heading level (defaults to h2). */
  headingLevel?: "h2" | "h3" | "h4";
  /** Optional heading override (defaults to canonical analysis error copy). */
  heading?: string;
}

/**
 * Accessible error alert (`role="alert"`) displaying the canonical heading
 * "Analysis could not be completed. See details.", a Retry button, and a View details
 * expander showing only error code and timestamp (never stack traces).
 */
export function ErrorState({
  code = "INTERNAL",
  timestamp,
  onRetry,
  retryable = true,
  headingLevel = "h2",
  heading = "Analysis could not be completed. See details.",
}: ErrorStateProps) {
  const HeadingTag = headingLevel;
  const resolvedTimestamp = timestamp ?? new Date().toISOString();

  return (
    <Card tone="navy" role="alert" className="flex flex-col gap-4 border-2 border-[#FF7A59]">
      <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <AlertTriangle
            className="mt-0.5 h-5 w-5 shrink-0 text-[#FF7A59]"
            strokeWidth={1.75}
            aria-hidden="true"
          />
          <div>
            <HeadingTag className="font-display text-lg font-bold text-[#FF7A59]">
              {heading}
            </HeadingTag>
            <p className="mt-1 text-sm text-[#B5C8CE]">
              The request did not finish. Review the error reference below or try again.
            </p>
          </div>
        </div>

        {retryable && onRetry && (
          <Button variant="primary" size="md" onClick={onRetry}>
            <RefreshCw className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            <span>Retry</span>
          </Button>
        )}
      </div>

      <Expander title="View details">
        <dl className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
          <div>
            <dt className="font-semibold uppercase tracking-wider text-[#8FA8AF]">Error code</dt>
            <dd className="mt-0.5 font-mono text-[#F2F5F7]">{code}</dd>
          </div>
          <div>
            <dt className="font-semibold uppercase tracking-wider text-[#8FA8AF]">Timestamp</dt>
            <dd className="mt-0.5 font-mono text-[#F2F5F7] tabular-nums">{resolvedTimestamp}</dd>
          </div>
        </dl>
      </Expander>
    </Card>
  );
}
