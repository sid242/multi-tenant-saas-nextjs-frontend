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
  test("owner can run access simulator without mutating role/policy state", async ({
    page,
    baseURL,
  }) => {
    await signInOwner(page);

    const headers = {
      referer: `${baseURL}${workspace}/settings/access-simulator`,
      origin: baseURL ?? "http://localhost:3001",
    };

    const rolesBefore = await page.request.get("/api/proxy/access/roles");
    expect(rolesBefore.ok()).toBe(true);
    const beforeBody = await rolesBefore.text();

    await page.goto(`${workspace}/settings/access-simulator`);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

    const simRes = await page.request.post("/api/proxy/access/simulator/evaluate", {
      headers,
      data: {
        resource: "tasks",
        action: "read",
      },
    });
    expect([200, 400, 422]).toContain(simRes.status());

    const rolesAfter = await page.request.get("/api/proxy/access/roles");
    expect(await rolesAfter.text()).toBe(beforeBody);
  });

  test("owner can invite and revoke a member cleanly", async ({ page, baseURL }) => {
    await signInOwner(page);

    const headers = {
      referer: `${baseURL}${workspace}/settings/team`,
      origin: baseURL ?? "http://localhost:3001",
    };

    const inviteEmail = `rem04-invite-${randomUUID().slice(0, 8)}@example.test`;
    const inviteRes = await page.request.post("/api/proxy/invitations", {
      headers,
      data: { email: inviteEmail, roleCode: "VIEWER" },
    });
    expect(inviteRes.status()).toBe(201);

    const parsed = z
      .object({ data: z.object({ id: z.string().uuid() }) })
      .parse(await inviteRes.json());

    try {
      await page.goto(`${workspace}/settings/team`);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    } finally {
      const revokeRes = await page.request.delete(`/api/proxy/invitations/${parsed.data.id}`, {
        headers,
      });
      expect(revokeRes.ok()).toBe(true);
    }
  });
});
