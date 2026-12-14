import { execFileSync } from "node:child_process";
import path from "node:path";
import { expect, test } from "@playwright/test";
import { z } from "zod";

const MOCK_PLANS = [
  {
    id: "00000000-0000-4000-8000-000000000001",
    key: "FREE",
    name: "Starter Free",
    description: "For small teams getting started",
    priceCents: 0,
    priceMonthlyMinor: 0,
    priceYearlyMinor: 0,
    currency: "INR",
    billingInterval: "MONTHLY",
    isActive: true,
    isPublic: true,
    features: ["Up to 5 members"],
    createdAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "00000000-0000-4000-8000-000000000002",
    key: "PRO",
    name: "Pro",
    description: "For growing teams",
    priceCents: 99900,
    priceMonthlyMinor: 99900,
    priceYearlyMinor: 999000,
    currency: "INR",
    billingInterval: "MONTHLY",
    isActive: true,
    isPublic: true,
    isFeatured: true,
    badge: "Popular",
    features: ["Up to 25 members", "Custom roles"],
    createdAt: "2026-01-01T00:00:00.000Z",
  },
];

test.describe("Pricing, registration, verification and workspace entry", () => {
  test("carries selected plan and interval from pricing through register and verify-email", async ({
    page,
  }) => {
    await page.route("**/api/proxy/plans**", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ success: true, data: MOCK_PLANS }),
      });
    });

    await page.route("**/api/proxy/tenants", async (route) => {
      await route.fulfill({ status: 401, contentType: "application/json", body: "{}" });
    });

    await page.route("**/api/auth/register", async (route) => {
      const payload = route.request().postDataJSON() as Record<string, unknown>;
      expect(payload.planKey).toBe("PRO");
      expect(payload.billingInterval).toBe("yearly");
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          success: true,
          data: {
            emailVerificationRequired: true,
            user: { id: "u-1", email: payload.email, firstName: "Ada", lastName: "Lovelace" },
          },
        }),
      });
    });

    await page.route("**/api/auth/verify-email", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          success: true,
          data: { message: "Email verified successfully." },
        }),
      });
    });

    // 1. Pricing -> select Annual & Pro CTA
    await page.goto("/pricing");
    await page.getByRole("button", { name: /Annual/i }).click();

    const proRegisterLink = page.locator('a[href*="/register?plan=PRO&interval=yearly"]').first();
    await expect(proRegisterLink).toBeVisible();
    await proRegisterLink.click();

    await expect(page).toHaveURL(/\/register\?plan=PRO&interval=yearly/);

    // 2. Register -> Check your email links keep plan & interval
    await page.getByLabel("First name").fill("Ada");
    await page.getByLabel("Last name").fill("Lovelace");
    await page.getByLabel("Email").fill("ada@example.com");
    await page.getByLabel(/^Password(?:\s*\*)?$/).fill("Password@123");
    await page.getByRole("button", { name: /Create Account|Sign up|Register/i }).click();

    await expect(page.getByText("Check your email")).toBeVisible();
    await expect(page.locator('a[href*="/verify-email?plan=PRO&interval=yearly"]')).toBeVisible();
    await expect(page.locator('a[href*="/login?plan=PRO&interval=yearly"]')).toBeVisible();

    // 3. Verify email -> Continue to Sign In keeps plan & interval
    await page.goto("/verify-email?token=test-token&plan=PRO&interval=yearly");
    await expect(
      page.getByRole("heading", { name: "Email Verified Successfully", exact: true }),
    ).toBeVisible();
    const signInLink = page.getByRole("link", { name: "Continue to Sign In" });
    await expect(signInLink).toHaveAttribute("href", /\/login\?plan=PRO&interval=yearly/);
  });

  test("routes a verified user with no memberships to workspace creation", async ({ page }) => {
    const backend = path.resolve(
      process.cwd(),
      process.env.FOUNDATION_BACKEND_DIR ?? "../multi-tenant-saas-nodejs-backend",
    );
    const fixture = (...args: string[]) =>
      execFileSync(
        process.execPath,
        [
          "--import",
          "tsx",
          "--env-file-if-exists=.env",
          "src/scripts/onboarding-browser-fixture.ts",
          ...args,
        ],
        { cwd: backend, encoding: "utf8" },
      );
    const account = z
      .object({ id: z.string().uuid(), email: z.string().email(), password: z.string() })
      .parse(JSON.parse(fixture("create")));
    try {
      await page.goto("/login?plan=PRO&interval=yearly");
      await page.getByLabel(/email/i).first().fill(account.email);
      await page.getByLabel(/^password/i).fill(account.password);
      await page.getByRole("button", { name: "Sign in", exact: true }).click();
      await expect(page).toHaveURL(/\/onboarding\/create-workspace\?plan=PRO&interval=yearly/);
      await expect(page.getByLabel("Workspace Name", { exact: true })).toBeVisible();
      await expect(page.getByLabel("Workspace URL", { exact: true })).toBeVisible();
    } finally {
      fixture("delete", account.id);
    }
  });
});
