import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterAll, afterEach, beforeAll } from "vitest";
import { server } from "@/services/mocks/server";

// Set required VITE_MAP_TILE_URL for Vitest environment
if (!import.meta.env.VITE_MAP_TILE_URL) {
  import.meta.env.VITE_MAP_TILE_URL =
    "https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/BlueMarble_ShadedRelief_Bathymetry/default/2025-08-01/GoogleMapsCompatible_Level8/{z}/{y}/{x}.jpeg";
}

// Polyfills needed by Radix UI Select, Tooltip, and Collapsible in jsdom
if (typeof Element !== "undefined") {
  if (!Element.prototype.hasPointerCapture) {
    Element.prototype.hasPointerCapture = () => false;
  }
  if (!Element.prototype.setPointerCapture) {
    Element.prototype.setPointerCapture = () => undefined;
  }
  if (!Element.prototype.releasePointerCapture) {
    Element.prototype.releasePointerCapture = () => undefined;
  }
  if (!Element.prototype.scrollIntoView) {
    Element.prototype.scrollIntoView = () => undefined;
  }
}

if (typeof globalThis.ResizeObserver === "undefined") {
  globalThis.ResizeObserver = class ResizeObserver {
    observe() {
      // no-op
    }
    unobserve() {
      // no-op
    }
    disconnect() {
      // no-op
    }
  };
}

beforeAll(() => {
  server.listen({ onUnhandledFrame: "bypass" });
});

afterEach(() => {
  server.resetHandlers();
  window.localStorage.removeItem("es-mock-scenario");
  cleanup();
});

afterAll(() => {
  server.close();
});
