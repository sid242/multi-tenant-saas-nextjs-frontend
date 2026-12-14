import { expect, test, type Page } from "@playwright/test";
import { z } from "zod";

const ownerEmail = process.env.FOUNDATION_OWNER_EMAIL ?? "owner@acme.com";
const viewerEmail = process.env.FOUNDATION_VIEWER_EMAIL ?? "viewer@acme.com";
const memberEmail = process.env.FOUNDATION_MEMBER_EMAIL ?? "manager@acme.com";
const password = process.env.FOUNDATION_FIXTURE_PASSWORD ?? "Password@123456";
const ownerSlug = process.env.FOUNDATION_OWNER_SLUG ?? "acme-realty";
const foreignSlug = process.env.FOUNDATION_FOREIGN_SLUG ?? "nexus-global";
const workspace = `/w/${encodeURIComponent(ownerSlug)}`;

async function signInTenant(page: Page, email: string, slug = ownerSlug) {
  const ws = `/w/${encodeURIComponent(slug)}`;
  await page.goto(`${ws}/login`);
  await page.getByLabel(/email/i).first().fill(email);
  await page.getByLabel(/^password/i).fill(password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`${ws}/dashboard$`));
}

async function workspaceId(page: Page) {
  const api = process.env.API_URL ?? "http://127.0.0.1:3009/api/v1";
  const response = await page.request.get(`${api}/tenants/public/resolve`, {
    params: { slug: ownerSlug },
  });
  expect(response.ok()).toBe(true);
  return z.object({ data: z.object({ tenantId: z.string().uuid() }) }).parse(await response.json())
    .data.tenantId;
}

test.beforeEach(async ({ request }) => {
  await expect.poll(async () => (await request.get("/api/ready")).status()).toBe(200);
});

test.describe("REM-03 role, scope, and cross-surface boundaries", () => {
  test("viewer is denied closure/admin UI and mutating APIs", async ({ page, baseURL }) => {
    await signInTenant(page, viewerEmail);

    await page.goto(`${workspace}/settings/general`);
    await expect(page.getByRole("button", { name: /close workspace/i })).toHaveCount(0);

    const headers = {
      referer: `${baseURL}${workspace}/tasks`,
      origin: baseURL ?? "http://localhost:3001",
    };

    const createTask = await page.request.post("/api/proxy/tasks", {
      headers,
      data: { title: "Viewer forbidden task", isAllDay: true },
    });
    expect(createTask.status()).toBe(403);

    const closeRes = await page.request.post(
      `/api/proxy/tenants/${await workspaceId(page)}/close`,
      {
        headers,
        data: { slugConfirmation: ownerSlug },
      },
    );
    expect(closeRes.status()).toBe(403);
  });

  test("customer session cannot access platform feature-flags or platform routes", async ({
    page,
    baseURL,
  }) => {
    await signInTenant(page, ownerEmail);

    await page.goto("/platform/tenants");
    await expect(page).toHaveURL(/\/platform\/login/);

    const platformFlags = await page.request.get("/api/proxy/feature-flags/platform");
    expect(platformFlags.status()).toBe(401);

    const platformTenants = await page.request.get("/api/proxy/platform/tenants", {
      headers: { origin: baseURL ?? "http://localhost:3001" },
    });
    expect(platformTenants.status()).toBe(401);
  });

  test("member cannot access admin role/policy mutations or foreign workspace", async ({
    page,
    baseURL,
  }) => {
    await signInTenant(page, memberEmail);

    const headers = {
      referer: `${baseURL}${workspace}/settings/general`,
      origin: baseURL ?? "http://localhost:3001",
    };

    const roleCreate = await page.request.post(
      `/api/proxy/rbac/tenants/${await workspaceId(page)}/roles`,
      {
        headers,
        data: { name: "Unauthorized Role", code: "UNAUTH_ROLE" },
      },
    );
    expect(roleCreate.status()).toBe(403);

    await page.goto(`/w/${encodeURIComponent(foreignSlug)}/dashboard`);
    await expect(page).not.toHaveURL(
      new RegExp(`/w/${encodeURIComponent(foreignSlug)}/dashboard$`),
    );
  });
});
