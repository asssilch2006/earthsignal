import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

async function assertNoSeriousViolations(page: Page, contextLabel: string) {
  const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();

  const seriousOrCritical = results.violations.filter(
    (v) => v.impact === "serious" || v.impact === "critical"
  );

  if (results.violations.length > 0) {
    const summary = results.violations.map((v) => ({
      id: v.id,
      impact: v.impact,
      help: v.help,
      nodes: v.nodes.slice(0, 3).map((n) => ({
        target: n.target,
        failureSummary: n.failureSummary,
      })),
    }));
    // Fail on any WCAG 2.2 AA violation (strict), while printing clear diagnostics.
    expect(
      seriousOrCritical,
      `${contextLabel} had serious/critical axe violations: ${JSON.stringify(summary, null, 2)}`
    ).toEqual([]);
    expect(
      results.violations,
      `${contextLabel} had axe violations: ${JSON.stringify(summary, null, 2)}`
    ).toEqual([]);
  }
}

async function assertNoHorizontalOverflow(page: Page, contextLabel: string) {
  const metrics = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  expect(
    metrics.scrollWidth,
    `${contextLabel} overflowed horizontally (${metrics.scrollWidth}px > ${metrics.innerWidth}px)`
  ).toBeLessThanOrEqual(metrics.innerWidth + 1);
}

const CORE_ROUTES = [
  { name: "overview", url: "/", heading: /Trace what changed/i },
  {
    name: "trend-success",
    url: "/workspace/trend?variable=precipitation&region=sahel&start=1998&end=2025",
    heading: "Trend Explorer",
  },
  {
    name: "atmosphere-moisture",
    url: "/workspace/atmosphere?mech=moisture",
    heading: "Atmospheric Investigator",
  },
  {
    name: "atmosphere-convection",
    url: "/workspace/atmosphere?mech=convection",
    heading: "Atmospheric Investigator",
  },
  {
    name: "atmosphere-dust",
    url: "/workspace/atmosphere?mech=dust",
    heading: "Atmospheric Investigator",
  },
  {
    name: "regional-initial",
    url: "/workspace/regional",
    heading: "Regional Comparison",
  },
  {
    name: "report-empty",
    url: "/report",
    heading: /EarthSignal Scientific Investigation Report/i,
  },
] as const;

const SEVEN_SCENARIOS = [
  { scenario: "success", waitText: /Sen’s slope|Sen's slope/i },
  { scenario: "no_data", waitText: /No verified data for this variable and period/i },
  { scenario: "not_verified", waitText: /This dataset has not yet been verified/i },
  { scenario: "insufficient", waitText: /Too few valid observations for reliable trend analysis/i },
  { scenario: "non_significant", waitText: /No statistically significant monotonic trend/i },
  { scenario: "error", waitText: /Analysis could not be completed/i },
] as const;

test.describe("WCAG 2.2 AA audit across all screens and seven states", () => {
  for (const route of CORE_ROUTES) {
    test(`${route.name} passes axe-core WCAG 2.2 AA with zero overflow`, async ({
      page,
    }) => {
      await page.goto(route.url);
      await expect(page.getByRole("heading", { level: 1, name: route.heading })).toBeVisible({
        timeout: 15_000,
      });
      // Allow settled content to render
      await page.waitForTimeout(300);

      await assertNoHorizontalOverflow(page, route.name);
      await assertNoSeriousViolations(page, route.name);
    });
  }

  test("regional-computed passes axe-core WCAG 2.2 AA after Apply Comparison", async ({
    page,
  }) => {
    await page.goto("/workspace/regional");
    await expect(
      page.getByRole("heading", { level: 1, name: "Regional Comparison" })
    ).toBeVisible({ timeout: 15_000 });

    await page.getByRole("button", { name: "Apply Comparison" }).click();
    await expect(
      page.getByRole("table", { name: /Sub-Regional Trend Summary Table/i })
    ).toBeVisible({
      timeout: 15_000,
    });

    await assertNoHorizontalOverflow(page, "regional-computed");
    await assertNoSeriousViolations(page, "regional-computed");
  });

  test("report-populated passes axe-core WCAG 2.2 AA after running Trend Explorer", async ({
    page,
  }, testInfo) => {
    test.setTimeout(60_000);
    await page.goto("/workspace/trend?variable=precipitation&region=sahel&start=1998&end=2025");
    await expect(page.getByText(/Sen’s slope|Sen's slope/i).first()).toBeVisible({
      timeout: 15_000,
    });

    const trendAria =
      testInfo.project.name === "desktop-1440" ? await page.locator("main").ariaSnapshot() : null;

    // Navigate via SPA link so in-memory analysis state stays populated
    await page.getByRole("link", { name: /Generate Evidence Report/i }).first().click();
    await expect(
      page.getByRole("heading", { level: 1, name: /EarthSignal Scientific Investigation Report/i })
    ).toBeVisible({ timeout: 15_000 });
    await expect(page.getByRole("heading", { level: 2, name: /Executive summary/i })).toBeVisible({
      timeout: 15_000,
    });

    await assertNoHorizontalOverflow(page, "report-populated");
    await assertNoSeriousViolations(page, "report-populated");

    // Capture ARIA snapshot on desktop for accessibility audit evidence
    if (testInfo.project.name === "desktop-1440" && trendAria) {
      const reportAria = await page.locator("main").ariaSnapshot();
      const outDir = path.resolve(process.cwd(), "playwright-screenshots");
      fs.mkdirSync(outDir, { recursive: true });
      fs.writeFileSync(
        path.join(outDir, "aria-snapshots.json"),
        JSON.stringify({ trendAria, reportAria }, null, 2)
      );
    }
  });

  for (const item of SEVEN_SCENARIOS) {
    test(`trend scenario "${item.scenario}" passes axe-core WCAG 2.2 AA`, async ({ page }) => {
      await page.goto(
        `/workspace/trend?variable=precipitation&region=sahel&start=1998&end=2025&scenario=${item.scenario}`
      );
      await expect(page.getByRole("heading", { level: 1, name: "Trend Explorer" })).toBeVisible({
        timeout: 15_000,
      });
      await expect(page.getByText(item.waitText).first()).toBeVisible({ timeout: 15_000 });

      await assertNoHorizontalOverflow(page, `trend-${item.scenario}`);
      await assertNoSeriousViolations(page, `trend-${item.scenario}`);
    });
  }

  test('trend scenario "loading" passes axe-core WCAG 2.2 AA while loading skeleton is shown', async ({
    page,
  }) => {
    await page.goto(
      "/workspace/trend?variable=precipitation&region=sahel&start=1998&end=2025&scenario=loading"
    );
    await expect(page.getByRole("heading", { level: 1, name: "Trend Explorer" })).toBeVisible({
      timeout: 15_000,
    });
    await expect(page.locator('[aria-busy="true"] >> visible=true').first()).toBeVisible({
      timeout: 5_000,
    });

    await assertNoHorizontalOverflow(page, "trend-loading");
    await assertNoSeriousViolations(page, "trend-loading");
  });
});
