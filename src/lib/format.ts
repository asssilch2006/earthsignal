/**
 * Pure scientific number & period formatting helpers.
 * Always pair rendered outputs with Tailwind's `tabular-nums` utility.
 */

export function formatSigned(value: number, decimals = 2): string {
  const prefix = value > 0 ? "+" : "";
  return `${prefix}${value.toFixed(decimals)}`;
}

export function formatPValue(pValue: number): string {
  if (pValue < 0.0001) return "< 0.0001";
  return pValue.toFixed(4);
}

export function formatPeriodRange(startYear: number, endYear: number): string {
  return `${startYear}–${endYear}`;
}

export function formatPercent(value: number, decimals = 1): string {
  return `${value.toFixed(decimals)}%`;
}
