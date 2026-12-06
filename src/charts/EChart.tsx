import * as echarts from "echarts";
import type { ECharts, EChartsCoreOption } from "echarts";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { useEffect, useImperativeHandle, useRef, useState, type Ref } from "react";
import { readChartThemeColors } from "./chartA11y";

export interface EChartHandle {
  dispatchAction: (payload: Record<string, unknown>) => void;
  getInstance: () => ECharts | null;
}

export interface EChartProps {
  /** ECharts configuration object. Animation is forced off and built-in ARIA is forced on. */
  option: EChartsCoreOption;
  /** Accessible label for the rendered graphic container. */
  ariaLabel: string;
  heightClassName?: string;
  onPointHover?: (name: string | null) => void;
  onDataZoom?: (start: number, end: number) => void;
  fallbackText?: string;
  ref?: Ref<EChartHandle>;
}

function normalizeChartOption(rawOption: EChartsCoreOption): EChartsCoreOption {
  const theme = readChartThemeColors();
  const rawSeries: unknown = rawOption.series;
  const normalizedSeries: unknown = Array.isArray(rawSeries)
    ? rawSeries.map((item: unknown): unknown =>
        item && typeof item === "object"
          ? { ...(item as Record<string, unknown>), animation: false }
          : item
      )
    : rawSeries && typeof rawSeries === "object"
      ? { ...(rawSeries as Record<string, unknown>), animation: false }
      : rawSeries;

  const rawAria: unknown = rawOption.aria;
  const normalizedAria: Record<string, unknown> =
    rawAria && typeof rawAria === "object"
      ? { ...(rawAria as Record<string, unknown>), enabled: true }
      : { enabled: true };

  return {
    backgroundColor: theme.surface,
    color: [theme.series1, theme.series2, theme.series3],
    textStyle: {
      color: theme.text,
      fontFamily: "Inter Variable, Inter, sans-serif",
      fontSize: 12,
    },
    ...rawOption,
    // Disable all chart and series animations (approved micro-interactions omit line drawing;
    // also inherently satisfies prefers-reduced-motion).
    animation: false,
    animationDuration: 0,
    animationDurationUpdate: 0,
    // Enable ECharts built-in ARIA description as an addition to—never a replacement for—the text summary and HTML table.
    aria: normalizedAria,
    series: normalizedSeries,
  };
}

function hasCanvas2DSupport(): boolean {
  try {
    const testCanvas = document.createElement("canvas");
    if (typeof testCanvas.getContext !== "function") return false;
    return Boolean(testCanvas.getContext("2d"));
  } catch {
    return false;
  }
}

/**
 * Direct Apache ECharts instance wrapper (no third-party React wrapper).
 * Imports ECharts statically to prevent dev chunk-abort failures, creates the instance in useEffect,
 * resizes immediately and via ResizeObserver, applies Bioluminescence theme colors from CSS variables,
 * forces animation: false, enables aria.enabled: true, and displays a visible fallback if canvas init fails.
 *
 * Canvas is not keyboard-navigable. The "View as table" <table> IS the keyboard and screen-reader data path.
 */
