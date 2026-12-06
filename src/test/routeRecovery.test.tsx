import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  attemptChunkReloadOnce,
  importWithRetry,
  isDynamicImportError,
} from "@/app/lazyImport";
import { RouteErrorBoundary } from "@/app/RouteErrorBoundary";

describe("Dynamic import retry & RouteErrorBoundary recovery", () => {
  beforeEach(() => {
    window.sessionStorage.clear();
  });

  it("identifies dynamic module import errors without false positives", () => {
    expect(
      isDynamicImportError(
        new TypeError(
          "Failed to fetch dynamically imported module: https://example.com/src/routes/workspace/regional.tsx"
        )
      )
    ).toBe(true);
    expect(isDynamicImportError(new Error("ChunkLoadError: Loading chunk 12 failed"))).toBe(true);
    expect(isDynamicImportError(new TypeError("Importing a module script failed."))).toBe(true);
    expect(isDynamicImportError(new Error("Validation failed"))).toBe(false);
    expect(isDynamicImportError(null)).toBe(false);
  });

  it("retries transient dynamic import errors and resolves when a retry succeeds", async () => {
    const importer = vi
      .fn<() => Promise<{ ok: boolean }>>()
      .mockRejectedValueOnce(new TypeError("Failed to fetch dynamically imported module"))
      .mockResolvedValueOnce({ ok: true });

    const mod = await importWithRetry(importer, { retries: 2, retryDelayMs: 5 });
    expect(mod).toEqual({ ok: true });
    expect(importer).toHaveBeenCalledTimes(2);
  });

  it("does not retry non-dynamic-import errors", async () => {
    const importer = vi
      .fn<() => Promise<unknown>>()
      .mockRejectedValue(new Error("Invalid configuration"));

    await expect(importWithRetry(importer, { retries: 2, retryDelayMs: 5 })).rejects.toThrow(
      "Invalid configuration"
    );
    expect(importer).toHaveBeenCalledTimes(1);
  });

  it("guards stale-chunk reload to at most once within the cooldown window", () => {
    const reloadFn = vi.fn();

    expect(attemptChunkReloadOnce("/workspace/regional", reloadFn, 1_000)).toBe(true);
    expect(reloadFn).toHaveBeenCalledTimes(1);

    // Immediate second call within 15s cooldown is suppressed
    expect(attemptChunkReloadOnce("/workspace/regional", reloadFn, 5_000)).toBe(false);
    expect(reloadFn).toHaveBeenCalledTimes(1);

    // Different path is allowed independently
    expect(attemptChunkReloadOnce("/workspace/trend", reloadFn, 6_000)).toBe(true);
    expect(reloadFn).toHaveBeenCalledTimes(2);

    // Same path allowed again after cooldown expires
    expect(attemptChunkReloadOnce("/workspace/regional", reloadFn, 20_000)).toBe(true);
    expect(reloadFn).toHaveBeenCalledTimes(3);
  });

  it("renders accessible Bioluminescence RouteErrorBoundary for dynamic import failures", async () => {
    const user = userEvent.setup();
    const onReload = vi.fn();

    function BrokenChunkRoute(): never {
      throw new TypeError(
        "Failed to fetch dynamically imported module: https://example.com/src/routes/workspace/regional.tsx"
      );
    }

    const router = createMemoryRouter(
      [
        {
          path: "/workspace/regional",
          Component: BrokenChunkRoute,
          ErrorBoundary: () => <RouteErrorBoundary disableAutoReload onReload={onReload} />,
        },
        {
          path: "/",
          Component: () => <h1>Overview Recovered</h1>,
        },
      ],
      { initialEntries: ["/workspace/regional"] }
    );

    render(<RouterProvider router={router} />);

    await waitFor(() => {
      expect(screen.getByRole("alert")).toBeInTheDocument();
    });
    expect(screen.getByRole("heading", { name: /Unable to load this view/i })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Reload page/i }));
    expect(onReload).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole("link", { name: /Return to Overview/i }));
    await waitFor(() => {
      expect(screen.getByRole("heading", { name: /Overview Recovered/i })).toBeInTheDocument();
    });
  });
});
