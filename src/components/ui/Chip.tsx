import { AlertTriangle, Check, Circle, Minus } from "lucide-react";
import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";
import type { DerivedEvidenceStatus, EvidenceStatusRaw } from "@/types/api";

export type ChipTone = "default" | "brand" | "supporting" | "warning" | "error" | "muted";

export interface ChipProps extends Omit<HTMLAttributes<HTMLSpanElement>, "children"> {
  /** Leading icon paired with the label so status is never color-only. */
  icon: ReactNode;
  /** Visible text label rendered next to the icon. */
  label: string;
  /** Semantic Bioluminescence tone. */
  tone?: ChipTone;
}

const CHIP_TONES: Record<ChipTone, string> = {
  default: "border-[#5C8A94] bg-[#0B2228] text-[#F2F5F7]",
  brand: "border-[#00B8FF] bg-[#04161A] text-[#00B8FF]",
  supporting: "border-[#2DFFD0] bg-[#04161A] text-[#2DFFD0]",
  warning: "border-[#FFD166] bg-[#04161A] text-[#FFD166]",
  error: "border-[#FF7A59] bg-[#04161A] text-[#FF7A59]",
  muted: "border-[#5C8A94] bg-[#04161A] text-[#B5C8CE]",
};

/**
 * Compact label displaying both an explicit icon and visible text.
 */
export function Chip({ icon, label, tone = "default", className, ...props }: ChipProps) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-[8px] border px-2.5 py-1 text-xs font-semibold leading-4 whitespace-nowrap",
        CHIP_TONES[tone],
        className
      )}
      {...props}
    >
      <span className="inline-flex shrink-0 items-center" aria-hidden="true">
        {icon}
      </span>
      <span>{label}</span>
    </span>
  );
}

/**
 * Renders derived atmospheric evidence status ("Supporting", "Inconclusive", "Not yet evaluated")
 * using Chip so ConfidencePill remains strictly bound to the 4 API mechanism confidence levels.
 */
export function EvidenceStatusChip({
  status,
  className,
}: {
  status: DerivedEvidenceStatus;
  className?: string;
}) {
  if (status === "Supporting") {
    return (
      <Chip
        tone="supporting"
        label={status}
        icon={<Check className="h-3.5 w-3.5" strokeWidth={2} />}
        aria-label={`Evidence status: ${status}`}
        className={className}
      />
    );
  }
  if (status === "Inconclusive") {
    return (
      <Chip
        tone="warning"
        label={status}
        icon={<AlertTriangle className="h-3.5 w-3.5" strokeWidth={1.75} />}
        aria-label={`Evidence status: ${status}`}
        className={className}
      />
    );
  }
  return (
    <Chip
      tone="muted"
      label={status}
      icon={<Circle className="h-3.5 w-3.5" strokeWidth={1.75} />}
      aria-label={`Evidence status: ${status}`}
      className={className}
    />
  );
}

/**
 * Renders mechanism evidence status strictly from API `evidence_status`:
 * - supporting  -> "Supporting" (mint #2DFFD0, check icon, 14.4:1 on base)
 * - contrasting -> "Contrasting" (gold #FFD166, triangle icon, 12.8:1 on base; never red)
 * - unclear     -> "Unclear" (neutral #B5C8CE, minus icon)
 */
export function MechanismEvidenceChip({
  status,
  className,
}: {
  status: EvidenceStatusRaw;
  className?: string;
}) {
  if (status === "supporting") {
    return (
      <Chip
        tone="supporting"
        label="Supporting"
        icon={<Check className="h-3.5 w-3.5" strokeWidth={2} />}
        aria-label="Evidence status: Supporting"
        className={className}
      />
    );
  }
  if (status === "contrasting") {
    return (
      <Chip
        tone="warning"
        label="Contrasting"
        icon={<AlertTriangle className="h-3.5 w-3.5" strokeWidth={1.75} />}
        aria-label="Evidence status: Contrasting"
        className={className}
      />
    );
  }
  return (
    <Chip
      tone="muted"
      label="Unclear"
      icon={<Minus className="h-3.5 w-3.5" strokeWidth={2} />}
      aria-label="Evidence status: Unclear"
      className={className}
    />
  );
}
