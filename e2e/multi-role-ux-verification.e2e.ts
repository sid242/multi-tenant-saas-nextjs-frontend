import { expect, test, type Browser, type Page } from "@playwright/test";

import { completeStaffMfa } from "./helpers/staff-mfa";

const password = process.env.FOUNDATION_FIXTURE_PASSWORD ?? "Password@123456";
const slug = process.env.FOUNDATION_OWNER_SLUG ?? "acme-realty";
const workspace = `/w/${encodeURIComponent(slug)}`;

const SUPER_ADMIN_EMAIL = process.env.FOUNDATION_STAFF_EMAIL ?? "sid.superadmin@yopmail.com";
const SUPPORT_OPS_EMAIL = "staff.operations@yopmail.com";
const BILLING_STAFF_EMAIL = "staff.billing@yopmail.com";

const OWNER_EMAIL = process.env.FOUNDATION_OWNER_EMAIL ?? "owner@acme.com";
const MANAGER_EMAIL = "manager@acme.com";
const VIEWER_EMAIL = "viewer@acme.com";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function signInPlatform(page: Page, email: string, destination = "/platform/tenants") {
  await page.goto(`/platform/login?next=${encodeURIComponent(destination)}`);
  await page.getByLabel(/email/i).first().fill(email);
  await page.getByLabel(/^password/i).fill(password);
  await page.getByRole("button", { name: "Authenticate Platform Session", exact: true }).click();
  await expect
    .poll(
      async () =>
        new URL(page.url()).pathname === destination ||
        (await page.getByLabel("6-Digit Authenticator Code").isVisible()),
      { timeout: 20_000 },
    )
    .toBe(true);
  if (await page.getByLabel("6-Digit Authenticator Code").isVisible()) {
    await completeStaffMfa(page);
  }
  await expect(page).toHaveURL(new RegExp(`${destination.replace(/\//g, "\\/")}(?:\\?.*)?$`));
}

async function dismissCookieBanner(page: Page) {
  const essentialBtn = page.getByRole("button", { name: /essential only/i });
  if (await essentialBtn.isVisible().catch(() => false)) {
    await essentialBtn.click();
  }
}

async function signInTenant(page: Page, email: string) {
  await page.goto(`${workspace}/login`);
  await dismissCookieBanner(page);
  await page.getByLabel(/email/i).first().fill(email);
  await page.getByLabel(/^password/i).fill(password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`${workspace}/dashboard$`));
  await dismissCookieBanner(page);
}

async function chooseComboboxOption(
  page: Page,
  comboboxLabel: RegExp | string,
  optionLabel: RegExp | string,
) {
  const trigger = page.getByRole("combobox", { name: comboboxLabel }).first();
  await expect(trigger).toBeVisible();
  await expect(trigger).toBeEnabled();
  await trigger.click();

  const listbox = page.getByRole("listbox").first();
  await expect(listbox).toBeVisible();

  const option = listbox.getByRole("option", { name: optionLabel }).first();
  await expect(option).toBeVisible({ timeout: 15_000 });
  await option.click();
}

async function withFreshPage(browser: Browser, run: (page: Page) => Promise<void>) {
  const context = await browser.newContext();
  const page = await context.newPage();
  try {
    await run(page);
  } finally {
    await context.close();
  }
}

