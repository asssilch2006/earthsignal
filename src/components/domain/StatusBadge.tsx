import { Check, CheckCircle2, Circle } from "lucide-react";
import { cn } from "@/lib/utils";
import type { DatasetStatus } from "@/types/api";

export interface StatusBadgeProps {
  /** Dataset lifecycle status sourced from the API dataset registry. */
  status: DatasetStatus;
  /** Optional class override. */
  className?: string;
}

export const DATASET_STATUS_META: Record<
  DatasetStatus,
  { label: string; description: string }
> = {
  candidate: {
    label: "Candidate",
    description: "Candidate dataset awaiting full multi-decadal cross-calibration.",
  },
  verified: {
    label: "Verified",
    description: "Validated for 1998–2025 quantitative trend & co-variability checks.",
  },
  acquired: {
    label: "Acquired",
    description: "Present-day observation curtain acquired; not a multi-decadal record.",
  },
  used: {
    label: "Used",
    description: "Verified and actively used in the current analysis run.",
  },
};

function UsedFilledCheckIcon() {
  return (
    <span
      aria-hidden="true"
      className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#2DFFD0] text-[#0A0A0A]"
    >
      <Check className="h-3 w-3" strokeWidth={2.5} />
    </span>
  );
}

/**
 * Displays a dataset verification status with an explicit icon paired with visible text:
 * candidate (hollow circle), verified (check), acquired (outlined check), and used (filled check).
 */
export function StatusBadge({ status, className }: StatusBadgeProps) {
  const meta = DATASET_STATUS_META[status];

  const toneClasses =
    status === "verified" || status === "used"
      ? "border-[#2DFFD0] bg-[#04161A] text-[#2DFFD0]"
      : status === "acquired"
        ? "border-[#00B8FF] bg-[#04161A] text-[#00B8FF]"
        : "border-[#5C8A94] bg-[#04161A] text-[#8FA8AF]";

  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-0.5 text-xs font-semibold leading-5 whitespace-nowrap",
        toneClasses,
        className
      )}
    >
      {status === "candidate" && (
        <Circle className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
      )}
      {status === "verified" && (
        <Check className="h-3.5 w-3.5 shrink-0" strokeWidth={2.25} aria-hidden="true" />
      )}
      {status === "acquired" && (
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
      )}
      {status === "used" && <UsedFilledCheckIcon />}
      <span>{meta.label}</span>
    </span>
  );
}
