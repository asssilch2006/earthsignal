import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export type PillTone = "default" | "brand" | "supporting" | "warning" | "error" | "muted";

export interface PillProps extends Omit<HTMLAttributes<HTMLSpanElement>, "children"> {
  /** Visible text label; Pill must always contain text. */
  children: string;
  /** Semantic Bioluminescence color tone. */
  tone?: PillTone;
}

const PILL_TONES: Record<PillTone, string> = {
  default: "border-[#5C8A94] bg-[#0B2228] text-[#F2F5F7]",
  brand: "border-[#00B8FF] bg-[#04161A] text-[#00B8FF]",
  supporting: "border-[#2DFFD0] bg-[#04161A] text-[#2DFFD0]",
  warning: "border-[#FFD166] bg-[#04161A] text-[#FFD166]",
  error: "border-[#FF7A59] bg-[#04161A] text-[#FF7A59]",
  muted: "border-[#3E6B75] bg-[#04161A] text-[#8FA8AF]",
};

/**
 * Generic rounded pill for concise text labels. Always requires visible string text.
 */
export function Pill({ children, tone = "default", className, ...props }: PillProps) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center rounded-full border px-3 py-0.5 text-xs font-semibold leading-5 whitespace-nowrap",
        PILL_TONES[tone],
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
}
