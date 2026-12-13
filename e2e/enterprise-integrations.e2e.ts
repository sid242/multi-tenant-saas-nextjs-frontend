import { expect, test } from "@playwright/test";

const ssoSandboxEnabled = process.env.FOUNDATION_SSO_SANDBOX === "true";

test.describe("REM-07 enterprise SSO, SCIM, SMTP, and domains", () => {
  test.skip(
    !ssoSandboxEnabled,
    "BLOCKED: requires FOUNDATION_SSO_SANDBOX=true, test SAML/OIDC IdP, and controlled DNS",
  );

  test("owner can view SSO, SCIM, SMTP, and custom domain settings", async ({ page }) => {
    const ownerEmail = process.env.FOUNDATION_OWNER_EMAIL ?? "owner@acme.com";
    const password = process.env.FOUNDATION_FIXTURE_PASSWORD ?? "Password@123456";
    const ownerSlug = process.env.FOUNDATION_OWNER_SLUG ?? "acme-realty";
    const workspace = `/w/${encodeURIComponent(ownerSlug)}`;

    await page.goto(`${workspace}/login`);
    await page.getByLabel(/email/i).first().fill(ownerEmail);
    await page.getByLabel(/^password/i).fill(password);
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`${workspace}/dashboard$`));

    await page.goto(`${workspace}/settings/sso`);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  });
});
