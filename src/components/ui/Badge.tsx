import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: "navy" | "cream" | "yellow" | "muted" | "aqua" | "supporting" | "warning" | "error";
}

const TONE_CLASSES: Record<NonNullable<BadgeProps["tone"]>, string> = {
  navy: "bg-[#0B2228] text-[#F2F5F7] border border-[#5C8A94]",
  cream: "bg-[#0B2228] text-[#B5C8CE] border border-[#5C8A94]",
  yellow: "bg-[#04161A] text-[#FFD166] border border-[#FFD166] font-semibold",
  muted: "bg-[#04161A] text-[#8FA8AF] border border-[#3E6B75]",
  aqua: "bg-[#04161A] text-[#00B8FF] border border-[#00B8FF] font-semibold",
  supporting: "bg-[#04161A] text-[#2DFFD0] border border-[#2DFFD0] font-semibold",
  warning: "bg-[#04161A] text-[#FFD166] border border-[#FFD166] font-semibold",
  error: "bg-[#04161A] text-[#FF7A59] border border-[#FF7A59] font-semibold",
};

export function Badge({ tone = "navy", className, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-3 py-0.5 text-xs font-medium tracking-wide",
        TONE_CLASSES[tone],
        className
      )}
      {...props}
    />
  );
}
