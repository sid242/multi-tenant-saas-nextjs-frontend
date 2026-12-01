import { expect, test } from "@playwright/test";

import { ROUTES } from "../src/config/routes";
import { completeStaffMfa } from "./helpers/staff-mfa";

test("searchable single-select supports keyboard filtering and closes only when focus leaves", async ({
  page,
}) => {
  await page.goto(ROUTES.PLATFORM.LOGIN);
  await page
    .getByLabel(/email/i)
    .fill(process.env.FOUNDATION_STAFF_EMAIL ?? "sid.superadmin@yopmail.com");
  await page
    .getByLabel(/^password/i)
    .fill(process.env.FOUNDATION_FIXTURE_PASSWORD ?? "Password@123456");
  await page.getByRole("button", { name: "Authenticate Platform Session" }).click();
  await completeStaffMfa(page);
  await expect(page).toHaveURL(new RegExp(`${ROUTES.PLATFORM.DASHBOARD}$`));
  for (const viewport of [
    { width: 1280, height: 800 },
    { width: 390, height: 844 },
  ]) {
    await page.setViewportSize(viewport);
    await page.goto(ROUTES.PLATFORM.SUPPORT_SESSION_NEW);
    const scope = page.getByRole("combobox", { name: "Access scope" });
    await scope.focus();
    await page.keyboard.press("Enter");
    await expect(scope).toHaveAttribute("aria-expanded", "true");
    // The selected value's clear button precedes the search field in the tab order.
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    const search = page.getByRole("textbox", { name: "Search options…" });
    await expect(search).toBeFocused();
    await page.keyboard.type("Assistance");
    await expect(page.getByRole("option", { name: "Read only", exact: true })).toHaveCount(0);
    await expect(
      page.getByRole("option", { name: "Assistance with limited writes" }),
    ).toBeVisible();
    await page.screenshot({
      path: test.info().outputPath(`select-${viewport.width}.png`),
      fullPage: true,
    });
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await expect(scope).toContainText("Assistance with limited writes");
    await expect(scope).toHaveAttribute("aria-expanded", "false");
    await scope.focus();
    await page.keyboard.press("Enter");
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    await expect(search).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    await expect(scope).toHaveAttribute("aria-expanded", "true");
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    await expect(scope).toHaveAttribute("aria-expanded", "false");
  }
});
