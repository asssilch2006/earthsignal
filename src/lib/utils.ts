import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { REGION_LABELS, VARIABLE_OPTIONS, type RegionId, type VariableId } from "./constants";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatNumber(value: number | null | undefined, decimals = 2): string {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return "—";
  }
  return value.toFixed(decimals);
}

export function getRegionLabel(regionId: string): string {
  return REGION_LABELS[regionId as RegionId] ?? regionId;
}

export function getVariableLabel(variableId: string): string {
  return VARIABLE_OPTIONS.find((v) => v.id === (variableId as VariableId))?.label ?? variableId;
}

export function formatContextSummary(
  variable: string,
  regionId: string,
  startYear: number,
  endYear: number
): string {
  return `${getVariableLabel(variable)} · ${getRegionLabel(regionId)} · ${startYear}–${endYear}`;
}
