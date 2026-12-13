import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { z } from "zod";

test("task notification links open the selected task, survive reload, and preserve filters on close", async ({
  page,
  baseURL,
}) => {
  const workspace = `/w/${process.env.FOUNDATION_OWNER_SLUG ?? "acme-realty"}`;
  await page.goto(`${workspace}/login`);
  await page
    .getByLabel(/email/i)
    .first()
    .fill(process.env.FOUNDATION_OWNER_EMAIL ?? "owner@acme.com");
  await page
    .getByLabel(/^password/i)
    .fill(process.env.FOUNDATION_FIXTURE_PASSWORD ?? "Password@123456");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`${workspace}/dashboard$`));

  const headers = {
    referer: `${baseURL}${workspace}/tasks`,
    origin: baseURL ?? "http://localhost:3001",
  };
  const title = `Notification task ${randomUUID()}`;
  const created = await page.request.post("/api/proxy/tasks", {
    headers,
    data: { title, isAllDay: true },
  });
  expect(created.status()).toBe(201);
  const { data: task } = z
    .object({ data: z.object({ id: z.string().uuid() }) })
    .parse(await created.json());

  try {
    // The task is TODO and therefore absent from this filtered list. Direct-ID access still loads it.
    await page.goto(`${workspace}/tasks?status=COMPLETED&taskId=${task.id}`);
    await expect(
      page.getByRole("dialog").getByRole("heading", { name: title, exact: true }),
    ).toBeVisible();
    await page.reload();
    await expect(
      page.getByRole("dialog").getByRole("heading", { name: title, exact: true }),
    ).toBeVisible();
    await page.getByRole("dialog").getByRole("button", { name: "Close", exact: true }).click();
    await expect(page).toHaveURL(
      (url) => !url.searchParams.has("taskId") && url.searchParams.get("status") === "COMPLETED",
    );
    await expect(page.getByRole("dialog")).toHaveCount(0);
  } finally {
    expect((await page.request.delete(`/api/proxy/tasks/${task.id}`, { headers })).ok()).toBe(true);
  }
});
