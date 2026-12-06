import { AlertTriangle, ArrowLeft } from "lucide-react";
import type { RefObject } from "react";
import { Link } from "react-router";
import { Button } from "@/components/ui/Button";

export interface StaleBannerProps {
  /** Reference to the primary Apply button to focus when the banner Apply action is clicked. */
  applyButtonRef?: RefObject<HTMLButtonElement | null>;
  /** Optional DOM id of the Apply button to focus if no ref is supplied. */
  applyButtonId?: string;
  /** Optional direct apply handler when no inline Apply button exists on the active view. */
  onApply?: () => void;
  /** Optional link back to the workspace when displayed on the Evidence Report screen. */
  workspaceHref?: string;
}

/**
 * Status banner announcing "Stale: apply to update." (`role="status"`) with an Apply action button
 * that moves keyboard focus directly to the primary Apply button (or runs `onApply` on views without one).
 */
export function StaleBanner({
  applyButtonRef,
  applyButtonId,
  onApply,
  workspaceHref,
}: StaleBannerProps) {
  function handleActionClick() {
    if (applyButtonRef?.current) {
      applyButtonRef.current.focus();
      return;
    }
    if (applyButtonId) {
      const target = document.getElementById(applyButtonId);
      if (target instanceof HTMLElement) {
        target.focus();
        return;
      }
    }
    onApply?.();
  }

  return (
    <div
      role="status"
      className="no-print flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-[#FFD166] bg-[#0B2228] px-4 py-3 text-sm text-[#F2F5F7]"
    >
      <div className="flex items-center gap-2">
        <AlertTriangle
          className="h-4 w-4 shrink-0 text-[#FFD166]"
          strokeWidth={1.75}
          aria-hidden="true"
        />
        <span>Stale: apply to update.</span>
      </div>

      <div className="flex items-center gap-2">
        {(applyButtonRef || applyButtonId || onApply) && (
          <Button variant="secondary" size="sm" onClick={handleActionClick}>
            Apply
          </Button>
        )}
        {workspaceHref && (
          <Button variant="secondary" size="sm" asChild>
            <Link to={workspaceHref}>
              <ArrowLeft className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              <span>Return to Workspace</span>
            </Link>
          </Button>
        )}
      </div>
    </div>
  );
}
