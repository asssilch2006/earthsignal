import type { StartOptions } from "msw/browser";

export type UnhandledFrameCallback = Extract<
  NonNullable<StartOptions["onUnhandledFrame"]>,
  (...args: never[]) => unknown
>;

/**
 * Returns true only when an intercepted HTTP URL targets EarthSignal's API
 * namespace (/api/* or an explicit VITE_API_BASE_URL prefix). SPA document
 * navigations (such as /workspace/trend?...), static assets, and map tiles
 * return false so Mock Service Worker bypasses them cleanly.
 */
export function isApiRequestUrl(rawUrl: string, apiBaseUrl = ""): boolean {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl, "http://localhost");
  } catch {
    return false;
  }

  if (parsed.pathname === "/api" || parsed.pathname.startsWith("/api/")) {
    return true;
  }

  const trimmedBase = apiBaseUrl.trim().replace(/\/+$/, "");
  if (!trimmedBase) {
    return false;
  }

  try {
    const base = new URL(trimmedBase, "http://localhost");
    if (parsed.origin !== base.origin) {
      return false;
    }
    const basePath = base.pathname.replace(/\/+$/, "");
    if (!basePath) {
      return parsed.pathname === "/api" || parsed.pathname.startsWith("/api/");
    }
    return parsed.pathname === basePath || parsed.pathname.startsWith(`${basePath}/`);
  } catch {
    return false;
  }
}

/**
 * Builds an MSW v3 `onUnhandledFrame` callback that strictly errors on unmocked
 * API requests while silently bypassing SPA page routes, static assets, map
 * tiles, and WebSocket frames.
 */
export function createUnhandledFrameHandler(apiBaseUrl = ""): UnhandledFrameCallback {
  return ({ frame, defaults }) => {
    if (frame.protocol !== "http") {
      return;
    }

    const frameData = frame.data as { request?: Request } | null | undefined;
    const request = frameData?.request;
    if (!request || !isApiRequestUrl(request.url, apiBaseUrl)) {
      return;
    }

    defaults.error();
    return Promise.reject(
      new Error(`[MSW] Unhandled API request: ${request.method} ${request.url}`)
    );
  };
}
