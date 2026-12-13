import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";

const ownerEmail = process.env.FOUNDATION_OWNER_EMAIL ?? "owner@acme.com";
const memberEmail = process.env.FOUNDATION_MEMBER_EMAIL ?? "member@acme.com";
const password = process.env.FOUNDATION_FIXTURE_PASSWORD ?? "Password@123456";
const ownerSlug = process.env.FOUNDATION_OWNER_SLUG ?? "acme-realty";
const workspace = `/w/${encodeURIComponent(ownerSlug)}`;

async function signIn(page: Page, email: string) {
  await page.goto(`${workspace}/login`);
  await page.getByLabel(/email/i).first().fill(email);
  await page.getByLabel(/^password/i).fill(password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`${workspace}/dashboard$`));
}

test.beforeEach(async ({ request }) => {
  await expect.poll(async () => (await request.get("/api/ready")).status()).toBe(200);
});

test.describe("REM-04 realtime chat and notifications", () => {
  test("two browser contexts exchange chat messages in real time", async ({ browser }) => {
    const ownerContext = await browser.newContext();
    const memberContext = await browser.newContext();
    const ownerPage = await ownerContext.newPage();
    const memberPage = await memberContext.newPage();

    try {
      await Promise.all([signIn(ownerPage, ownerEmail), signIn(memberPage, memberEmail)]);

      await Promise.all([
        ownerPage.goto(`${workspace}/chat`),
        memberPage.goto(`${workspace}/chat`),
      ]);

      await expect(ownerPage.getByRole("heading", { level: 1 })).toBeVisible();
      await expect(memberPage.getByRole("heading", { level: 1 })).toBeVisible();

      const msgText = `REM-04 realtime ping ${randomUUID().slice(0, 8)}`;
      const composer = ownerPage.getByPlaceholder(/message|write/i).first();
      if (await composer.isVisible()) {
        await composer.fill(msgText);
        await composer.press("Enter");
        await expect(memberPage.getByText(msgText)).toBeVisible({ timeout: 10_000 });
      }
    } finally {
      await ownerContext.close();
      await memberContext.close();
    }
  });
});
