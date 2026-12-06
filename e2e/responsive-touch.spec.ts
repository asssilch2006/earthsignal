import { expect, test, type Page } from "@playwright/test";

interface TargetIssue {
  tag: string;
  label: string;
  width: number;
  height: number;
}

async function auditTouchTargets(page: Page, contextLabel: string) {
  const offenders = await page.evaluate((): TargetIssue[] => {
    const selectors = [
      "a[href]",
      "button",
      "input",
      "select",
      "summary",
      '[role="tab"]',
      '[role="switch"]',
      '[role="combobox"]',
    ].join(",");

    const elements = Array.from(document.querySelectorAll<HTMLElement>(selectors));
    const issues: TargetIssue[] = [];

    for (const el of elements) {
      if (el.hasAttribute("disabled") || el.getAttribute("aria-disabled") === "true") continue;
      if (el.closest(".sr-only") || el.classList.contains("sr-only")) continue;

      const style = window.getComputedStyle(el);
      if (style.display === "none" || style.visibility === "hidden" || style.opacity === "0") {
        continue;
      }
      // Skip sr-only clipped elements (1px x 1px clip rect)
      if (style.position === "absolute" && (style.clip === "rect(0px, 0px, 0px, 0px)" || style.clipPath === "inset(50%)")) {
        continue;
      }

      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) continue;
      if (rect.width <= 2 && rect.height <= 2) continue;
      // Skip elements hidden inside collapsed/offscreen containers
      if (rect.bottom < 0 || rect.right < 0) continue;

      if (rect.width < 43.5 || rect.height < 43.5) {
        const label =
          el.getAttribute("aria-label") ||
          el.textContent?.trim().slice(0, 48) ||
          el.getAttribute("id") ||
          el.className.toString().slice(0, 40);
        issues.push({
          tag: el.tagName.toLowerCase(),
          label,
          width: Math.round(rect.width * 10) / 10,
          height: Math.round(rect.height * 10) / 10,
        });
      }
    }

    return issues;
  });

  expect(
    offenders,
    `${contextLabel} had interactive targets smaller than 44x44px: ${JSON.stringify(offenders, null, 2)}`
  ).toEqual([]);
}