export function EChart({
  option,
  ariaLabel,
  heightClassName = "h-[360px]",
  onPointHover,
  onDataZoom,
  fallbackText,
  ref,
}: EChartProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const instanceRef = useRef<ECharts | null>(null);
  const onPointHoverRef = useRef(onPointHover);
  const onDataZoomRef = useRef(onDataZoom);
  const latestOptionRef = useRef<EChartsCoreOption>(option);
  const [errorState, setErrorState] = useState<{
    message: string;
    option: EChartsCoreOption;
    retryToken: number;
  } | null>(null);
  const [retryToken, setRetryToken] = useState(0);

  const renderError =
    errorState && errorState.option === option && errorState.retryToken === retryToken
      ? errorState.message
      : null;

  useEffect(() => {
    onPointHoverRef.current = onPointHover;
  }, [onPointHover]);

  useEffect(() => {
    onDataZoomRef.current = onDataZoom;
  }, [onDataZoom]);

  useEffect(() => {
    latestOptionRef.current = option;
  }, [option]);

  useImperativeHandle(
    ref,
    () => ({
      dispatchAction(payload: Record<string, unknown>) {
        instanceRef.current?.dispatchAction(payload as never);
      },
      getInstance() {
        return instanceRef.current;
      },
    }),
    []
  );

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // Guard against JSDOM / headless unit test environments lacking Canvas 2D
    if (!hasCanvas2DSupport()) return;

    let active = true;
    let observer: ResizeObserver | null = null;
    let rafId: number | null = null;

    try {
      const existing = echarts.getInstanceByDom(container);
      if (existing) {
        existing.dispose();
      }

      const instance = echarts.init(container, undefined, {
        renderer: "canvas",
      });
      instanceRef.current = instance;
      instance.setOption(normalizeChartOption(latestOptionRef.current), { notMerge: true });

      instance.on("mouseover", (params) => {
        onPointHoverRef.current?.(params.seriesName ?? params.name ?? null);
      });
      instance.on("globalout", () => {
        onPointHoverRef.current?.(null);
      });
      instance.on("datazoom", (evt) => {
        const payload = evt as {
          start?: number;
          end?: number;
          batch?: Array<{ start?: number; end?: number }>;
        };
        const start = payload.batch?.[0]?.start ?? payload.start;
        const end = payload.batch?.[0]?.end ?? payload.end;
        if (typeof start === "number" && typeof end === "number") {
          onDataZoomRef.current?.(start, end);
        }
      });

      if (typeof window !== "undefined" && typeof window.requestAnimationFrame === "function") {
        rafId = window.requestAnimationFrame(() => {
          instance.resize();
        });
      }

      if (typeof ResizeObserver !== "undefined") {
        observer = new ResizeObserver(() => {
          if (instanceRef.current && !instanceRef.current.isDisposed()) {
            instanceRef.current.resize();
          }
        });
        observer.observe(container);
      }
    } catch (err) {
      const message =
        err instanceof Error && err.message
          ? err.message
          : "Chart canvas could not be initialized.";
      queueMicrotask(() => {
        if (active) {
          setErrorState({ message, option: latestOptionRef.current, retryToken });
        }
      });
    }

    return () => {
      active = false;
      if (rafId !== null && typeof window !== "undefined") {
        window.cancelAnimationFrame(rafId);
      }
      observer?.disconnect();
      if (instanceRef.current && !instanceRef.current.isDisposed()) {
        instanceRef.current.dispose();
      }
      instanceRef.current = null;
    };
  }, [retryToken]);

  useEffect(() => {
    if (!instanceRef.current || instanceRef.current.isDisposed()) return;
    let active = true;
    try {
      instanceRef.current.setOption(normalizeChartOption(option), { notMerge: true });
    } catch (err) {
      const message =
        err instanceof Error && err.message ? err.message : "Chart data could not be rendered.";
      queueMicrotask(() => {
        if (active) {
          setErrorState({ message, option, retryToken });
        }
      });
    }
    return () => {
      active = false;
    };
  }, [option, retryToken]);

  return (
    <div className="relative w-full">
      <div
        ref={containerRef}
        role="img"
        aria-label={ariaLabel}
        className={`w-full rounded-[8px] bg-[#0B2228] ${heightClassName}`}
      />
      {renderError && (
        <div
          role="alert"
          className="absolute inset-0 flex flex-col items-center justify-center gap-3 rounded-[8px] border border-[#FF7A59] bg-[#04161A] p-4 text-center"
        >
          <div className="flex items-center gap-2 font-display text-sm font-bold text-[#FF7A59]">
            <AlertTriangle className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span>Chart visualization could not be rendered</span>
          </div>
          <p className="max-w-md text-xs text-[#B5C8CE]">
            {renderError} Use &ldquo;View as table&rdquo; below to inspect the underlying values, or
            retry rendering the chart.
          </p>
          <button
            type="button"
            onClick={() => {
              setErrorState(null);
              setRetryToken((prev) => prev + 1);
            }}
            className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-[8px] border border-[#5C8A94] bg-[#0B2228] px-3 py-2 text-xs font-semibold text-[#F2F5F7] hover:border-[#00B8FF] focus-visible:outline-2 focus-visible:outline-[#00B8FF] focus-visible:outline-offset-2"
          >
            <RotateCcw className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span>Retry chart</span>
          </button>
        </div>
      )}
      {fallbackText && <span className="sr-only">{fallbackText}</span>}
    </div>
  );
}

