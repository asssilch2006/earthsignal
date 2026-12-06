import { Globe2 } from "lucide-react";
import { GEOGRAPHIC_CONTEXT_TEXT } from "./boundaries";

export interface GeographicContextProps {
  className?: string;
}

/**
 * Displays the standardized geographic framing for the Sahel investigation domain.
 */
export function GeographicContext({ className = "" }: GeographicContextProps) {
  return (
    <p
      className={`flex items-start gap-2 rounded-[8px] border border-[#3E6B75] bg-[#04161A] px-3 py-2 text-xs leading-relaxed text-[#B5C8CE] tabular-nums ${className}`}
    >
      <Globe2
        className="mt-0.5 h-4 w-4 shrink-0 text-[#00B8FF]"
        strokeWidth={1.75}
        aria-hidden="true"
      />
      <span>{GEOGRAPHIC_CONTEXT_TEXT}</span>
    </p>
  );
}
