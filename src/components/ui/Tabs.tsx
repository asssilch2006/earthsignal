import * as TabsPrimitive from "@radix-ui/react-tabs";
import {
  useId,
  useRef,
  type ComponentPropsWithoutRef,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { Link } from "react-router";
import { cn } from "@/lib/utils";

export const Tabs = TabsPrimitive.Root;

export function TabsList({
  className,
  ...props
}: ComponentPropsWithoutRef<typeof TabsPrimitive.List>) {
  return (
    <TabsPrimitive.List
      className={cn(
        "inline-flex flex-wrap gap-1.5 rounded-[12px] border border-[#5C8A94] bg-[#0B2228] p-1",
        className
      )}
      {...props}
    />
  );
}

export function TabsTrigger({
  className,
  ...props
}: ComponentPropsWithoutRef<typeof TabsPrimitive.Trigger>) {
  return (
    <TabsPrimitive.Trigger
      className={cn(
        "min-h-[44px] xl:min-h-[40px] cursor-pointer rounded-[8px] px-4 py-2 text-sm font-medium text-[#B5C8CE] data-[state=active]:bg-[#00B8FF] data-[state=active]:font-semibold data-[state=active]:text-[#0A0A0A]",
        className
      )}
      {...props}
    />
  );
}

export function TabsContent({
  className,
  ...props
}: ComponentPropsWithoutRef<typeof TabsPrimitive.Content>) {
  return <TabsPrimitive.Content className={cn("mt-4", className)} {...props} />;
}

export interface RouteTabItem {
  key: string;
  label: string;
  to: string;
  step?: number;
  current: boolean;
}

export interface RouteTabsProps {
  /** Accessible landmark label for the `<nav>` element. */
  ariaLabel: string;
  /** Route links rendered inside the navigation bar. */
  items: RouteTabItem[];
  /** Optional class override. */
  className?: string;
}

/**
 * Route-based navigation tabs: semantic `<nav>` with `<a>` links and `aria-current="page"`.
 * Arrow keys are intentionally NOT intercepted; links remain standard Tab stops.
 * On tablet widths, remains a single horizontal scrollable row with visible scroll affordance.
 */
export function RouteTabs({ ariaLabel, items, className }: RouteTabsProps) {
  return (
    <nav
      aria-label={ariaLabel}
      className={cn(
        "no-print es-scroll-row flex flex-nowrap items-center gap-2 overflow-x-auto rounded-[12px] border border-[#5C8A94] bg-[#0B2228] p-1.5",
        className
      )}
    >
      {items.map((item) => (
        <Link
          key={item.key}
          to={item.to}
          aria-current={item.current ? "page" : undefined}
          className={cn(
            "es-tab-underline relative flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-[8px] px-4 py-2 text-sm whitespace-nowrap xl:flex-1 focus-visible:outline-2 focus-visible:outline-[#00B8FF] focus-visible:outline-offset-2",
            item.current
              ? "bg-[#00B8FF] font-semibold text-[#0A0A0A]"
              : "text-[#B5C8CE] hover:text-[#F2F5F7]"
          )}
        >
          {item.step !== undefined && (
            <span
              className={cn(
                "inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-xs font-bold tabular-nums",
                item.current
                  ? "bg-[#0A0A0A] text-[#00B8FF]"
                  : "border border-[#5C8A94] text-[#F2F5F7]"
              )}
            >
              {item.step}
            </span>
          )}
          <span>{item.label}</span>
        </Link>
      ))}
    </nav>
  );
}

export interface InPageTabItem<T extends string = string> {
  value: T;
  label: string;
  description?: string;
  content?: ReactNode;
}

export interface InPageTabsProps<T extends string = string> {
  /** Accessible name for the tablist. */
  ariaLabel: string;
  /** Tab definitions (and optional inline panel content). */
  items: Array<InPageTabItem<T>>;
  /** Currently selected tab value. */
  value: T;
  /** Invoked when a tab is activated (typically writes to `?mech=`). */
  onValueChange: (value: T) => void;
  /** Optional external panel id prefix for aria-controls. */
  idPrefix?: string;
  /** Optional class override for the tablist container. */
  className?: string;
}

/**
 * WAI-ARIA in-page sub-tabs implementing `role="tablist"`, roving `tabindex`,
 * ArrowLeft / ArrowRight wrapping, Home, and End keyboard navigation.
 * Renders as a horizontally scrollable pill row with 44px-tall pills on mobile.
 */
export function InPageTabs<T extends string = string>({
  ariaLabel,
  items,
  value,
  onValueChange,
  idPrefix,
  className,
}: InPageTabsProps<T>) {
  const autoPrefix = useId();
  const prefix = idPrefix ?? autoPrefix;
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  function activateIndex(nextIdx: number) {
    const target = items[nextIdx];
    if (!target) return;
    onValueChange(target.value);
    tabRefs.current[nextIdx]?.focus();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>, currentIndex: number) {
    if (items.length === 0) return;

    if (event.key === "ArrowRight") {
      event.preventDefault();
      activateIndex((currentIndex + 1) % items.length);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      activateIndex((currentIndex - 1 + items.length) % items.length);
    } else if (event.key === "Home") {
      event.preventDefault();
      activateIndex(0);
    } else if (event.key === "End") {
      event.preventDefault();
      activateIndex(items.length - 1);
    }
  }

  const hasPanelContent = items.some((item) => item.content !== undefined);

  return (
    <div className="flex flex-col gap-4">
      <div
        role="tablist"
        aria-label={ariaLabel}
        className={cn(
          "es-scroll-row flex flex-nowrap gap-2 overflow-x-auto rounded-[12px] border border-[#5C8A94] bg-[#0B2228] p-2 md:grid md:grid-cols-3 md:overflow-visible md:p-1.5",
          className
        )}
      >
        {items.map((item, idx) => {
          const isSelected = item.value === value;
          const tabId = `${prefix}-tab-${item.value}`;
          const panelId = `${prefix}-panel-${item.value}`;

          return (
            <button
              key={item.value}
              ref={(el) => {
                tabRefs.current[idx] = el;
              }}
              id={tabId}
              type="button"
              role="tab"
              aria-selected={isSelected}
              aria-controls={hasPanelContent ? panelId : undefined}
              tabIndex={isSelected ? 0 : -1}
              onClick={() => onValueChange(item.value)}
              onKeyDown={(e) => handleKeyDown(e, idx)}
              className={cn(
                "es-tab-underline min-h-[44px] min-w-[44px] shrink-0 cursor-pointer rounded-full px-5 py-2 text-left text-sm whitespace-nowrap md:shrink md:rounded-[8px] md:px-4 md:whitespace-normal focus-visible:outline-2 focus-visible:outline-[#00B8FF] focus-visible:outline-offset-2",
                isSelected
                  ? "bg-[#00B8FF] font-semibold text-[#0A0A0A]"
                  : "border border-[#3E6B75] bg-[#04161A] text-[#F2F5F7] hover:border-[#5C8A94] md:border-transparent md:bg-transparent md:hover:bg-[#04161A]"
              )}
            >
              <span className="block font-display font-bold">{item.label}</span>
              {item.description && (
                <span
                  className={cn(
                    "block text-xs",
                    isSelected ? "text-[#0A0A0A]" : "text-[#B5C8CE]"
                  )}
                >
                  {item.description}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {hasPanelContent &&
        items.map((item) => {
          const isSelected = item.value === value;
          const tabId = `${prefix}-tab-${item.value}`;
          const panelId = `${prefix}-panel-${item.value}`;

          if (!isSelected) return null;
          return (
            <div
              key={item.value}
              id={panelId}
              role="tabpanel"
              aria-labelledby={tabId}
              tabIndex={0}
              className="focus-visible:outline-2 focus-visible:outline-[#00B8FF] focus-visible:outline-offset-2"
            >
              {item.content}
            </div>
          );
        })}
    </div>
  );
}
