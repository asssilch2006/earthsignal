import { Loader2 } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { SkeletonLoader } from "@/components/ui/SkeletonLoader";

export interface LoadingStateProps {
  /** Visible status message announced once via polite live region (defaults to "Calculating analysis…"). */
  message?: string;
}

/**
 * Accessible loading state pairing a polite status announcement ("Calculating analysis…")
 * with static, non-pulsing SkeletonLoader blocks.
 */
export function LoadingState({ message = "Calculating analysis…" }: LoadingStateProps) {
  return (
    <Card tone="navy" aria-busy="true" className="border border-[#3E6B75]">
      <div role="status" aria-live="polite" className="mb-4 flex items-center gap-2 text-sm font-semibold text-[#F2F5F7]">
        <Loader2
          className="es-apply-spinner h-4 w-4 shrink-0 text-[#00B8FF]"
          strokeWidth={1.75}
          aria-hidden="true"
        />
        <span>{message}</span>
      </div>
      <SkeletonLoader hideLabel />
    </Card>
  );
}
