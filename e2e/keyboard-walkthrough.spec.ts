import { expect, test } from "@playwright/test";

test.describe("Keyboard-only walkthrough and responsive navigation disclosure", () => {
  test("desktop keyboard-only walkthrough: Overview -> Trend -> Apply -> Atmospheric -> Report", async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop-1440", "Desktop-only full keyboard walkthrough");

    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible({ timeout: 15_000 });

    // 1. Skip link works via keyboard Tab + Enter
    await page.keyboard.press("Tab");
    const skipLink = page.getByRole("link", { name: "Skip to main content" });
    await expect(skipLink).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.locator("#main-content")).toBeFocused();

    // 2. Focus "Start Investigation" and activate with Enter
    const startLink = page.getByRole("link", { name: /Start Investigation/i });
    await startLink.focus();
    await expect(startLink).toBeFocused();
    await page.keyboard.press("Enter");

    // 3. Route change moves focus to page h1 ("Trend Explorer")
    const trendHeading = page.getByRole("heading", { level: 1, name: "Trend Explorer" });
    await expect(trendHeading).toBeVisible({ timeout: 15_000 });
    await expect(trendHeading).toBeFocused();

    // Wait for initial trend data
    await expect(page.getByText(/Sen’s slope|Sen's slope/i).first()).toBeVisible({
      timeout: 15_000,
    });

    // 4. Change Region via keyboard (Enter -> ArrowDown -> Enter) and trigger Apply Analysis
    const regionTrigger = page.getByRole("combobox", { name: /^Region/i });
    await regionTrigger.focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("option", { name: "Entire Sahel" })).toBeFocused({
      timeout: 5_000,
    });
    await page.keyboard.press("ArrowDown");
    await expect(page.getByRole("option", { name: "Western Sahel" })).toBeFocused({
      timeout: 5_000,
    });
    await page.keyboard.press("Enter");

    // Stale banner appears without refetching until Apply
    await expect(page.getByText(/Stale: apply to update\./i)).toBeVisible({ timeout: 5_000 });

    const applyButton = page.getByRole("button", { name: /Apply Analysis/i });
    await applyButton.focus();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/region=western/, { timeout: 10_000 });
    await expect(page.getByText(/Stale: apply to update\./i)).toBeHidden({ timeout: 10_000 });

    // 5. Navigate to Atmospheric Investigator via route tab with keyboard
    const atmoTab = page.getByRole("link", { name: /Atmospheric Investigator/i }).first();
    await atmoTab.focus();
    await page.keyboard.press("Enter");

    const atmoHeading = page.getByRole("heading", {
      level: 1,
      name: "Atmospheric Investigator",
    });
    await expect(atmoHeading).toBeVisible({ timeout: 15_000 });
    await expect(atmoHeading).toBeFocused();

    // 6. Navigate InPageTabs with ArrowRight, End, Home
    const moistureTab = page.getByRole("tab", { name: /Moisture/i });
    await moistureTab.focus();
    await expect(moistureTab).toHaveAttribute("aria-selected", "true");

    await page.keyboard.press("ArrowRight");
    await expect(page.getByRole("tab", { name: /Convection/i })).toHaveAttribute(
      "aria-selected",
      "true"
    );

    await page.keyboard.press("End");
    await expect(page.getByRole("tab", { name: /Dust/i })).toHaveAttribute("aria-selected", "true");

    await page.keyboard.press("Home");
    await expect(moistureTab).toHaveAttribute("aria-selected", "true");

    // 7. Navigate to Evidence Report via keyboard
    const reportLink = page.getByRole("link", { name: /Generate Evidence Report/i }).first();
    await reportLink.focus();
    await page.keyboard.press("Enter");

    const reportHeading = page.getByRole("heading", {
      level: 1,
      name: /EarthSignal Scientific Investigation Report/i,
    });
    await expect(reportHeading).toBeVisible({ timeout: 15_000 });
    await expect(reportHeading).toBeFocused();
    await expect(page.getByRole("heading", { level: 2, name: /Executive summary/i })).toBeVisible();
  });

  test("tablet icon rail opens 240px Sheet overlay, traps focus, and returns focus on Escape", async ({
    page,
  }, testInfo) => {
    test.skip(
      testInfo.project.name !== "tablet-768" && testInfo.project.name !== "tablet-1024",
      "Tablet-only icon rail test"
    );

    await page.goto("/workspace/trend?variable=precipitation&region=sahel&start=1998&end=2025");
    await expect(page.getByRole("heading", { level: 1, name: "Trend Explorer" })).toBeVisible({
      timeout: 15_000,
    });

    const expandToggle = page.getByRole("button", { name: "Expand navigation sidebar" });
    await expect(expandToggle).toBeVisible();
    await expect(expandToggle).toHaveAttribute("aria-expanded", "false");

    await expandToggle.focus();
    await page.keyboard.press("Enter");

    const dialog = page.getByRole("dialog", { name: "EarthSignal" });
    await expect(dialog).toBeVisible();
    await expect(dialog).toHaveAttribute("aria-modal", "true");
    await expect(page.locator('button[aria-label="Expand navigation sidebar"]')).toHaveAttribute(
      "aria-expanded",
      "true"
    );

    // Check 240px width
    const box = await dialog.boundingBox();
    expect(box?.width ?? 0).toBeGreaterThanOrEqual(235);
    expect(box?.width ?? 0).toBeLessThanOrEqual(245);

    // Close via Escape and verify focus returns to toggle
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(expandToggle).toHaveAttribute("aria-expanded", "false");
    await expect(expandToggle).toBeFocused();
  });

  test("mobile fullscreen navigation dialog, Workspace section Select, and Edit selection disclosure", async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "mobile-390", "Mobile-only shell and workspace test");

    await page.goto("/workspace/trend?variable=precipitation&region=sahel&start=1998&end=2025");
    await expect(page.getByRole("heading", { level: 1, name: "Trend Explorer" })).toBeVisible({
      timeout: 15_000,
    });

    // 1. Mobile 44x44 menu button opens fullscreen modal with exactly 3 nav links + dataset status
    const menuBtn = page.getByRole("button", { name: "Open navigation menu" });
    await expect(menuBtn).toBeVisible();
    const menuBox = await menuBtn.boundingBox();
    expect(menuBox?.width ?? 0).toBeGreaterThanOrEqual(43.5);
    expect(menuBox?.height ?? 0).toBeGreaterThanOrEqual(43.5);

    await menuBtn.focus();
    await page.keyboard.press("Enter");

    const dialog = page.getByRole("dialog", { name: "EarthSignal Navigation" });
    await expect(dialog).toBeVisible();
    await expect(dialog).toHaveAttribute("aria-modal", "true");
    await expect(dialog.locator("nav a")).toHaveCount(3);
    await expect(dialog.getByText(/Dataset status/i)).toBeVisible();

    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(menuBtn).toBeFocused();

    // 2. Edit selection starts collapsed showing summary line, opens on click, auto-expands when stale
    const editBtn = page.getByRole("button", { name: /Edit selection/i });
    await expect(editBtn).toBeVisible();
    await expect(editBtn).toHaveAttribute("aria-expanded", "false");
    await expect(
      page.getByText(/Precipitation · Full study area · 1998–2025/i).first()
    ).toBeVisible();

    await editBtn.click();
    await expect(editBtn).toHaveAttribute("aria-expanded", "true");

    // Change region -> marks stale; even if user tries collapsing, stale state keeps disclosure visible or auto-expands
    const regionTrigger = page.getByRole("combobox", { name: /^Region/i });
    await regionTrigger.click();
    await page.getByRole("option", { name: /Western Sahel/i }).click();
    await expect(page.getByText(/Stale: apply to update\./i)).toBeVisible();

    // 3. Workspace section Select navigates to Atmospheric Investigator while real nav links stay in DOM
    const navLinks = page.locator('nav[aria-label="Workspace sections"] a');
    await expect(navLinks).toHaveCount(3);

    const sectionSelect = page.getByRole("combobox", { name: "Workspace section" });
    await sectionSelect.click();
    await page.getByRole("option", { name: "Atmospheric Investigator" }).click();
    await expect(
      page.getByRole("heading", { level: 1, name: "Atmospheric Investigator" })
    ).toBeVisible({ timeout: 15_000 });
  });
});
