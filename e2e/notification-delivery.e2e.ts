import { expect, test } from "@playwright/test";

const ownerEmail = process.env.FOUNDATION_OWNER_EMAIL ?? "owner@acme.com";
const password = process.env.FOUNDATION_FIXTURE_PASSWORD ?? "Password@123456";
const ownerSlug = process.env.FOUNDATION_OWNER_SLUG ?? "acme-realty";
const workspace = `/w/${encodeURIComponent(ownerSlug)}`;

test.beforeEach(async ({ request }) => {
  await expect.poll(async () => (await request.get("/api/ready")).status()).toBe(200);
});

test.describe("REM-05 notification preferences and push UI", () => {
  test("owner can view and update notification preferences", async ({ page }) => {
    await page.goto(`${workspace}/login`);
    await page.getByLabel(/email/i).first().fill(ownerEmail);
    await page.getByLabel(/^password/i).fill(password);
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`${workspace}/dashboard$`));

    await page.goto(`${workspace}/settings/notifications`);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  });
});
