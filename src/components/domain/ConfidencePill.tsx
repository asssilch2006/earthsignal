import { AlertTriangle, Check, CheckCircle2, HelpCircle } from "lucide-react";
import { Tooltip } from "@/components/ui/Tooltip";
import { cn } from "@/lib/utils";

export type ConfidenceLevel =
  | "strong_support"
  | "moderate_support"
  | "limited_support"
  | "inconclusive";

export interface ConfidencePillProps {
  /** API-provided mechanism confidence level. Never computed or hardcoded in UI components. */
  confidence: ConfidenceLevel;
  /** When true, wraps the pill in a keyboard-focusable tooltip explaining the API evidence rubric. */
  withTooltip?: boolean;
  /** Optional class override. */
  className?: string;
}

const CONFIDENCE_MAP: Record<
  ConfidenceLevel,
  {
    label: string;
    toneClasses: string;
    tooltip: string;
  }
> = {
  strong_support: {
    label: "Strong support",
    toneClasses: "border-[#2DFFD0] bg-[#04161A] text-[#2DFFD0]",
    tooltip:
      "API rubric rating: multiple verified observations co-vary consistently with the mechanism. Statistical association does not establish causation.",
  },
  moderate_support: {
    label: "Moderate support",
    toneClasses: "border-[#00B8FF] bg-[#04161A] text-[#00B8FF]",
    tooltip:
      "API rubric rating: supporting observations align with the mechanism with noted dataset or coverage caveats.",
  },
  limited_support: {
    label: "Limited support",
    toneClasses: "border-[#FFD166] bg-[#04161A] text-[#FFD166]",
    tooltip:
      "API rubric rating: weak, mixed, or narrow observational alignment; alternative explanations remain substantial.",
  },
  inconclusive: {
    label: "Inconclusive",
    toneClasses: "border-[#5C8A94] bg-[#04161A] text-[#B5C8CE]",
    tooltip:
      "API rubric rating: inconclusive, pending rubric completion or verified multi-decadal dataset evaluation.",
  },
};

/**
 * Displays an API-supplied mechanism confidence rating strictly limited to
 * "strong_support", "moderate_support", "limited_support", or "inconclusive",
 * with paired icon, exact text label, and `aria-label="Confidence: <label>"`.
 */
export function ConfidencePill({
  confidence,
  withTooltip = false,
  className,
}: ConfidencePillProps) {
  const cfg = CONFIDENCE_MAP[confidence];

  const icon =
    confidence === "strong_support" ? (
      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
    ) : confidence === "moderate_support" ? (
      <Check className="h-3.5 w-3.5 shrink-0" strokeWidth={2.25} aria-hidden="true" />
    ) : confidence === "limited_support" ? (
      <AlertTriangle className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
    ) : (
      <HelpCircle className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
    );

  const classes = cn(
    "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold leading-4 whitespace-nowrap",
    cfg.toneClasses,
    className
  );

  if (withTooltip) {
    return (
      <Tooltip content={cfg.tooltip}>
        <button
          type="button"
          aria-label={`Confidence: ${cfg.label}`}
          className={cn(
            classes,
            "min-h-[44px] min-w-[44px] xl:min-h-[32px] cursor-help focus-visible:outline-2 focus-visible:outline-[#00B8FF] focus-visible:outline-offset-2"
          )}
        >
          {icon}
          <span>{cfg.label}</span>
        </button>
      </Tooltip>
    );
  }

  return (
    <span aria-label={`Confidence: ${cfg.label}`} className={classes}>
      {icon}
      <span>{cfg.label}</span>
    </span>
  );
}
