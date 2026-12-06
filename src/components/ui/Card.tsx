import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export type CardTone = "hero" | "cream" | "navy" | "subcard";
export type CardHeadingLevel = "h2" | "h3" | "h4";

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  /** Surface styling preset using Bioluminescence tokens. */
  tone?: CardTone;
  /** Highlights the card with the active aqua focus border. */
  selected?: boolean;
  /** Optional semantic heading rendered at the top of the card. */
  heading?: string;
  /** Heading tag level used when `heading` is provided (defaults to h3). */
  headingLevel?: CardHeadingLevel;
  /** Optional id for the card heading (useful for aria-labelledby). */
  headingId?: string;
  /** Optional class overrides for the heading element. */
  headingClassName?: string;
}

const TONE_CLASS: Record<CardTone, string> = {
  hero: "surface-hero p-6 sm:p-8",
  cream: "surface-card-elevated p-5 sm:p-6",
  navy: "surface-card p-5",
  subcard: "surface-subcard p-4",
};

/**
 * Flat Bioluminescence surface container (1px decorative border, 12px radius)
 * with optional semantic heading rendered as h2, h3 (default), or h4.
 */
export function Card({
  tone = "navy",
  selected = false,
  heading,
  headingLevel = "h3",
  headingId,
  headingClassName,
  className,
  children,
  ...props
}: CardProps) {
  const HeadingTag = headingLevel;

  return (
    <div
      className={cn(TONE_CLASS[tone], selected && "surface-selected", className)}
      {...props}
    >
      {heading && (
        <HeadingTag
          id={headingId}
          className={cn(
            "mb-3 font-display text-lg font-bold leading-snug text-[#F2F5F7]",
            headingClassName
          )}
        >
          {heading}
        </HeadingTag>
      )}
      {children}
    </div>
  );
}
