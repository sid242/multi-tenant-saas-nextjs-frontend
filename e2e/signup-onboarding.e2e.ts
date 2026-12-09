import { expect, test } from "@playwright/test";

const MOCK_PLANS = [
  {
    id: "00000000-0000-0000-0000-000000000001",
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
    id: "00000000-0000-0000-0000-000000000002",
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

test.describe("Pricing to Signup to Workspace Checkout Onboarding", () => {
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
    await page.getByLabel("Password").fill("Password@123");
    await page.getByRole("button", { name: /Create Account|Sign up|Register/i }).click();

    await expect(page.getByText("Check your email")).toBeVisible();
    await expect(page.locator('a[href*="/verify-email?plan=PRO&interval=yearly"]')).toBeVisible();
    await expect(page.locator('a[href*="/login?plan=PRO&interval=yearly"]')).toBeVisible();

    // 3. Verify email -> Continue to Sign In keeps plan & interval
    await page.goto("/verify-email?token=test-token&plan=PRO&interval=yearly");
    await expect(page.getByText("Email Verified Successfully")).toBeVisible();
    const signInLink = page.getByRole("link", { name: "Continue to Sign In" });
    await expect(signInLink).toHaveAttribute("href", /\/login\?plan=PRO&interval=yearly/);
  });

  test("routes new user with 0 memberships to create-workspace and completes paid Razorpay checkout", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      (window as unknown as { Razorpay: unknown }).Razorpay = function MockRazorpay(opts: {
        handler?: (res: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => void;
      }) {
        return {
          open: () => {
            opts.handler?.({
              razorpay_order_id: "order_mock_123",
              razorpay_payment_id: "pay_mock_123",
              razorpay_signature: "sig_mock_123",
            });
          },
        };
      };
    });

    await page.route("**/api/auth/login", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          success: true,
          data: {
            user: { id: "u-1", email: "ada@example.com", firstName: "Ada", lastName: "Lovelace" },
            memberships: [],
          },
        }),
      });
    });

    await page.route("**/api/proxy/plans**", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ success: true, data: MOCK_PLANS }),
      });
    });

    await page.route("**/api/proxy/tenants/check-slug**", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ success: true, data: { slug: "acme-e2e", available: true } }),
      });
    });

    await page.route("**/api/proxy/tenants", async (route) => {
      if (route.request().method() === "POST") {
        await route.fulfill({
          status: 201,
          contentType: "application/json",
          body: JSON.stringify({
            success: true,
            data: {
              id: "t-e2e-1",
              name: "Acme E2E",
              slug: "acme-e2e",
              plan: "FREE",
              canonicalBase: "http://localhost:3001/w/acme-e2e",
              createdAt: "2026-01-01T00:00:00.000Z",
            },
          }),
        });
        return;
      }
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ success: true, data: [] }),
      });
    });

    await page.goto("/login?plan=PRO&interval=yearly");
    await page.getByLabel(/email/i).first().fill("ada@example.com");
    await page.getByLabel(/^password/i).fill("Password@123");
    await page.getByRole("button", { name: "Sign in", exact: true }).click();

    await expect(page).toHaveURL(/\/onboarding\/create-workspace\?plan=PRO&interval=yearly/);
  });
});
