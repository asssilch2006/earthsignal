import { AlertTriangle, Check, Circle, CircleDot } from "lucide-react";
import { cn } from "@/lib/utils";

export type StepperStepStatus = "pending" | "active" | "complete" | "blocked";

export interface StepperStep {
  /** Human-readable step title. */
  label: string;
  /** Current workflow status of this step. */
  status: StepperStepStatus;
  /** Optional explanation displayed when a step is blocked or requires context. */
  reason?: string;
}

export interface StepperProps {
  /** Ordered workflow steps with explicit status and optional blocked reason. */
  steps: StepperStep[];
  /** Accessible label for the `<ol>` list. */
  ariaLabel?: string;
  /** Optional class override. */
  className?: string;
}

const STEP_STATUS_META: Record<
  StepperStepStatus,
  { text: string; cardClasses: string; badgeClasses: string }
> = {
  complete: {
    text: "Complete",
    cardClasses: "border-[#2DFFD0] bg-[#0B2228] text-[#F2F5F7]",
    badgeClasses: "text-[#2DFFD0]",
  },
  active: {
    text: "Active",
    cardClasses: "border-2 border-[#00B8FF] bg-[#0B2228] text-[#F2F5F7]",
    badgeClasses: "text-[#00B8FF]",
  },
  pending: {
    text: "Pending",
    cardClasses: "border-[#3E6B75] bg-[#04161A] text-[#B5C8CE]",
    badgeClasses: "text-[#8FA8AF]",
  },
  blocked: {
    text: "Blocked",
    cardClasses: "border-[#FFD166] bg-[#04161A] text-[#F2F5F7]",
    badgeClasses: "text-[#FFD166]",
  },
};

/**
 * Ordered investigation progress stepper (`<ol>`) with `aria-current="step"` on the active item
 * and always-visible status text plus icon for every step.
 */
export function Stepper({
  steps,
  ariaLabel = "Trend investigation steps",
  className,
}: StepperProps) {
  return (
    <ol
      aria-label={ariaLabel}
      className={cn("grid grid-cols-1 gap-2 lg:grid-cols-5", className)}
    >
      {steps.map((step, idx) => {
        const meta = STEP_STATUS_META[step.status];
        return (
          <li
            key={`${idx}-${step.label}`}
            aria-current={step.status === "active" ? "step" : undefined}
            className={cn(
              "flex flex-col gap-1 rounded-[8px] border px-3 py-2.5 text-xs",
              meta.cardClasses
            )}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#F2F5F7]">
                <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-[#5C8A94] bg-[#04161A] text-xs font-bold tabular-nums">
                  {idx + 1}
                </span>
                <span>{step.label}</span>
              </span>
            </div>

            <div className={cn("inline-flex items-center gap-1 font-semibold", meta.badgeClasses)}>
              {step.status === "complete" && (
                <Check className="h-3.5 w-3.5 shrink-0" strokeWidth={2.25} aria-hidden="true" />
              )}
              {step.status === "active" && (
                <CircleDot className="h-3.5 w-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
              )}
              {step.status === "pending" && (
                <Circle className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              )}
              {step.status === "blocked" && (
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              )}
              <span>{meta.text}</span>
            </div>

            {step.reason && (
              <p className="text-xs leading-snug text-[#B5C8CE]">{step.reason}</p>
            )}
          </li>
        );
      })}
    </ol>
  );
}
