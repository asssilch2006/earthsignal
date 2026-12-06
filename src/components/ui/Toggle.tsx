import * as SwitchPrimitive from "@radix-ui/react-switch";
import { useId } from "react";
import { cn } from "@/lib/utils";

export interface ToggleProps {
  /** Visible text label associated with the switch control. */
  label: string;
  /** Controlled checked state. */
  checked: boolean;
  /** Called when the switch state changes. */
  onCheckedChange: (checked: boolean) => void;
  /** Optional stable HTML id for the switch element. */
  id?: string;
  /** Disables interaction when true. */
  disabled?: boolean;
  /** Optional class name for the outer wrapper. */
  className?: string;
}

/**
 * Accessible WAI-ARIA switch (`role="switch"`) built on Radix Switch,
 * pairing an explicit visible label with clear On/Off text and thumb movement.
 */
export function Toggle({
  label,
  checked,
  onCheckedChange,
  id,
  disabled = false,
  className,
}: ToggleProps) {
  const autoId = useId();
  const switchId = id ?? autoId;

  return (
    <div
      className={cn(
        "inline-flex min-h-[44px] items-center gap-2 rounded-[8px] border border-[#3E6B75] bg-[#04161A] pl-1 pr-3",
        disabled && "opacity-50",
        className
      )}
    >
      <SwitchPrimitive.Root
        id={switchId}
        checked={checked}
        onCheckedChange={onCheckedChange}
        disabled={disabled}
        className="inline-flex min-h-[44px] min-w-[44px] shrink-0 cursor-pointer items-center justify-center rounded-[8px] focus-visible:outline-2 focus-visible:outline-[#00B8FF] focus-visible:outline-offset-2 disabled:cursor-not-allowed"
      >
        <span
          className={cn(
            "relative inline-flex h-6 w-11 items-center rounded-full border",
            checked
              ? "border-[#00B8FF] bg-[#00B8FF]"
              : "border-[#5C8A94] bg-[#0B2228]"
          )}
        >
          <SwitchPrimitive.Thumb
            className={cn(
              "es-switch-thumb pointer-events-none block h-4 w-4 rounded-full",
              checked
                ? "translate-x-5 bg-[#0A0A0A]"
                : "translate-x-1 bg-[#F2F5F7]"
            )}
          />
        </span>
      </SwitchPrimitive.Root>
      <label
        htmlFor={switchId}
        className="cursor-pointer select-none text-xs font-semibold text-[#F2F5F7] whitespace-nowrap"
      >
        {label}
      </label>
      <span
        aria-hidden="true"
        className={cn(
          "text-xs font-medium tabular-nums",
          checked ? "text-[#00B8FF]" : "text-[#8FA8AF]"
        )}
      >
        {checked ? "On" : "Off"}
      </span>
    </div>
  );
}
