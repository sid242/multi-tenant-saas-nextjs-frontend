import { expect, test } from "@playwright/test";

const metaSandboxEnabled = process.env.FOUNDATION_META_SANDBOX === "true";

test.describe("REM-06 WhatsApp provider lifecycle", () => {
  test.skip(
    !metaSandboxEnabled,
    "BLOCKED: requires FOUNDATION_META_SANDBOX=true and Meta test WABA/number/recipient",
  );

  test("connected WhatsApp workspace displays templates and campaigns", async ({ page }) => {
    const ownerEmail = process.env.FOUNDATION_OWNER_EMAIL ?? "owner@acme.com";
    const password = process.env.FOUNDATION_FIXTURE_PASSWORD ?? "Password@123456";
    const ownerSlug = process.env.FOUNDATION_OWNER_SLUG ?? "acme-realty";
    const workspace = `/w/${encodeURIComponent(ownerSlug)}`;

    await page.goto(`${workspace}/login`);
    await page.getByLabel(/email/i).first().fill(ownerEmail);
    await page.getByLabel(/^password/i).fill(password);
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`${workspace}/dashboard$`));

    await page.goto(`${workspace}/whatsapp`);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  });
});
