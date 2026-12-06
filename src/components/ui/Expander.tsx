import * as CollapsiblePrimitive from "@radix-ui/react-collapsible";
import { ChevronDown } from "lucide-react";
import { useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface ExpanderProps {
  /** Visible trigger label; defaults to "Scientific details". */
  title?: string;
  /** Collapsible panel body. */
  children: ReactNode;
  /** Initial expanded state when uncontrolled. */
  defaultOpen?: boolean;
  /** Controlled expanded state. */
  open?: boolean;
  /** Called when expanded state toggles. */
  onOpenChange?: (open: boolean) => void;
  /** Optional wrapper class name. */
  className?: string;
  /** Optional deprecated prop kept for compatibility. */
  onCream?: boolean;
}

/**
 * Accessible disclosure component built on Radix Collapsible.
 * Defaults to "Scientific details", maintains aria-expanded, and animates height in 150ms.
 */
export function Expander({
  title = "Scientific details",
  children,
  defaultOpen = false,
  open: controlledOpen,
  onOpenChange,
  className,
}: ExpanderProps) {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(defaultOpen);
  const isOpen = controlledOpen ?? uncontrolledOpen;

  function handleOpenChange(next: boolean) {
    if (controlledOpen === undefined) {
      setUncontrolledOpen(next);
    }
    onOpenChange?.(next);
  }

  return (
    <CollapsiblePrimitive.Root
      open={isOpen}
      onOpenChange={handleOpenChange}
      className={cn(
        "rounded-[12px] border border-[#5C8A94] bg-[#0B2228]",
        className
      )}
    >
      <CollapsiblePrimitive.Trigger asChild>
        <button
          type="button"
          className="flex min-h-[44px] w-full cursor-pointer items-center justify-between gap-2 rounded-[12px] px-4 py-2.5 text-left text-sm font-semibold text-[#F2F5F7] hover:text-[#00B8FF] focus-visible:outline-2 focus-visible:outline-[#00B8FF] focus-visible:outline-offset-2"
        >
          <span>{title}</span>
          <ChevronDown
            className={cn(
              "es-chevron h-4 w-4 shrink-0 text-[#B5C8CE]",
              isOpen && "rotate-180"
            )}
            strokeWidth={1.75}
            aria-hidden="true"
          />
        </button>
      </CollapsiblePrimitive.Trigger>

      <CollapsiblePrimitive.Content forceMount asChild>
        <div className="es-expander-grid" data-open={isOpen ? "true" : "false"}>
          <div className="es-expander-inner">
            {isOpen && (
              <div className="border-t border-[#3E6B75] px-4 py-3 text-sm leading-relaxed text-[#F2F5F7]">
                {children}
              </div>
            )}
          </div>
        </div>
      </CollapsiblePrimitive.Content>
    </CollapsiblePrimitive.Root>
  );
}
