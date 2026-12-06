import "@fontsource/space-grotesk/500.css";
import "@fontsource/space-grotesk/700.css";
import "@fontsource-variable/inter";
import "./styles/theme.css";

import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { env } from "@/app/env";
import App from "./App";

async function prepareRuntime(): Promise<void> {
  // Statically analyzable check ensures MSW is excluded from production bundles
  // whenever VITE_USE_MOCK is not "true" at build time.
  if (import.meta.env.VITE_USE_MOCK === "true") {
    const isStaticPreview =
      typeof window !== "undefined" && window.location.pathname === "/static-preview";
    if (!isStaticPreview) {
      const [{ worker }, { createUnhandledFrameHandler }] = await Promise.all([
        import("./services/mocks/browser"),
        import("./services/mocks/unhandledFrame"),
      ]);
      await worker.start({
        onUnhandledFrame: createUnhandledFrameHandler(env.apiBaseUrl),
      });
    }
  }
}

void prepareRuntime().then(() => {
  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      <App />
    </StrictMode>
  );
});
