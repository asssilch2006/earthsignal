import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export const ModalRoot = DialogPrimitive.Root;
export const ModalTrigger = DialogPrimitive.Trigger;
export const ModalClose = DialogPrimitive.Close;

export interface ModalProps {
  /** Controlled open state. */
  open?: boolean;
  /** Called when the modal opens or closes (including Escape or backdrop click). */
  onOpenChange?: (open: boolean) => void;
  /** Optional trigger element rendered via Radix DialogTrigger asChild. */
  trigger?: ReactNode;
  /** Modal dialog title rendered with DialogPrimitive.Title. */
  title: string;
  /** Optional subtitle rendered with DialogPrimitive.Description. */
  description?: string;
  /** Body content inside the modal. */
  children: ReactNode;
  /** Optional class override for the dialog surface. */
  className?: string;
}

/**
 * Accessible modal dialog built on Radix Dialog.
 * Traps keyboard focus while open, closes on Escape, and restores focus to its trigger on close.
 */
export function Modal({
  open,
  onOpenChange,
  trigger,
  title,
  description,
  children,
  className,
}: ModalProps) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      {trigger && <DialogPrimitive.Trigger asChild>{trigger}</DialogPrimitive.Trigger>}
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-[#0A0A0A]/80" />
        <DialogPrimitive.Content
          className={cn(
            "surface-card-elevated fixed left-1/2 top-1/2 z-50 max-h-[85vh] w-[min(92vw,720px)] -translate-x-1/2 -translate-y-1/2 overflow-y-auto p-6 focus-visible:outline-2 focus-visible:outline-[#00B8FF] focus-visible:outline-offset-2",
            className
          )}
        >
          <div className="mb-4 flex items-start justify-between gap-4 border-b border-[#3E6B75] pb-3">
            <div>
              <DialogPrimitive.Title className="font-display text-xl font-bold text-[#F2F5F7]">
                {title}
              </DialogPrimitive.Title>
              {description && (
                <DialogPrimitive.Description className="mt-1 text-sm text-[#B5C8CE]">
                  {description}
                </DialogPrimitive.Description>
              )}
            </div>
            <DialogPrimitive.Close
              aria-label="Close dialog"
              className="inline-flex min-h-[44px] min-w-[44px] shrink-0 cursor-pointer items-center justify-center rounded-[8px] border border-[#5C8A94] bg-[#04161A] text-[#F2F5F7] hover:border-[#00B8FF] focus-visible:outline-2 focus-visible:outline-[#00B8FF] focus-visible:outline-offset-2"
            >
              <X className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            </DialogPrimitive.Close>
          </div>
          {children}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
