import { expect, test } from "@playwright/test";

import { ROUTES } from "../src/config/routes";
import { PLATFORM_ENROLLMENT_COOKIE, PLATFORM_STAFF_COOKIE } from "../src/lib/auth/constants";
import { generateFixtureTotp } from "./helpers/staff-mfa";

test("staff enrollment is isolated until MFA verification and logout revokes platform access", async ({
  page,
}) => {
  test.skip(
    process.env.FOUNDATION_STAFF_SECURITY_FIXTURES !== "true",
    "Requires the companion staff MFA fixture contract",
  );
  await page.goto(ROUTES.PLATFORM.LOGIN);
  await page.getByLabel(/email/i).fill("staff.support@yopmail.com");
  await page
    .getByLabel(/^password/i)
    .fill(process.env.FOUNDATION_FIXTURE_PASSWORD ?? "Password@123456");
  await page.getByRole("button", { name: "Authenticate Platform Session" }).click();
  await expect(page).toHaveURL(new RegExp(`${ROUTES.PLATFORM.ENROLL_TWO_FACTOR}$`));
  const cookies = await page.context().cookies();
  expect(cookies.some(({ name }) => name === PLATFORM_ENROLLMENT_COOKIE)).toBe(true);
  expect(cookies.some(({ name }) => name === PLATFORM_STAFF_COOKIE)).toBe(false);
  expect((await page.request.get("/api/proxy/platform/auth/me")).status()).toBe(401);
  await page.getByRole("button", { name: "Set up authenticator" }).click();
  await expect(page.getByRole("img", { name: "Authenticator setup QR code" })).toBeVisible();
  const secret = await page.locator("code").textContent();
  expect(secret).toBeTruthy();
  await page.getByLabel("Authenticator code").fill(generateFixtureTotp(secret ?? ""));
  await page.getByRole("button", { name: "Enable two-factor authentication" }).click();
  await expect(page.getByRole("status")).toContainText("Two-factor authentication enabled");
  const recoveryList = page.getByRole("list", { name: "Recovery codes" });
  await expect(recoveryList.getByRole("listitem")).toHaveCount(8);
  const recoveryCode = await recoveryList.getByRole("listitem").first().textContent();
  expect((await page.request.get("/api/proxy/platform/auth/me")).status()).toBe(401);
  await page.getByRole("link", { name: "Return to platform sign in" }).click();
  await page.getByLabel(/email/i).fill("staff.support@yopmail.com");
  await page
    .getByLabel(/^password/i)
    .fill(process.env.FOUNDATION_FIXTURE_PASSWORD ?? "Password@123456");
  await page.getByRole("button", { name: "Authenticate Platform Session" }).click();
  await page.getByRole("button", { name: "Lost device? Use emergency recovery code" }).click();
  await page.getByLabel("Emergency Recovery Code").fill(recoveryCode ?? "");
  await page.getByRole("button", { name: "Verify and Access Console" }).click();
  await expect(page).toHaveURL(new RegExp(`${ROUTES.PLATFORM.DASHBOARD}$`));
  expect((await page.request.get("/api/proxy/platform/auth/me")).status()).toBe(200);
  await page.getByRole("button", { name: "Sign Out", exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`${ROUTES.PLATFORM.LOGIN}$`));
  expect((await page.request.get("/api/proxy/platform/auth/me")).status()).toBe(401);
});

test("staff reset form clears the URL fragment and rejects invalid or reused recovery links", async ({
  page,
}) => {
  test.skip(
    process.env.FOUNDATION_STAFF_SECURITY_FIXTURES !== "true",
    "Requires the companion staff password recovery contract",
  );
  await page.goto(`${ROUTES.PLATFORM.RESET_PASSWORD}#token=${"a".repeat(64)}`);
  await expect(page.getByLabel("Reset token")).toHaveValue("a".repeat(64));
  expect(new URL(page.url()).hash).toBe("");
  await page.getByLabel(/^New password/).fill("FixtureNew@123456");
  await page.getByLabel("Confirm password").fill("Mismatch@123456");
  await page.getByRole("button", { name: "Update password" }).click();
  await expect(page.getByText("Passwords must match")).toBeVisible();
  await page.getByLabel("Confirm password").fill("FixtureNew@123456");
  const response = page.waitForResponse((item) =>
    item.url().endsWith("/api/platform/auth/password-reset/complete"),
  );
  await page.getByRole("button", { name: "Update password" }).click();
  expect((await response).status()).toBe(400);
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "invalid, expired or already used",
  );
});
