import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type BrowserContext, type Page } from "@playwright/test";

import { ROUTES } from "../src/config/routes";
import { completeStaffMfa } from "./helpers/staff-mfa";

const slug = process.env.FOUNDATION_OWNER_SLUG ?? "acme-realty";
const workspace = ROUTES.tenant(slug);
const password = process.env.FOUNDATION_FIXTURE_PASSWORD ?? "Password@123456";
const viewports = { desktop: { width: 1440, height: 900 }, mobile: { width: 390, height: 844 } };
type State = Awaited<ReturnType<BrowserContext["storageState"]>>;

async function inspect(page: Page, name: string) {
  await page.waitForLoadState("networkidle");
  await expect(page).toHaveTitle(/\S+/);
  await expect(page.getByRole("heading").first()).toBeVisible();
  await page.evaluate(async () => {
    await document.fonts.ready;
  });
  await expect(page.locator('[data-slot="skeleton"]')).toHaveCount(0);
  const result = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  await test.info().attach(`${name}-axe`, {
    body: JSON.stringify(result.violations, null, 2),
    contentType: "application/json",
  });
  expect(
    result.violations.filter(
      (violation) => violation.impact === "critical" || violation.impact === "serious",
    ),
    "Critical or serious accessibility violations",
  ).toEqual([]);
  if (process.env.CI) {
    await test.info().attach(`${name}.png`, {
      body: await page.screenshot({
        fullPage: true,
        animations: "disabled",
        style: "nextjs-portal { visibility: hidden !important; }",
        mask: [page.locator("time")],
      }),
      contentType: "image/png",
    });
  } else {
    await expect(page).toHaveScreenshot(`${name}.png`, {
      fullPage: true,
      animations: "disabled",
      stylePath: resolve("e2e/screenshot.css"),
      mask: [page.locator("time")],
      maxDiffPixelRatio: 0.01,
    });
  }
}

for (const [viewportName, viewport] of Object.entries(viewports))
  for (const theme of ["light", "dark"] as const) {
    test.describe(`${viewportName} ${theme} public`, () => {
      test.use({ viewport, colorScheme: theme });
      test.beforeEach(async ({ page }) => {
        await page.addInitScript((mode) => {
          localStorage.setItem("theme", mode);
          localStorage.setItem("cookie_consent", "essential");
        }, theme);
      });
      for (const [name, path] of [
        ["marketing", ROUTES.MARKETING.HOME],
        ["login", ROUTES.AUTH.LOGIN],
        ["pricing", ROUTES.AUTH.PRICING],
      ] as const)
        test(name, async ({ page }) => {
          await page.goto(path);
          await inspect(page, `${viewportName}-${theme}-${name}`);
        });
    });
  }

test.describe("paired workspace and staff baselines", () => {
  let ownerState: State;
  let staffState: State;
  test.beforeAll(async ({ browser }) => {
    test.setTimeout(180000);
    const cache = resolve("test-results/redesign-auth");
    const ownerFile = resolve(cache, "owner.json");
    const staffFile = resolve(cache, "staff.json");
    if (existsSync(ownerFile) && existsSync(staffFile)) {
      ownerState = JSON.parse(readFileSync(ownerFile, "utf8")) as State;
      staffState = JSON.parse(readFileSync(staffFile, "utf8")) as State;
      return;
    }
    const owner = await browser.newContext();
    const page = await owner.newPage();
    await page.goto(workspace.LOGIN);
    await page
      .getByLabel(/^email/i)
      .first()
      .fill(process.env.FOUNDATION_OWNER_EMAIL ?? "owner@acme.com");
    await page.getByLabel(/^password/i).fill(password);
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`/w/${slug}/dashboard$`));
    ownerState = await owner.storageState();
    await owner.close();
    const staff = await browser.newContext();
    const operator = await staff.newPage();
    await operator.goto(ROUTES.PLATFORM.LOGIN);
    await operator
      .getByLabel(/^email/i)
      .fill(process.env.FOUNDATION_STAFF_EMAIL ?? "sid.superadmin@yopmail.com");
    await operator.getByLabel(/^password/i).fill(password);
    await operator
      .getByRole("button", { name: "Authenticate Platform Session", exact: true })
      .click();
    await expect
      .poll(
        async () =>
          new URL(operator.url()).pathname === ROUTES.PLATFORM.DASHBOARD ||
          (await operator.getByLabel("6-Digit Authenticator Code").isVisible()),
      )
      .toBe(true);
    if (await operator.getByLabel("6-Digit Authenticator Code").isVisible())
      await completeStaffMfa(operator);
    await expect(operator).toHaveURL(new RegExp(`${ROUTES.PLATFORM.DASHBOARD}$`));
    staffState = await staff.storageState();
    await staff.close();
    mkdirSync(cache, { recursive: true });
    writeFileSync(ownerFile, JSON.stringify(ownerState));
    writeFileSync(staffFile, JSON.stringify(staffState));
  });
  for (const [viewportName, viewport] of Object.entries(viewports))
    for (const theme of ["light", "dark"] as const)
      for (const surface of [
        "dashboard",
        "settings",
        "files",
        "audit",
        "platform-dashboard",
        "platform-inbox",
      ] as const)
        test(`${viewportName} ${theme} ${surface}`, async ({ browser }) => {
          const platform = surface.startsWith("platform-");
          const context = await browser.newContext({
            storageState: platform ? staffState : ownerState,
            viewport,
            colorScheme: theme,
          });
          try {
            await context.addInitScript((mode) => {
              localStorage.setItem("theme", mode);
              localStorage.setItem("cookie_consent", "essential");
            }, theme);
            const page = await context.newPage();
            const path =
              surface === "platform-dashboard"
                ? ROUTES.PLATFORM.DASHBOARD
                : surface === "platform-inbox"
                  ? ROUTES.PLATFORM.NOTIFICATIONS
                  : surface === "settings"
                    ? workspace.SETTINGS.BRANDING
                    : surface === "files"
                      ? workspace.FILES
                      : surface === "audit"
                        ? workspace.AUDIT_LOGS
                        : workspace.DASHBOARD;
            await page.goto(path);
            await expect(page).toHaveURL(new RegExp(path + "$"));
            await inspect(page, `${viewportName}-${theme}-${surface}`);
          } finally {
            await context.close();
          }
        });
});
