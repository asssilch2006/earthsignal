import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath, URL } from "node:url";
import { defineConfig, loadEnv, type Plugin } from "vite";

const GIBS_WMTS_REGEX =
  /^https:\/\/gibs\.earthdata\.nasa\.gov\/wmts\/[^/]+\/[^/]+\/([^/]+)\/default\/(?:(\d{4}-\d{2}-\d{2})\/)?([^/]+)\/\{z\}\/\{y\}\/\{x\}\.\w+$/i;

async function verifyGibsTileUrl(tileUrl: string): Promise<string | null> {
  if (!tileUrl) {
    return "VITE_MAP_TILE_URL is not configured; using fallback tile URL.";
  }

  if (!tileUrl.includes("gibs.earthdata.nasa.gov")) {
    return tileUrl.includes("openstreetmap.org")
      ? "Using OpenStreetMap development fallback tiles (restricted under OSM Tile Usage Policy; switch to NASA GIBS for production)."
      : null;
  }

  const match = GIBS_WMTS_REGEX.exec(tileUrl);
  if (!match) {
    return "NASA GIBS WMTS URL format could not be parsed for layer/date verification; falling back to configured VITE_MAP_TILE_URL.";
  }

  const [, layerId, datePart] = match;
  if (datePart && Number.isNaN(Date.parse(datePart))) {
    return `NASA GIBS date "${datePart}" for layer "${layerId}" is invalid; falling back to configured VITE_MAP_TILE_URL.`;
  }

  // Probe a representative level-2 tile covering West Africa / Sahel (z=2, y=1, x=2)
  const probeUrl = tileUrl
    .replace("{z}", "2")
    .replace("{y}", "1")
    .replace("{x}", "2");

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 2000);
    let response: Response;
    try {
      response = await fetch(probeUrl, { method: "HEAD", signal: controller.signal });
      if (response.status === 405) {
        response = await fetch(probeUrl, { method: "GET", signal: controller.signal });
      }
    } finally {
      clearTimeout(timeoutId);
    }

    if (!response.ok) {
      return `NASA GIBS layer "${layerId}"${datePart ? ` (${datePart})` : ""} returned HTTP ${response.status} during build-time verification; falling back to configured VITE_MAP_TILE_URL.`;
    }
    return null;
  } catch {
    return `NASA GIBS layer "${layerId}"${datePart ? ` (${datePart})` : ""} could not be verified at build time (network unreachable); falling back to configured VITE_MAP_TILE_URL.`;
  }
}

function nasaGibsBasemapVerificationPlugin(): Plugin {
  return {
    name: "earthsignal-gibs-verification",
    async config(_config, env) {
      if (process.env.VITEST) {
        return {
          define: {
            __GIBS_VERIFY_WARNING__: JSON.stringify(null),
          },
        };
      }

      const loaded = loadEnv(env.mode, process.cwd(), "");
      const tileUrl = loaded.VITE_MAP_TILE_URL ?? process.env.VITE_MAP_TILE_URL ?? "";
      const warning = await verifyGibsTileUrl(tileUrl);

      if (warning) {
        console.warn(`[EarthSignal GIBS] ${warning}`);
      } else if (tileUrl.includes("gibs.earthdata.nasa.gov")) {
        console.info("[EarthSignal GIBS] Verified NASA GIBS WMTS layer and date at build time.");
      }

      return {
        define: {
          __GIBS_VERIFY_WARNING__: JSON.stringify(warning),
        },
      };
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), nasaGibsBasemapVerificationPlugin()],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  optimizeDeps: {
    include: [
      "react",
      "react-dom",
      "react-dom/client",
      "react-router",
      "@tanstack/react-query",
      "zustand",
      "zod",
      "clsx",
      "tailwind-merge",
      "class-variance-authority",
      "lucide-react",
      "echarts",
      "maplibre-gl",
      "react-map-gl/maplibre",
      "@deck.gl/core",
      "@deck.gl/layers",
      "@deck.gl/mapbox",
      "@radix-ui/react-collapsible",
      "@radix-ui/react-dialog",
      "@radix-ui/react-popover",
      "@radix-ui/react-select",
      "@radix-ui/react-slot",
      "@radix-ui/react-switch",
      "@radix-ui/react-tabs",
      "@radix-ui/react-tooltip",
      "msw",
      "msw/browser",
    ],
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes("node_modules/echarts") || id.includes("node_modules/zrender")) {
            return "vendor-echarts";
          }
          if (id.includes("node_modules/maplibre-gl") || id.includes("node_modules/react-map-gl")) {
            return "vendor-maplibre";
          }
          if (id.includes("node_modules/@deck.gl")) {
            return "vendor-deckgl";
          }
          return undefined;
        },
      },
    },
  },
  server: {
    port: 5173,
    host: "0.0.0.0",
    hmr: process.env.DISABLE_HMR !== "true",
    watch: process.env.DISABLE_HMR === "true" ? null : {},
  },
});
