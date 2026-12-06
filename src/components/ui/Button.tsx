import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { Check, Download, Loader2 } from "lucide-react";
import { forwardRef, useId, type ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 rounded-[8px] font-medium cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#00B8FF] focus-visible:outline-offset-2 disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        primary:
          "bg-[#00B8FF] text-[#0A0A0A] font-semibold border border-[#00B8FF] hover:border-[#F2F5F7]",
        secondary:
          "bg-[#0B2228] text-[#F2F5F7] font-semibold border border-[#5C8A94] hover:border-[#00B8FF]",
        ghost:
          "bg-transparent text-[#F2F5F7] border border-transparent hover:border-[#5C8A94] hover:bg-[#0B2228]",
        download:
          "bg-[#0B2228] text-[#F2F5F7] font-semibold border border-[#5C8A94] hover:border-[#00B8FF]",
        navy: "bg-[#04161A] text-[#F2F5F7] font-semibold border border-[#5C8A94] hover:border-[#00B8FF]",
        outline:
          "border border-[#5C8A94] bg-transparent text-[#F2F5F7] hover:border-[#00B8FF]",
        outlineOnCream:
          "border border-[#5C8A94] bg-transparent text-[#F2F5F7] hover:border-[#00B8FF]",
      },
      size: {
        sm: "min-h-[44px] min-w-[44px] xl:min-h-[36px] px-3 py-1.5 text-xs",
        md: "min-h-[44px] min-w-[44px] xl:min-h-[40px] px-4 py-2 text-sm",
        lg: "min-h-[44px] min-w-[44px] px-5 py-2.5 text-base",
        icon: "min-h-[44px] min-w-[44px] p-2",
      },
    },
    defaultVariants: {
      variant: "secondary",
      size: "md",
    },
  }
);

export interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  /** Render the child element directly while inheriting Button styling. */
  asChild?: boolean;
  /** Displays spinner plus visible loading text and sets aria-busy. */
  loading?: boolean;
  /** Visible text shown alongside the spinner while loading. */
  loadingText?: string;
  /** Accessible explanation linked via aria-describedby when disabled. */
  disabledReason?: string;
  /** Shows a temporary 2s check confirmation icon on download buttons. */
  downloaded?: boolean;
}

/**
 * Accessible EarthSignal button primitive with primary, secondary, ghost, and download variants,
 * 44px minimum touch height, focus-visible ring, loading status text, and disabled reason binding.
 */
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    className,
    variant,
    size,
    asChild = false,
    type = "button",
    disabled,
    loading = false,
    loadingText = "Calculating analysis…",
    disabledReason,
    downloaded = false,
    "aria-describedby": ariaDescribedBy,
    children,
    ...props
  },
  ref
) {
  const autoReasonId = useId();
  const isDisabled = Boolean(disabled || loading);
  const describedBy =
    isDisabled && disabledReason
      ? [ariaDescribedBy, autoReasonId].filter(Boolean).join(" ")
      : ariaDescribedBy;

  if (asChild) {
    return (
      <Slot
        ref={ref}
        className={cn(buttonVariants({ variant, size }), className)}
        aria-describedby={describedBy}
        {...props}
      >
        {children}
      </Slot>
    );
  }

  return (
    <>
      <button
        ref={ref}
        type={type}
        disabled={isDisabled}
        aria-busy={loading || undefined}
        aria-describedby={describedBy}
        className={cn(buttonVariants({ variant, size }), className)}
        {...props}
      >
        {loading ? (
          <>
            <Loader2
              className="es-apply-spinner h-4 w-4 shrink-0"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <span>{loadingText}</span>
          </>
        ) : (
          <>
            {variant === "download" &&
              (downloaded ? (
                <Check
                  className="es-download-confirm h-4 w-4 shrink-0 text-[#2DFFD0]"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
              ) : (
                <Download
                  className="h-4 w-4 shrink-0"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
              ))}
            {children}
          </>
        )}
      </button>
      {isDisabled && disabledReason && (
        <span id={autoReasonId} className="sr-only">
          {disabledReason}
        </span>
      )}
    </>
  );
});
