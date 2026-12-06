import { cn } from "@/lib/utils";

export interface SkeletonLoaderProps {
  /** Visible loading message paired with static placeholder blocks. */
  label?: string;
  /** Number of static line blocks below the main area. */
  blocks?: number;
  /** Optional container class name. */
  className?: string;
  /** Hide the label only when rendered inside LoadingState which already displays visible text. */
  hideLabel?: boolean;
}

/**
 * Static placeholder blocks (surface fill + 1px control-border outline, strictly zero pulsing)
 * accompanied by visible loading text.
 */
export function SkeletonLoader({
  label = "Calculating analysis…",
  blocks = 4,
  className,
  hideLabel = false,
}: SkeletonLoaderProps) {
  return (
    <div className={cn("flex flex-col gap-4", className)}>
      {!hideLabel && (
        <p className="text-sm font-medium text-[#B5C8CE]">{label}</p>
      )}
      <div aria-hidden="true" className="flex flex-col gap-3">
        <div className="es-skeleton h-6 w-56" />
        <div className="es-skeleton h-48 w-full" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {Array.from({ length: blocks }, (_, idx) => (
            <div key={idx} className="es-skeleton h-20 w-full" />
          ))}
        </div>
      </div>
    </div>
  );
}
