import { ArrowDown, ArrowUp, Check, Info, Minus } from "lucide-react";
import { IllustrativeTag } from "@/components/domain/MockBadge";
import { StateView } from "@/components/domain/StateView";
import { Card } from "@/components/ui/Card";
import { Tooltip } from "@/components/ui/Tooltip";
import type { UiRequestState } from "@/services/api/errors";

export type TrendDirectionVisual = "increasing" | "decreasing" | "neutral";

export interface StatisticCardProps {
  /** Metric label rendered inside <dt>. */
  label: string;
  /** Numeric value; null renders literal "[value]" placeholder (never 0 or a data-like dash). */
  value: number | null;
  /** Optional formatted string display (e.g. "Increasing" or "[1.50, 3.20]") overriding numeric formatting. */
  displayValue?: string;
  /** Optional full spoken screen-reader announcement (e.g. "Sen's slope, +2.35 millimetres per year"). */
  spokenValue?: string;
  /** Measurement unit rendered inside the same <dd> block as the value. */
  unit: string;
  /** Statistical or observational method description. */
  method: string;
  /** Scientific/request state gate; non-success states render the matching StateView message instead of a value. */
  state: UiRequestState;
  /** Optional explicit hypothesis-test significance flag (never inferred from trend direction). */
  significant?: boolean | null;
  /** Optional custom numeric formatter for display precision or leading sign. */
  formatValue?: (val: number) => string;
  /** Optional tooltip definition text. */
  definition?: string;
  /** Optional supplemental context (e.g. 95% confidence interval or sample count). */
  detail?: string;
  /** Optional neutral directional arrow icon (always pearl #F2F5F7; never colored gold, coral, or red). */
  direction?: TrendDirectionVisual;
  highlight?: boolean;
  isIllustrative?: boolean;
}

/**
 * Semantic statistical metric card rendered as a <dl> (<dt> label, <dd> value + unit).
 * Enforces literal "[value]" placeholders for null values, tabular numerals, explicit
 * icon+text significance chips on hypothesis-tested metrics, full spoken screen-reader units,
 * and StateView delegation on non-success states.
 */
export function StatisticCard({
  label,
  value,
  displayValue,
  spokenValue,
  unit,
  method,
  state,
  significant,
  formatValue,
  definition,
  detail,
  direction,
  highlight = false,
  isIllustrative = true,
}: StatisticCardProps) {
  const formattedValue =
    displayValue !== undefined
      ? displayValue
      : value === null
        ? "[value]"
        : formatValue
          ? formatValue(value)
          : String(value);

  const hasConcreteValue = displayValue !== undefined ? displayValue !== "[value]" : value !== null;

  return (
    <Card
      tone="navy"
      className={
        highlight
          ? "border-2 border-[#00B8FF] bg-[#0B2228]"
          : "border border-[#5C8A94] bg-[#0B2228]"
      }
    >
      <dl className="m-0 flex flex-col gap-2">
        <dt className="flex items-start justify-between gap-2 text-xs font-semibold uppercase tracking-wider text-[#B5C8CE]">
          <span>{label}</span>

          {definition && (
            <Tooltip content={definition}>
              <button
                type="button"
                aria-label={`About ${label}`}
                className="inline-flex min-h-[44px] min-w-[44px] -m-2.5 shrink-0 cursor-pointer items-center justify-center rounded-[8px] text-[#B5C8CE] hover:text-[#F2F5F7] focus-visible:outline-2 focus-visible:outline-[#00B8FF] focus-visible:outline-offset-2 xl:m-0 xl:min-h-[28px] xl:min-w-[28px]"
              >
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-[8px] border border-[#5C8A94] bg-[#04161A]">
                  <Info className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                </span>
              </button>
            </Tooltip>
          )}
        </dt>

        <dd className="m-0 flex flex-col gap-2">
          {state !== "success" ? (
            <StateView state={state} />
          ) : (
            <>
              {/* Value and unit stay inside the same block with tabular numerals; arrow is always neutral pearl (#F2F5F7) */}
              <div className="flex flex-wrap items-baseline gap-2 tabular-nums">
                {spokenValue && <span className="sr-only">{spokenValue}</span>}
                {direction && hasConcreteValue && (
                  <span className="inline-flex items-center text-[#F2F5F7]" aria-hidden="true">
                    {direction === "increasing" ? (
                      <ArrowUp className="h-5 w-5" strokeWidth={1.75} />
                    ) : direction === "decreasing" ? (
                      <ArrowDown className="h-5 w-5" strokeWidth={1.75} />
                    ) : (
                      <Minus className="h-5 w-5" strokeWidth={1.75} />
                    )}
                  </span>
                )}
                <span
                  aria-hidden={spokenValue ? "true" : undefined}
                  className="text-2xl font-bold text-[#F2F5F7] tabular-nums"
                >
                  {formattedValue}
                </span>
                {unit && (
                  <span
                    aria-hidden={spokenValue ? "true" : undefined}
                    className="text-xs font-medium text-[#B5C8CE]"
                  >
                    {unit}
                  </span>
                )}
                {isIllustrative && hasConcreteValue && <IllustrativeTag />}
              </div>

              {/* Explicit statistical significance chip (shown only when provided; never inferred from direction) */}
              {typeof significant === "boolean" && (
                <div className="flex flex-wrap items-center gap-2">
                  {significant ? (
                    <span className="inline-flex items-center gap-1.5 rounded-[8px] border border-[#2DFFD0] bg-[#04161A] px-2.5 py-1 text-xs font-semibold text-[#2DFFD0]">
                      <Check className="h-3.5 w-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
                      <span>Significant at 95%</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 rounded-[8px] border border-[#5C8A94] bg-[#04161A] px-2.5 py-1 text-xs font-semibold text-[#F2F5F7]">
                      <Minus className="h-3.5 w-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
                      <span>Not significant</span>
                    </span>
                  )}
                </div>
              )}

              <p className="text-xs leading-relaxed text-[#B5C8CE]">Method: {method}</p>
              {detail && <p className="text-xs leading-relaxed text-[#8FA8AF]">{detail}</p>}
            </>
          )}
        </dd>
      </dl>
    </Card>
  );
}