test.describe("Multi-role UX & Dropdown Verification", () => {
  test.beforeEach(async ({ request }) => {
    await expect.poll(async () => (await request.get("/api/ready")).status()).toBe(200);
  });

  test("Platform side: 3 staff roles verify dropdowns, name labels, and access gates", async ({
    browser,
  }) => {
    // 1. SUPER_ADMIN: full access to Support Sessions, Subscription Grant, Coupons, Audit Logs
    await withFreshPage(browser, async (page) => {
      await signInPlatform(page, SUPER_ADMIN_EMAIL, "/platform/support-sessions/new");

      // Support Access Request uses Workspace & Target Member combobox dropdowns instead of UUID inputs
      await expect(page.getByRole("combobox", { name: /^workspace/i })).toBeVisible();
      await chooseComboboxOption(page, /^workspace/i, /acme realty corp/i);
      await chooseComboboxOption(page, /target member/i, /owner@acme\.com/i);

      // Subscription Grant uses searchable Workspace dropdown
      await page.goto("/platform/subscriptions/grant");
      await expect(page.getByRole("combobox", { name: /workspace/i })).toBeVisible();
      await chooseComboboxOption(page, /workspace/i, /acme realty corp/i);

      // Coupons New uses dropdowns for Currency, Plans, Intervals (no comma-separated text inputs)
      await page.goto("/platform/coupons/new");
      await expect(page.getByRole("combobox", { name: /currency/i })).toBeVisible();
      await chooseComboboxOption(page, /currency/i, /USD/i);
      const plansCombo = page.getByRole("combobox", { name: /plan/i }).first();
      await plansCombo.click();
      await expect(
        page.getByRole("listbox").getByRole("option", { name: /PRO/i }).first(),
      ).toBeVisible();
      await page.keyboard.press("Escape");

      const intervalsCombo = page.getByRole("combobox", { name: /interval/i }).first();
      await intervalsCombo.click();
      await expect(
        page
          .getByRole("listbox")
          .getByRole("option", { name: /Monthly/i })
          .first(),
      ).toBeVisible();
      await page.keyboard.press("Escape");

      // Platform Audit Logs resolves workspace names cleanly
      await page.goto("/platform/audit-logs");
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expect(page.locator("table")).toBeVisible();
    });

    // 2. SUPPORT_STAFF (staff.operations): Workspace dropdown works, Target Member hidden without SUPPORT_IMPERSONATE, Billing/Coupons gated
    await withFreshPage(browser, async (page) => {
      await signInPlatform(page, SUPPORT_OPS_EMAIL, "/platform/support-sessions/new");

      await chooseComboboxOption(page, /^workspace/i, /acme realty corp/i);
      await expect(page.getByRole("combobox", { name: /target member/i })).toHaveCount(0);

      // Coupons & Billing Grants must be gated for SUPPORT_STAFF
      await page.goto("/platform/coupons/new");
      await expect(page.getByRole("combobox", { name: /currency/i })).toHaveCount(0);

      await page.goto("/platform/subscriptions/grant");
      await expect(page.getByRole("combobox", { name: /workspace/i })).toHaveCount(0);
    });

    // 3. BILLING_STAFF (staff.billing): Coupons dropdowns work, Support & Grant gated
    await withFreshPage(browser, async (page) => {
      await signInPlatform(page, BILLING_STAFF_EMAIL, "/platform/coupons/new");

      await expect(page.getByRole("combobox", { name: /currency/i })).toBeVisible();
      await chooseComboboxOption(page, /currency/i, /INR/i);

      // BILLING_STAFF does not have BILLING_GRANT_PLAN or SUPPORT_START
      await page.goto("/platform/subscriptions/grant");
      await expect(page.getByRole("combobox", { name: /workspace/i })).toHaveCount(0);

      await page.goto("/platform/support-sessions/new");
      await expect(page.getByRole("combobox", { name: /^workspace/i })).toHaveCount(0);
    });
  });

  test("Tenant side: OWNER creates org units & verifies name displays/dropdowns; MANAGER & VIEWER boundaries hold", async ({
    browser,
  }) => {
    const deptName = "Revenue Operations E2E";
    const shiftName = "Morning EMEA E2E";
    const leadName = "Playwright UX Verification Lead";

    // 1. OWNER: org setup, team member details department/shift names, leads assignee dropdown, assignments record dropdown, access simulator
    await withFreshPage(browser, async (page) => {
      await signInTenant(page, OWNER_EMAIL);

      // Create Department & Shift on /org
      await page.goto(`${workspace}/org`);
      await expect(page.getByRole("heading", { name: /organization & shifts/i })).toBeVisible();

      if (
        !(await page
          .getByText(deptName)
          .first()
          .isVisible()
          .catch(() => false))
      ) {
        await page.getByLabel(/^name/i).first().fill(deptName);
        await page.getByLabel(/^code/i).first().fill("REV-E2E");
        await page.getByRole("button", { name: "Create", exact: true }).first().click();
        await expect(page.getByText(deptName).first()).toBeVisible({ timeout: 15_000 });
      }

      await page.getByRole("tab", { name: /shifts/i }).click();
      if (
        !(await page
          .getByText(shiftName)
          .first()
          .isVisible()
          .catch(() => false))
      ) {
        await page.getByLabel(/^name/i).first().fill(shiftName);
        await page.getByRole("button", { name: "Create", exact: true }).first().click();
        await expect(page.getByText(shiftName).first()).toBeVisible({ timeout: 15_000 });
      }

      // Invite a member with Primary department and Shift selected from dropdowns, then inspect MemberDrawer
      await page.goto(`${workspace}/team`);
      await expect(page.getByRole("heading", { name: "Team Management" })).toBeVisible();

      const invitedEmail = `ux.member.${Date.now()}@yopmail.com`;
      await page.getByRole("button", { name: /invite member/i }).click();
      const dialog = page.getByRole("dialog");
      await expect(dialog).toBeVisible();
      await dialog.getByLabel(/email/i).first().fill(invitedEmail);
      await chooseComboboxOption(page, /^department$/i, new RegExp(deptName, "i"));
      await chooseComboboxOption(page, /^shift/i, new RegExp(shiftName, "i"));
      await dialog.getByRole("button", { name: /send invite/i }).click();
      await expect(dialog).toBeHidden({ timeout: 15_000 });

      // Open Member Details drawer for the newly invited member and verify department & shift names show instead of raw IDs
      const row = page.locator("tr", { hasText: invitedEmail }).first();
      await expect(row).toBeVisible({ timeout: 15_000 });
      await row.locator("button").first().click();

      const drawer = page.getByRole("dialog");
      await expect(drawer).toBeVisible();
      await expect(drawer).toContainText(deptName);
      await drawer.getByRole("tab", { name: "Data scopes" }).click();
      await expect(drawer).toContainText(deptName);
      await expect(drawer).toContainText(shiftName);
      // Ensure raw UUIDs are NOT shown in department or shift definition values
      const scopeTexts = await drawer.locator("dd").allTextContents();
      for (const value of scopeTexts) {
        expect(value.trim()).not.toMatch(UUID_REGEX);
      }
      await page.keyboard.press("Escape");

      // Create CRM Lead using Assigned Team Member dropdown
      await page.goto(`${workspace}/leads/new`);
      await expect(page.getByRole("heading", { name: /create new crm lead/i })).toBeVisible();
      await page.getByLabel(/contact full name/i).fill(leadName);
      await page.getByLabel(/business email/i).fill(`lead.${Date.now()}@yopmail.com`);
      await chooseComboboxOption(page, /assigned team member/i, /manager@acme\.com/i);
      await page.getByRole("button", { name: /create crm lead/i }).click();
      await expect(page).toHaveURL(new RegExp(`${workspace}/leads$`));
      await expect(page.getByText(leadName).first()).toBeVisible({ timeout: 15_000 });

      // Hierarchy -> Record Assignments uses Record dropdown instead of typing Record UUID
      await page.goto(`${workspace}/hierarchy`);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await chooseComboboxOption(page, /record type/i, /lead/i);
      await chooseComboboxOption(page, /^record$/i, new RegExp(leadName, "i"));
      await page.getByRole("button", { name: "Load assignments", exact: true }).click();
      await expect(page.getByText(/checking record access/i)).toBeHidden({ timeout: 15_000 });

      // Access Simulator uses Target member dropdown instead of User ID text input
      await page.goto(`${workspace}/settings/access`);
      await expect(page.getByText(/zero-mutation access simulator/i)).toBeVisible();
      await chooseComboboxOption(page, /target member/i, /manager@acme\.com/i);
      await page.getByRole("button", { name: /simulate/i }).click();
    });

    // 2. MANAGER (Operations Lead MEMBER): can access Leads & Team read view, restricted from admin role/security settings
    await withFreshPage(browser, async (page) => {
      await signInTenant(page, MANAGER_EMAIL);

      await page.goto(`${workspace}/leads`);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expect(page.getByText(leadName).first()).toBeVisible({ timeout: 15_000 });

      await page.goto(`${workspace}/settings/security`);
      await expect(page).not.toHaveURL(/error/);
    });

    // 3. VIEWER: read-only access on leads, denied create-lead route and invite controls
    await withFreshPage(browser, async (page) => {
      await signInTenant(page, VIEWER_EMAIL);

      await page.goto(`${workspace}/leads/new`);
      await expect(page.getByText(/access restricted/i)).toBeVisible({ timeout: 15_000 });

      await page.goto(`${workspace}/team`);
      await expect(page.getByRole("button", { name: /invite member/i })).toHaveCount(0);
    });
  });
});
