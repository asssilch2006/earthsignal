import { cn } from "@/lib/utils";

interface SkeletonProps {
  className?: string;
}

/**
 * Single static skeleton block (zero pulsing/shimmer). Always pair with visible loading text.
 */
export function Skeleton({ className }: SkeletonProps) {
  return <div aria-hidden="true" className={cn("es-skeleton", className)} />;
}
