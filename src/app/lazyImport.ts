const DYNAMIC_IMPORT_ERROR_PATTERNS = [
  /failed to fetch dynamically imported module/i,
  /importing a module script failed/i,
  /error loading dynamically imported module/i,
  /chunkloaderror/i,
  /loading chunk [\w-]+ failed/i,
];

const RELOAD_GUARD_PREFIX = "earthsignal:chunk-reload:";
const RELOAD_COOLDOWN_MS = 15_000;

export function isDynamicImportError(error: unknown): boolean {
  if (!error) return false;
  const message =
    error instanceof Error
      ? `${error.name} ${error.message}`
      : typeof error === "string"
        ? error
        : "";
  return DYNAMIC_IMPORT_ERROR_PATTERNS.some((pattern) => pattern.test(message));
}

export interface ImportWithRetryOptions {
  retries?: number;
  retryDelayMs?: number;
}

/**
 * Retries transient dynamic ESM module fetches (e.g. dev-server restarts or brief network hiccups)
 * before propagating the error. Non-import errors fail immediately without retry.
 */
export async function importWithRetry<T>(
  importer: () => Promise<T>,
  options: ImportWithRetryOptions = {}
): Promise<T> {
  const retries = options.retries ?? 2;
  const retryDelayMs = options.retryDelayMs ?? 200;

  let lastError: unknown;
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      return await importer();
    } catch (error) {
      lastError = error;
      if (!isDynamicImportError(error) || attempt === retries) {
        throw error;
      }
      const delay = retryDelayMs * (attempt + 1);
      await new Promise<void>((resolve) => {
        globalThis.setTimeout(resolve, delay);
      });
    }
  }

  throw lastError;
}

/**
 * Performs at most one guarded page reload per pathname within a short cooldown window
 * to recover from stale Vite optimizeDeps hashes or outdated production asset chunks.
 * Returns true if a reload was initiated, false if suppressed to avoid reload loops.
 */
export function attemptChunkReloadOnce(
  pathname?: string,
  reloadFn?: () => void,
  now = Date.now()
): boolean {
  if (typeof window === "undefined") {
    return false;
  }

  const targetPath = pathname ?? window.location.pathname;
  const key = `${RELOAD_GUARD_PREFIX}${targetPath}`;

  try {
    const raw = window.sessionStorage.getItem(key);
    if (raw) {
      const lastAttempt = Number.parseInt(raw, 10);
      if (Number.isFinite(lastAttempt) && now - lastAttempt < RELOAD_COOLDOWN_MS) {
        return false;
      }
    }
    window.sessionStorage.setItem(key, String(now));
  } catch {
    // sessionStorage can be restricted in sandboxed iframes; do not risk a reload loop.
    return false;
  }

  if (reloadFn) {
    reloadFn();
  } else {
    window.location.reload();
  }
  return true;
}
