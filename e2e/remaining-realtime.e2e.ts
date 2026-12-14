import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { z } from "zod";

const ownerEmail = process.env.FOUNDATION_OWNER_EMAIL ?? "owner@acme.com";
const memberEmail = process.env.FOUNDATION_MEMBER_EMAIL ?? "manager@acme.com";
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

      const origin = new URL(ownerPage.url()).origin;
      const headers = { origin, referer: ownerPage.url() };
      const contacts = await ownerPage.request.get("/api/proxy/chat/contacts", {
        params: { q: memberEmail },
        headers,
      });
      expect(contacts.ok()).toBe(true);
      const { data } = z
        .object({ data: z.array(z.object({ id: z.uuid(), email: z.string() })) })
        .parse(await contacts.json());
      const target = data.find((contact) => contact.email === memberEmail);
      if (!target) throw new Error("Seeded member is missing from chat contacts");
      const direct = await ownerPage.request.post("/api/proxy/chat/channels/direct", {
        headers,
        data: { targetActorId: target.id },
      });
      expect(direct.ok()).toBe(true);
      const channel = z.object({ data: z.object({ id: z.uuid() }) }).parse(await direct.json());
      const path = `${workspace}/chat?channel=${channel.data.id}`;
      await Promise.all([ownerPage.goto(path), memberPage.goto(path)]);
      const composer = ownerPage.getByPlaceholder(/^Message .*Enter to send/);
      await expect(composer).toBeVisible();
      await expect(memberPage.getByText("Live", { exact: true }).last()).toBeVisible();
      const msgText = `REM-04 realtime ping ${randomUUID()}`;
      await composer.fill(msgText);
      await composer.press("Enter");
      await expect(memberPage.getByText(msgText, { exact: true }).first()).toBeVisible({
        timeout: 10_000,
      });
    } finally {
      await ownerContext.close();
      await memberContext.close();
    }
  });
});
