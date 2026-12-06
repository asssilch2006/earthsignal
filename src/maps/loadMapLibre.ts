import { importWithRetry } from "@/app/lazyImport";

let workerConfigured = false;

export async function loadMapLibreModule() {
  await importWithRetry(() => import("maplibre-gl/dist/maplibre-gl.css"));

  const [maplibregl, workerUrlMod, reactMapGl] = await Promise.all([
    importWithRetry(() => import("maplibre-gl")),
    importWithRetry(() => import("maplibre-gl/dist/maplibre-gl-worker.mjs?url")),
    importWithRetry(() => import("react-map-gl/maplibre")),
  ]);

  const workerUrl = workerUrlMod.default;
  if (!workerConfigured) {
    maplibregl.setWorkerUrl(workerUrl);
    workerConfigured = true;
  }

  return {
    ...reactMapGl,
    maplibregl,
    workerUrl,
  };
}
