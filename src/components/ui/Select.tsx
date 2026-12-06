import * as SelectPrimitive from "@radix-ui/react-select";
import { Check, ChevronDown, ChevronUp, Info } from "lucide-react";
import { useId } from "react";
import { Tooltip } from "@/components/ui/Tooltip";
import { cn } from "@/lib/utils";

export interface SelectOption {
  /** Option value submitted to onValueChange. */
  value: string;
  /** Visible option text. */
  label: string;
  /** Prevents selection when true. */
  disabled?: boolean;
  /** Accessible reason shown in a tooltip and bound via aria-describedby when disabled. */
  disabledReason?: string;
  /** Optional informational tooltip for enabled options (e.g. provisional boundary note). */
  tooltip?: string;
  /** Legacy alias for disabledReason. */
  title?: string;
}

export interface SelectProps {
  /** Optional stable HTML id for the trigger button (associated with label). */
  id?: string;
  /** Visible label rendered above the select trigger. */
  label: string;
  /** Controlled selected value. */
  value: string;
  /** Called when the user selects an enabled option. */
  onValueChange: (value: string) => void;
  /** Option list (may include disabled options with disabledReason tooltips). */
  options: SelectOption[];
  /** Optional placeholder when value is empty. */
  placeholder?: string;
  /** Disables the entire select trigger. */
  disabled?: boolean;
  /** Optional aria-label override. */
  ariaLabel?: string;
  /** Optional informational tooltip attached to the select label (e.g. provisional note). */
  labelTooltip?: string;
  /** Optional trigger class override. */
  className?: string;
  /** Optional container class override. */
  containerClassName?: string;
}

/**
 * Accessible Select built on shadcn / Radix Select.
 * Disabled options remain inspectable with a hover/focus Tooltip explaining the reason
 * (e.g. "Not in MVP trend analysis" or "Dataset not verified") bound via aria-describedby.
 */
export function Select({
  id,
  label,
  value,
  onValueChange,
  options,
  placeholder = "Select an option",
  disabled = false,
  ariaLabel,
  labelTooltip,
  className,
  containerClassName,
}: SelectProps) {
  const autoId = useId();
  const triggerId = id ?? autoId;
  const labelId = `${triggerId}-label`;

  return (
    <div className={cn("flex flex-col gap-1", containerClassName)}>
      <div className="flex items-center justify-between gap-2">
        <label
          id={labelId}
          htmlFor={triggerId}
          className="text-xs font-semibold uppercase tracking-wider text-[#B5C8CE]"
        >
          {label}
        </label>
        {labelTooltip && (
          <Tooltip content={labelTooltip} side="top">
            <button
              type="button"
              aria-label={`About ${label}`}
              className="inline-flex min-h-[44px] min-w-[44px] -my-3 -mr-2 shrink-0 cursor-pointer items-center justify-center rounded-[8px] text-[#B5C8CE] hover:text-[#F2F5F7] focus-visible:outline-2 focus-visible:outline-[#00B8FF] focus-visible:outline-offset-2 xl:my-0 xl:mr-0 xl:min-h-[28px] xl:min-w-[28px]"
            >
              <span className="inline-flex h-5 w-5 items-center justify-center rounded-[6px] border border-[#5C8A94] bg-[#04161A]">
                <Info className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
              </span>
            </button>
          </Tooltip>
        )}
      </div>

      <SelectPrimitive.Root
        value={value}
        onValueChange={onValueChange}
        disabled={disabled}
      >
        <SelectPrimitive.Trigger
          id={triggerId}
          aria-labelledby={ariaLabel ? undefined : labelId}
          aria-label={ariaLabel}
          className={cn(
            "inline-flex min-h-[44px] xl:min-h-[40px] w-full cursor-pointer items-center justify-between gap-2 rounded-[8px] border border-[#5C8A94] bg-[#04161A] px-3 py-2 text-left text-sm font-medium text-[#F2F5F7] hover:border-[#00B8FF] focus-visible:outline-2 focus-visible:outline-[#00B8FF] focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-50",
            className
          )}
        >
          <SelectPrimitive.Value placeholder={placeholder} />
          <SelectPrimitive.Icon asChild>
            <ChevronDown
              className="h-4 w-4 shrink-0 text-[#B5C8CE]"
              strokeWidth={1.75}
              aria-hidden="true"
            />
          </SelectPrimitive.Icon>
        </SelectPrimitive.Trigger>

        <SelectPrimitive.Portal>
          <SelectPrimitive.Content
            position="popper"
            sideOffset={4}
            className="z-50 max-h-72 min-w-[var(--radix-select-trigger-width)] overflow-hidden rounded-[12px] border border-[#5C8A94] bg-[#0B2228] text-[#F2F5F7]"
          >
            <SelectPrimitive.ScrollUpButton className="flex h-7 cursor-default items-center justify-center bg-[#0B2228] text-[#B5C8CE]">
              <ChevronUp className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            </SelectPrimitive.ScrollUpButton>

            <SelectPrimitive.Viewport className="p-1.5">
              {options.map((opt) => {
                const reason = opt.disabledReason ?? opt.title;
                const reasonId = `${triggerId}-opt-${opt.value}-reason`;

                if (opt.disabled && reason) {
                  return (
                    <Tooltip key={opt.value} id={reasonId} content={reason} side="right">
                      <div
                        role="option"
                        aria-selected="false"
                        aria-disabled="true"
                        aria-describedby={reasonId}
                        tabIndex={0}
                        data-disabled="true"
                        className="flex min-h-[44px] xl:min-h-[40px] cursor-not-allowed items-center justify-between gap-2 rounded-[8px] px-3 py-2 text-sm text-[#8FA8AF] opacity-75 focus-visible:outline-2 focus-visible:outline-[#00B8FF] focus-visible:outline-offset-2"
                      >
                        <span className="truncate">{opt.label}</span>
                        <span className="inline-flex shrink-0 items-center gap-1 text-xs text-[#8FA8AF]">
                          <Info className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                          <span>Unavailable</span>
                        </span>
                      </div>
                    </Tooltip>
                  );
                }

                const itemNode = (
                  <SelectPrimitive.Item
                    key={opt.value}
                    value={opt.value}
                    disabled={opt.disabled}
                    title={opt.tooltip}
                    className="relative flex min-h-[44px] xl:min-h-[40px] cursor-pointer select-none items-center justify-between gap-2 rounded-[8px] px-3 py-2 text-sm text-[#F2F5F7] outline-none data-[disabled]:cursor-not-allowed data-[disabled]:text-[#8FA8AF] data-[disabled]:opacity-60 data-[highlighted]:bg-[#04161A] data-[highlighted]:text-[#00B8FF]"
                  >
                    <SelectPrimitive.ItemText>{opt.label}</SelectPrimitive.ItemText>
                    <SelectPrimitive.ItemIndicator>
                      <Check
                        className="h-4 w-4 shrink-0 text-[#00B8FF]"
                        strokeWidth={2}
                        aria-hidden="true"
                      />
                    </SelectPrimitive.ItemIndicator>
                  </SelectPrimitive.Item>
                );

                return itemNode;
              })}
            </SelectPrimitive.Viewport>

            <SelectPrimitive.ScrollDownButton className="flex h-7 cursor-default items-center justify-center bg-[#0B2228] text-[#B5C8CE]">
              <ChevronDown className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            </SelectPrimitive.ScrollDownButton>
          </SelectPrimitive.Content>
        </SelectPrimitive.Portal>
      </SelectPrimitive.Root>
    </div>
  );
}
