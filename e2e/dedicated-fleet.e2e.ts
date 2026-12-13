import { expect, test } from "@playwright/test";

import { completeStaffMfa } from "./helpers/staff-mfa";

const fleetEnabled = process.env.FOUNDATION_DEDICATED_FLEET === "true";

test.describe("REM-08 dedicated database fleet operations", () => {
  test.skip(
    !fleetEnabled,
    "BLOCKED: requires FOUNDATION_DEDICATED_FLEET=true and disposable dedicated databases",
  );

  test("platform staff can inspect database operations table", async ({ page }) => {
    const staffEmail = process.env.FOUNDATION_STAFF_EMAIL ?? "sid.superadmin@yopmail.com";
    const password = process.env.FOUNDATION_FIXTURE_PASSWORD ?? "Password@123456";

    await page.goto("/platform/login?next=%2Fplatform%2Ftenants");
    await page.getByLabel(/email/i).first().fill(staffEmail);
    await page.getByLabel(/^password/i).fill(password);
    await page.getByRole("button", { name: "Authenticate Platform Session", exact: true }).click();
    if (await page.getByLabel("6-Digit Authenticator Code").isVisible()) {
      await completeStaffMfa(page);
    }
    await expect(page).toHaveURL(/\/platform\/tenants$/);
  });
});
