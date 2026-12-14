import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { z } from "zod";

const ownerEmail = process.env.FOUNDATION_OWNER_EMAIL ?? "owner@acme.com";
const password = process.env.FOUNDATION_FIXTURE_PASSWORD ?? "Password@123456";
const ownerSlug = process.env.FOUNDATION_OWNER_SLUG ?? "acme-realty";
const workspace = `/w/${encodeURIComponent(ownerSlug)}`;

async function signInOwner(page: Page) {
  await page.goto(`${workspace}/login`);
  await page.getByLabel(/email/i).first().fill(ownerEmail);
  await page.getByLabel(/^password/i).fill(password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`${workspace}/dashboard$`));
}

test.beforeEach(async ({ request }) => {
  await expect.poll(async () => (await request.get("/api/ready")).status()).toBe(200);
});

test.describe("REM-04 workspace lifecycles", () => {
  test("owner can run access simulator without mutating role/policy state", async ({ page }) => {
    await signInOwner(page);
    const memberList = page.waitForResponse(
      (response) => /\/tenants\/[^/]+\/members(?:\?|$)/.test(response.url()) && response.ok(),
    );
    await page.goto(`${workspace}/settings/access`);
    const members = await memberList;
    const tenantId = new URL(members.url()).pathname.split("/").at(-2);
    const snapshot = async () =>
      Promise.all(
        [`/api/proxy/rbac/tenants/${tenantId}/roles`, "/api/proxy/policies"].map(async (path) => {
          const response = await page.request.get(path, { headers: { referer: page.url() } });
          expect(response.ok()).toBe(true);
          return z.object({ data: z.unknown() }).parse(await response.json()).data;
        }),
      );
    const before = await snapshot();
    await page.getByRole("combobox", { name: "Target member" }).click();
    await page.getByRole("option").filter({ hasText: ownerEmail }).click();
    const decision = page.waitForResponse(
      (response) =>
        response.request().method() === "POST" &&
        response.url().endsWith(`/tenants/${tenantId}/access/simulate`),
    );
    await page.getByRole("button", { name: "Simulate Access Rule" }).click();
    expect((await decision).status()).toBe(200);
    await expect(page.getByText("Why access was granted", { exact: true })).toBeVisible();
    expect(await snapshot()).toEqual(before);
  });

  test("owner can invite and revoke a member cleanly", async ({ page, baseURL }) => {
    await signInOwner(page);

    const headers = {
      referer: `${baseURL}${workspace}/settings/team`,
      origin: baseURL ?? "http://localhost:3001",
    };

    const members = page.waitForResponse(
      (response) => /\/tenants\/[^/]+\/members(?:\?|$)/.test(response.url()) && response.ok(),
    );
    await page.goto(`${workspace}/settings/access`);
    const tenantId = new URL((await members).url()).pathname.split("/").at(-2);
    const invitations = `/api/proxy/tenants/${tenantId}/invitations`;
    const inviteEmail = `rem04-invite-${randomUUID().slice(0, 8)}@example.test`;
    const inviteRes = await page.request.post(invitations, {
      headers,
      data: { email: inviteEmail, role: "Viewer" },
    });
    expect(inviteRes.status()).toBe(201);

    const parsed = z
      .object({ data: z.object({ invitation: z.object({ id: z.string().uuid() }) }) })
      .parse(await inviteRes.json());

    try {
      await page.goto(`${workspace}/settings/team`);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    } finally {
      const revokeRes = await page.request.delete(`${invitations}/${parsed.data.invitation.id}`, {
        headers,
      });
      expect(revokeRes.ok()).toBe(true);
    }
  });
});