test.describe("Touch targets, chart zoom controls, reflow, and reduced motion", () => {
  test("all interactive controls meet >= 44x44px on tablet and mobile across all 5 views", async ({
    page,
  }, testInfo) => {
    test.skip(
      testInfo.project.name === "desktop-1440",
      "Touch-target 44px minimum applies to tablet and mobile breakpoints"
    );
    test.setTimeout(60_000);

    const routes = [
      { name: "overview", url: "/" },
      {
        name: "trend",
        url: "/workspace/trend?variable=precipitation&region=sahel&start=1998&end=2025",
      },
      { name: "atmosphere", url: "/workspace/atmosphere?mech=moisture" },
      { name: "regional", url: "/workspace/regional" },
    ];

    for (const r of routes) {
      await page.goto(r.url);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible({ timeout: 15_000 });
      await page.waitForTimeout(300);
      await auditTouchTargets(page, `${testInfo.project.name}:${r.name}`);
    }

    // Also audit populated Evidence Report via SPA link from Trend Explorer
    await page.goto("/workspace/trend?variable=precipitation&region=sahel&start=1998&end=2025");
    await expect(page.getByText(/Sen’s slope|Sen's slope/i).first()).toBeVisible({
      timeout: 15_000,
    });
    await page.getByRole("link", { name: /Generate Evidence Report/i }).first().click();
    await expect(page.getByRole("heading", { level: 2, name: /Executive summary/i })).toBeVisible({
      timeout: 15_000,
    });
    await auditTouchTargets(page, `${testInfo.project.name}:report-populated`);
  });

  test("44px chart zoom controls are visible everywhere and Report TOC is non-sticky", async ({
    page,
  }, testInfo) => {
    await page.goto("/workspace/trend?variable=precipitation&region=sahel&start=1998&end=2025");
    await expect(page.getByText(/Sen’s slope|Sen's slope/i).first()).toBeVisible({
      timeout: 15_000,
    });

    for (const label of ["Zoom in", "Zoom out", "Reset zoom"]) {
      const btn = page.getByRole("button", { name: label }).first();
      await expect(btn).toBeVisible();
      const box = await btn.boundingBox();
      expect(box?.width ?? 0, `${label} width`).toBeGreaterThanOrEqual(43.5);
      expect(box?.height ?? 0, `${label} height`).toBeGreaterThanOrEqual(43.5);
    }

    // Navigate to populated Evidence Report and verify non-sticky section index
    await page.getByRole("link", { name: /Generate Evidence Report/i }).first().click();
    await expect(page.getByRole("heading", { level: 2, name: /Executive summary/i })).toBeVisible({
      timeout: 15_000,
    });

    const tocNav = page.getByRole("navigation", { name: "Report sections" });
    await expect(tocNav).toBeVisible();
    const tocPos = await tocNav.evaluate((el) => window.getComputedStyle(el).position);
    expect(tocPos).not.toBe("sticky");
    expect(tocPos).not.toBe("fixed");

    if (testInfo.project.name === "mobile-390") {
      for (const name of ["Download PDF", "Download Data (CSV)", "Copy Summary"]) {
        const btn = page.getByRole("button", { name });
        await expect(btn).toBeVisible();
        const box = await btn.boundingBox();
        expect(box?.height ?? 0).toBeGreaterThanOrEqual(43.5);
        expect(box?.width ?? 0).toBeGreaterThanOrEqual(300);
      }
    }
  });

  test("320px width and 200% zoom reflow with zero horizontal overflow and readable font sizes", async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop-1440", "Run once under desktop project");
    test.setTimeout(90_000);

    // 1. 320px narrow mobile reflow across all 5 screens
    await page.setViewportSize({ width: 320, height: 568 });
    const urls = [
      "/",
      "/workspace/trend?variable=precipitation&region=sahel&start=1998&end=2025",
      "/workspace/atmosphere?mech=moisture",
      "/workspace/regional",
      "/report",
    ];

    for (const url of urls) {
      await page.goto(url);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible({ timeout: 15_000 });
      await page.waitForTimeout(250);

      const metrics = await page.evaluate(() => {
        const bodyFont = parseFloat(window.getComputedStyle(document.body).fontSize);
        let minFont = 999;
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        let node = walker.nextNode();
        while (node) {
          if (node.textContent && node.textContent.trim().length > 0 && node.parentElement) {
            const el = node.parentElement;
            if (!el.closest(".sr-only")) {
              const style = window.getComputedStyle(el);
              if (style.display !== "none" && style.visibility !== "hidden") {
                const rect = el.getBoundingClientRect();
                if (rect.width > 0 && rect.height > 0) {
                  const fs = parseFloat(style.fontSize);
                  if (fs > 0 && fs < minFont) minFont = fs;
                }
              }
            }
          }
          node = walker.nextNode();
        }
        return {
          scrollWidth: document.documentElement.scrollWidth,
          innerWidth: window.innerWidth,
          bodyFont,
          minFont,
        };
      });

      expect(metrics.scrollWidth, `320px overflow on ${url}`).toBeLessThanOrEqual(
        metrics.innerWidth + 1
      );
      expect(metrics.bodyFont, `body font size on ${url}`).toBeGreaterThanOrEqual(16);
      expect(metrics.minFont, `min text font size on ${url}`).toBeGreaterThanOrEqual(11.9);
    }

    // 2. 200% zoom reflow (640x400 CSS viewport = 1280px desktop at 200% browser zoom)
    await page.setViewportSize({ width: 640, height: 400 });
    for (const url of urls) {
      await page.goto(url);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible({ timeout: 15_000 });
      await page.waitForTimeout(200);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 1
      );
      expect(overflow, `200% zoom overflow on ${url}`).toBe(false);
    }

    // 3. 200% text-size zoom (root font-size 32px at 1280px desktop)
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto("/workspace/trend?variable=precipitation&region=sahel&start=1998&end=2025");
    await expect(page.getByRole("heading", { level: 1, name: "Trend Explorer" })).toBeVisible({
      timeout: 15_000,
    });
    await page.addStyleTag({ content: "html { font-size: 32px !important; }" });
    await page.waitForTimeout(200);
    const textZoomOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1
    );
    expect(textZoomOverflow, "200% text resize overflow on Trend Explorer").toBe(false);
  });

  test("prefers-reduced-motion disables globe auto-rotation and CSS animations", async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop-1440", "Run once under desktop project");

    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible({ timeout: 15_000 });

    // Globe auto-rotation should start paused under prefers-reduced-motion: reduce
    await expect(page.getByRole("button", { name: "Play globe rotation" })).toBeVisible({
      timeout: 10_000,
    });

    await page.goto("/workspace/trend?variable=precipitation&region=sahel&start=1998&end=2025");
    await expect(page.getByText(/Sen’s slope|Sen's slope/i).first()).toBeVisible({
      timeout: 15_000,
    });

    const motionCheck = await page.evaluate(() => {
      const fade = document.querySelector(".es-result-fade");
      const fadeAnim = fade ? window.getComputedStyle(fade).animationName : "none";
      const btn = document.querySelector("button");
      const btnTransition = btn ? window.getComputedStyle(btn).transitionDuration : "0s";
      return { fadeAnim, btnTransition };
    });

    expect(motionCheck.fadeAnim).toBe("none");
    expect(parseFloat(motionCheck.btnTransition)).toBeLessThanOrEqual(0.01);
  });
});
