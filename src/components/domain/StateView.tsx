import { Circle, FolderOpen, Info, Minus } from "lucide-react";
import type { ReactNode } from "react";
import { EmptyState } from "@/components/domain/EmptyState";
import { ErrorState } from "@/components/domain/ErrorState";
import { LoadingState } from "@/components/domain/LoadingState";
import { NON_SIGNIFICANT_MESSAGE } from "@/lib/constants";
import type { UiRequestState } from "@/services/api/errors";

export interface StateViewProps {
  /** Active scientific/request UI state among the 7 canonical EarthSignal states. */
  state: UiRequestState;
  /** Content rendered ONLY when `state` is "success" or "non_significant". */
  children?: ReactNode;
  /** Optional error code forwarded to ErrorState. */
  errorCode?: string;
  /** Optional ISO timestamp forwarded to ErrorState. */
  errorTimestamp?: string;
  /** Whether Retry is available in ErrorState. */
  retryable?: boolean;
  /** Retry handler for ErrorState. */
  onRetry?: () => void;
  /** Next-action click handler for EmptyState variants. */
  onNextAction?: () => void;
  /** Optional route href for EmptyState next-action button (e.g. "/#datasets-heading"). */
  nextActionHref?: string;
}

/**
 * Single authoritative state gate handling all 7 EarthSignal UI states:
 * `loading`, `no_data`, `dataset_not_verified`, `insufficient_observations`,
 * `non_significant`, `error`, and `success`. Children render strictly for
 * `success` and `non_significant`.
 */
export function StateView({
  state,
  children,
  errorCode,
  errorTimestamp,
  retryable = true,
  onRetry,
  onNextAction,
  nextActionHref,
}: StateViewProps) {
  if (state === "loading") {
    return <LoadingState />;
  }

  if (state === "no_data") {
    return (
      <EmptyState
        icon={<FolderOpen className="h-5 w-5 text-[#B5C8CE]" strokeWidth={1.75} />}
        heading="No verified data for this variable and period."
        message="No verified records cover the requested variable, region, and 1998–2025 selection."
        actionLabel="Choose another period or variable."
        onAction={onNextAction}
        actionHref={nextActionHref}
      />
    );
  }

  if (state === "dataset_not_verified") {
    return (
      <EmptyState
        icon={<Circle className="h-5 w-5 text-[#8FA8AF]" strokeWidth={1.75} />}
        heading="This dataset has not yet been verified."
        message="Quantitative trend analysis is disabled until dataset verification completes."
        actionLabel="See dataset status."
        onAction={onNextAction}
        actionHref={nextActionHref ?? "/"}
      />
    );
  }

  if (state === "insufficient_observations") {
    return (
      <EmptyState
        icon={<Info className="h-5 w-5 text-[#FFD166]" strokeWidth={1.75} />}
        heading="Too few valid observations for reliable trend analysis."
        message="Additional seasonal observations are needed before Modified Mann–Kendall evaluation can run."
        actionLabel="Choose a longer period or a different region."
        onAction={onNextAction}
        actionHref={nextActionHref}
      />
    );
  }

  if (state === "error") {
    return (
      <ErrorState
        code={errorCode}
        timestamp={errorTimestamp}
        retryable={retryable}
        onRetry={onRetry}
      />
    );
  }

  if (state === "non_significant") {
    return (
      <div className="flex flex-col gap-6">
        <div
          role="status"
          className="flex items-start gap-3 rounded-[12px] border border-[#5C8A94] bg-[#0B2228] px-4 py-3 text-sm text-[#F2F5F7]"
        >
          <Minus
            className="mt-0.5 h-5 w-5 shrink-0 text-[#F2F5F7]"
            strokeWidth={1.75}
            aria-hidden="true"
          />
          <div>
            <p className="font-semibold text-[#F2F5F7]">{NON_SIGNIFICANT_MESSAGE}</p>
          </div>
        </div>
        {children}
      </div>
    );
  }

  return <>{children}</>;
}
