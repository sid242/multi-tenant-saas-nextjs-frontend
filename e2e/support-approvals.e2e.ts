import { expect, test } from "@playwright/test";

import { PLATFORM_ROUTES } from "../src/config/routes";
import { ACCESS_COOKIE } from "../src/lib/auth/constants";
import { completeStaffMfa } from "./helpers/staff-mfa";

test("write support access requires a separate workspace owner and browser socket credentials cannot call HTTP APIs", async ({
  page,
  browser,
}) => {
  test.skip(
    process.env.FOUNDATION_STAFF_SECURITY_FIXTURES !== "true",
    "Requires paired foundation security contracts",
  );
  const password = process.env.FOUNDATION_FIXTURE_PASSWORD ?? "Password@123456";
  await page.goto(PLATFORM_ROUTES.LOGIN);
  await page.getByLabel(/email/i).fill("sid.superadmin@yopmail.com");
  await page.getByLabel(/^password/i).fill(password);
  await page.getByRole("button", { name: "Authenticate Platform Session" }).click();
  await completeStaffMfa(page);
  await expect(page).toHaveURL(new RegExp(`${PLATFORM_ROUTES.DASHBOARD}$`));
  const response = await page.request.get("/api/proxy/platform/tenants?limit=100");
  const tenant = (await response.json()).data?.items?.find(
    (item: { slug?: string }) => item?.slug === "acme-realty",
  );
  expect(tenant?.id).toBeTruthy();
  const origin = new URL(page.url()).origin;
  const denied = await page.request.post(
    `/api/proxy/platform/tenants/${tenant.id}/support-sessions`,
    {
      headers: { origin },
      data: {
        scope: "FULL_ADMIN",
        reason: "Unauthorized write access fixture",
        durationMinutes: 30,
      },
    },
  );
  expect(denied.status()).toBe(403);
  const reason = `Owner consent browser verification ${Date.now()}`;
  await page.goto(PLATFORM_ROUTES.SUPPORT_SESSION_NEW);
  await page.getByRole("combobox", { name: "Workspace" }).click();
  await page.getByRole("option", { name: new RegExp(tenant.slug) }).click();
  const scope = page.getByRole("combobox", { name: "Access scope", exact: true });
  await scope.focus();
  await scope.press("End");
  await scope.press("Enter");
  await expect(scope).toContainText("Full support administration");
  await page.getByLabel("Approval authority for write access").click();
  await page.getByRole("option", { name: "A workspace owner", exact: true }).click();
  await expect(page.getByLabel("Approval authority for write access")).toContainText(
    "A workspace owner",
  );
  await page.getByLabel(/^Reason and ticket reference/).fill(reason);
  await page.getByRole("button", { name: "Request access", exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`${PLATFORM_ROUTES.SUPPORT_SESSIONS}$`));
  const operatorRequest = page.getByRole("article").filter({ hasText: reason });
  await expect(operatorRequest).toContainText("Awaiting approval");
  await expect(
    operatorRequest.getByRole("button", { name: "Approve access", exact: true }),
  ).toHaveCount(0);

  const ownerContext = await browser.newContext();
  try {
    const ownerPage = await ownerContext.newPage();
    await ownerPage.goto(`${origin}/w/acme-realty/login`);
    await ownerPage.getByLabel(/email/i).fill("owner@acme.com");
    await ownerPage.getByLabel(/^password/i).fill(password);
    await ownerPage.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect(ownerPage).toHaveURL(/\/w\/acme-realty\/dashboard$/);
    const socketResponse = await ownerPage.request.get(`${origin}/api/auth/socket-token`, {
      headers: { referer: ownerPage.url() },
    });
    expect(socketResponse.status()).toBe(200);
    const ticket = (await socketResponse.json()).token as string;
    const claims = JSON.parse(Buffer.from(ticket.split(".")[1] ?? "", "base64url").toString());
    expect(claims).toMatchObject({ typ: "SOCKET", aud: "socket", workspaceSlug: "acme-realty" });
    expect(ticket).not.toBe(
      (await ownerContext.cookies()).find(({ name }) => name === ACCESS_COOKIE)?.value,
    );
    const httpResponse = await ownerPage.request.get(
      `${process.env.API_URL ?? "http://127.0.0.1:3009/api/v1"}/users/me`,
      { headers: { authorization: `Bearer ${ticket}` } },
    );
    expect(httpResponse.status()).toBe(401);
    await ownerPage.goto(`${origin}/w/acme-realty/settings/security`);
    const consent = ownerPage.getByRole("article").filter({ hasText: reason });
    await consent
      .getByRole("checkbox", { name: "I approve this operator’s access for the stated purpose" })
      .check();
    await consent.getByRole("button", { name: "Approve access", exact: true }).click();
    await expect(consent).toContainText("Approved");
    await page.reload();
    await expect(operatorRequest).toContainText("Approved");
    await operatorRequest
      .getByRole("checkbox", { name: "I confirm these access boundaries" })
      .check();
    await operatorRequest.getByRole("button", { name: "Start approved session" }).click();
    await expect(page.getByRole("row").filter({ hasText: reason })).toBeVisible();
  } finally {
    await ownerContext.close();
  }
});
