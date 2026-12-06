import { Select } from "@/components/ui/Select";
import { ANALYSIS_PERIOD } from "@/lib/constants";
import { cn } from "@/lib/utils";

export interface PeriodSelectProps {
  /** Selected start year (bounded to 1998–2025). */
  startYear: number;
  /** Selected end year (bounded to 1998–2025, guaranteed >= startYear). */
  endYear: number;
  /** Invoked whenever start or end year changes, always emitting valid end >= start. */
  onChange: (next: { startYear: number; endYear: number }) => void;
  /** Optional id prefix for stable form labels. */
  idPrefix?: string;
  /** Disables both year selectors when true. */
  disabled?: boolean;
  /** Optional class override for the layout grid. */
  className?: string;
}

const VALID_YEARS = Array.from(
  { length: ANALYSIS_PERIOD.endYear - ANALYSIS_PERIOD.startYear + 1 },
  (_, idx) => ANALYSIS_PERIOD.startYear + idx
);

/**
 * Paired start-year and end-year selectors constrained strictly to the 1998–2025 analysis period
 * with automatic `end >= start` enforcement and no day-level picker.
 */
export function PeriodSelect({
  startYear,
  endYear,
  onChange,
  idPrefix = "period",
  disabled = false,
  className,
}: PeriodSelectProps) {
  const clampedStart = Math.max(
    ANALYSIS_PERIOD.startYear,
    Math.min(ANALYSIS_PERIOD.endYear, startYear)
  );
  const clampedEnd = Math.max(
    clampedStart,
    Math.min(ANALYSIS_PERIOD.endYear, endYear)
  );

  function handleStartChange(val: string) {
    const nextStart = Number.parseInt(val, 10);
    if (Number.isNaN(nextStart)) return;
    const nextEnd = Math.max(nextStart, clampedEnd);
    onChange({ startYear: nextStart, endYear: nextEnd });
  }

  function handleEndChange(val: string) {
    const nextEnd = Number.parseInt(val, 10);
    if (Number.isNaN(nextEnd)) return;
    if (nextEnd < clampedStart) return;
    onChange({ startYear: clampedStart, endYear: nextEnd });
  }

  return (
    <div className={cn("grid grid-cols-2 gap-3", className)}>
      <Select
        id={`${idPrefix}-start-year`}
        label="Start year"
        value={String(clampedStart)}
        onValueChange={handleStartChange}
        disabled={disabled}
        className="tabular-nums"
        options={VALID_YEARS.map((yr) => ({
          value: String(yr),
          label: String(yr),
        }))}
      />

      <Select
        id={`${idPrefix}-end-year`}
        label="End year"
        value={String(clampedEnd)}
        onValueChange={handleEndChange}
        disabled={disabled}
        className="tabular-nums"
        options={VALID_YEARS.map((yr) => ({
          value: String(yr),
          label: String(yr),
          disabled: yr < clampedStart,
          disabledReason:
            yr < clampedStart
              ? `End year must be on or after start year (${clampedStart}).`
              : undefined,
        }))}
      />
    </div>
  );
}
