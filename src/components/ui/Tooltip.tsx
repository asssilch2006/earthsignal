import * as TooltipPrimitive from "@radix-ui/react-tooltip";
import {
  cloneElement,
  isValidElement,
  useId,
  useState,
  type KeyboardEvent,
  type ReactElement,
  type ReactNode,
} from "react";

export const TooltipProvider = TooltipPrimitive.Provider;

export interface TooltipProps {
  /** Content displayed inside the tooltip and exposed via aria-describedby. */
  content: ReactNode;
  /** Interactive element (or focusable child) that triggers the tooltip on hover and focus. */
  children: ReactNode;
  /** Hover open delay in milliseconds. */
  delayDuration?: number;
  /** Preferred placement relative to the trigger. */
  side?: "top" | "right" | "bottom" | "left";
  /** Alignment relative to the trigger. */
  align?: "start" | "center" | "end";
  /** Optional explicit id for the aria-describedby target. */
  id?: string;
}

/**
 * Accessible tooltip built on Radix Tooltip.
 * Opens on hover AND keyboard focus, dismisses on Escape, and exposes its content
 * via aria-describedby so it is never hover-only.
 */
export function Tooltip({
  content,
  children,
  delayDuration = 120,
  side = "top",
  align = "center",
  id,
}: TooltipProps) {
  const [open, setOpen] = useState(false);
  const autoId = useId();
  const descriptionId = id ?? autoId;

  const triggerChild = isValidElement(children)
    ? cloneElement(
        children as ReactElement<{
          "aria-describedby"?: string;
          onFocus?: (event: unknown) => void;
          onBlur?: (event: unknown) => void;
          onKeyDown?: (event: KeyboardEvent) => void;
        }>,
        {
          "aria-describedby": [
            (children.props as { "aria-describedby"?: string })["aria-describedby"],
            descriptionId,
          ]
            .filter(Boolean)
            .join(" "),
          onFocus: (event: unknown) => {
            (children.props as { onFocus?: (e: unknown) => void }).onFocus?.(event);
            setOpen(true);
          },
          onBlur: (event: unknown) => {
            (children.props as { onBlur?: (e: unknown) => void }).onBlur?.(event);
            setOpen(false);
          },
          onKeyDown: (event: KeyboardEvent) => {
            (children.props as { onKeyDown?: (e: KeyboardEvent) => void }).onKeyDown?.(event);
            if (event.key === "Escape") {
              setOpen(false);
            }
          },
        }
      )
    : children;

  return (
    <TooltipPrimitive.Provider delayDuration={delayDuration}>
      <TooltipPrimitive.Root
        delayDuration={delayDuration}
        open={open}
        onOpenChange={setOpen}
      >
        <TooltipPrimitive.Trigger asChild>{triggerChild}</TooltipPrimitive.Trigger>
        <span id={descriptionId} className="sr-only">
          {content}
        </span>
        <TooltipPrimitive.Portal>
          <TooltipPrimitive.Content
            side={side}
            align={align}
            sideOffset={8}
            collisionPadding={12}
            onEscapeKeyDown={() => setOpen(false)}
            className="z-50 max-w-xs rounded-[12px] border border-[#5C8A94] bg-[#04161A] px-3.5 py-2.5 text-xs font-normal leading-relaxed text-[#F2F5F7]"
          >
            {content}
            <TooltipPrimitive.Arrow className="fill-[#5C8A94]" />
          </TooltipPrimitive.Content>
        </TooltipPrimitive.Portal>
      </TooltipPrimitive.Root>
    </TooltipPrimitive.Provider>
  );
}
