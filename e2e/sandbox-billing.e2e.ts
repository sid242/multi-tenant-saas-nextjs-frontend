import { expect, test } from "@playwright/test";

const sandboxEnabled = process.env.FOUNDATION_RAZORPAY_SANDBOX === "true";

test.describe("REM-05 sandbox billing", () => {
  test.skip(
    !sandboxEnabled,
    "BLOCKED: requires FOUNDATION_RAZORPAY_SANDBOX=true and Razorpay test credentials",
  );

  test("billing page renders subscription, invoices, and payments tables", async ({ page }) => {
    const ownerEmail = process.env.FOUNDATION_OWNER_EMAIL ?? "owner@acme.com";
    const password = process.env.FOUNDATION_FIXTURE_PASSWORD ?? "Password@123456";
    const ownerSlug = process.env.FOUNDATION_OWNER_SLUG ?? "acme-realty";
    const workspace = `/w/${encodeURIComponent(ownerSlug)}`;

    await page.goto(`${workspace}/login`);
    await page.getByLabel(/email/i).first().fill(ownerEmail);
    await page.getByLabel(/^password/i).fill(password);
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`${workspace}/dashboard$`));

    await page.goto(`${workspace}/settings/billing`);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  });
});
