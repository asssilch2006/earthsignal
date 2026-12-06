import { Minus, Plus, RotateCcw } from "lucide-react";

export interface MapControlsProps {
  onZoomIn: () => void;
  onZoomOut: () => void;
  onResetView: () => void;
  disabled?: boolean;
  className?: string;
}

/**
 * Accessible map camera toolbar with real labelled button controls (Zoom in, Zoom out, Reset view).
 */
export function MapControls({
  onZoomIn,
  onZoomOut,
  onResetView,
  disabled = false,
  className = "",
}: MapControlsProps) {
  const buttonClass =
    "inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-[8px] border border-[#5C8A94] bg-[#0B2228] px-3 py-2 text-xs font-semibold text-[#F2F5F7] transition-colors hover:border-[#00B8FF] focus-visible:outline-2 focus-visible:outline-[#00B8FF] focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-50";

  return (
    <div
      role="group"
      aria-label="Map zoom and view controls"
      className={`flex flex-wrap items-center gap-2 ${className}`}
    >
      <button
        type="button"
        onClick={onZoomIn}
        disabled={disabled}
        aria-label="Zoom in"
        className={buttonClass}
      >
        <Plus className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
        <span>Zoom in</span>
      </button>

      <button
        type="button"
        onClick={onZoomOut}
        disabled={disabled}
        aria-label="Zoom out"
        className={buttonClass}
      >
        <Minus className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
        <span>Zoom out</span>
      </button>

      <button
        type="button"
        onClick={onResetView}
        disabled={disabled}
        aria-label="Reset view"
        className={buttonClass}
      >
        <RotateCcw className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
        <span>Reset view</span>
      </button>
    </div>
  );
}
