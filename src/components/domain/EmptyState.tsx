import { FolderOpen } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";

export interface EmptyStateProps {
  /** Leading status icon paired with the heading. */
  icon?: ReactNode;
  /** Clear, concise heading explaining the empty/unavailable state. */
  heading: string;
  /** Single-sentence explanation or next-step context. */
  message: string;
  /** Visible label for the single next-action button. */
  actionLabel?: string;
  /** Click handler for the next-action button. */
  onAction?: () => void;
  /** Optional route href when the next action navigates to another view. */
  actionHref?: string;
  /** Heading level (defaults to h2). */
  headingLevel?: "h2" | "h3" | "h4";
}

/**
 * Standardized empty / unavailable scientific state card featuring an icon, heading,
 * one-sentence message, and a single clear next-action button.
 */
export function EmptyState({
  icon,
  heading,
  message,
  actionLabel,
  onAction,
  actionHref,
  headingLevel = "h2",
}: EmptyStateProps) {
  const HeadingTag = headingLevel;

  return (
    <Card tone="navy" role="status" className="border border-[#5C8A94]">
      <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <span className="mt-0.5 shrink-0 text-[#B5C8CE]" aria-hidden="true">
            {icon ?? <FolderOpen className="h-5 w-5" strokeWidth={1.75} />}
          </span>
          <div>
            <HeadingTag className="font-display text-lg font-bold text-[#F2F5F7]">
              {heading}
            </HeadingTag>
            <p className="mt-1 text-sm text-[#B5C8CE]">{message}</p>
          </div>
        </div>

        {actionLabel &&
          (actionHref ? (
            <Button variant="secondary" size="md" asChild>
              <Link to={actionHref}>{actionLabel}</Link>
            </Button>
          ) : (
            <Button variant="secondary" size="md" onClick={onAction}>
              {actionLabel}
            </Button>
          ))}
      </div>
    </Card>
  );
}
