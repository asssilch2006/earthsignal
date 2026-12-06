import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import type { ReactNode, RefObject } from "react";
import { cn } from "@/lib/utils";

export interface SheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  children: ReactNode;
  /** "fullscreen" for mobile (<768px) modal menu, "rail" for tablet (768–1279px) 240px drawer overlay. */
  variant?: "fullscreen" | "rail";
  /** Optional trigger element ref to guarantee focus restoration on close/Escape. */
  returnFocusRef?: RefObject<HTMLButtonElement | null>;
}

/**
 * Accessible Radix Dialog Sheet with focus trap, Escape dismissal, aria-modal="true",
 * and deterministic focus return to the invoking trigger.
 */
export function Sheet({
  open,
  onOpenChange,
  title,
  children,
  variant = "fullscreen",
  returnFocusRef,
}: SheetProps) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-[#0A0A0A]/85" />
        <DialogPrimitive.Content
          aria-describedby={undefined}
          aria-modal="true"
          onCloseAutoFocus={(event) => {
            if (returnFocusRef?.current) {
              event.preventDefault();
              returnFocusRef.current.focus();
            }
          }}
          className={cn(
            "fixed z-50 flex flex-col overflow-y-auto bg-[#04161A] text-[#F2F5F7] focus-visible:outline-2 focus-visible:outline-[#00B8FF]",
            variant === "rail"
              ? "inset-y-0 left-0 w-[240px] max-w-[85vw] border-r border-[#5C8A94] p-4"
              : "inset-0 p-5"
          )}
        >
          <div className="mb-4 flex items-center justify-between gap-2 border-b border-[#3E6B75] pb-3">
            <DialogPrimitive.Title className="font-display text-base font-bold text-[#F2F5F7]">
              {title}
            </DialogPrimitive.Title>
            <DialogPrimitive.Close
              aria-label="Close navigation menu"
              className="inline-flex min-h-[44px] min-w-[44px] shrink-0 cursor-pointer items-center justify-center rounded-[8px] border border-[#5C8A94] bg-[#0B2228] text-[#F2F5F7] hover:border-[#00B8FF]"
            >
              <X className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
            </DialogPrimitive.Close>
          </div>
          {children}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
