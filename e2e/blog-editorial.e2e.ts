import { execFileSync } from "node:child_process";
import { existsSync, writeFileSync } from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";
import { z } from "zod";

import { ROUTES } from "../src/config/routes";
import { PLATFORM_STAFF_COOKIE } from "../src/lib/auth/constants";

declare global {
  interface Window {
    __blogMetrics?: { cls: number; lcp: number };
  }
}
const backend = path.resolve(
  process.cwd(),
  process.env.FOUNDATION_BACKEND_DIR ?? "../multi-tenant-saas-nodejs-backend",
);
function fixture(...args: string[]) {
  if (!existsSync(path.join(backend, "src/scripts/blog-browser-fixture.ts"))) {
    throw new Error(
      "Set FOUNDATION_BACKEND_DIR to the backend checkout containing the blog fixture.",
    );
  }
  return execFileSync(
    process.execPath,
    ["--import", "tsx", "--env-file=.env", "src/scripts/blog-browser-fixture.ts", ...args],
    { cwd: backend, encoding: "utf8" },
  );
}
test("staff session can create, preview, publish, rename and delete an article", async ({
  page,
  context,
  browser,
  baseURL,
}) => {
  test.skip(process.env.RUN_BLOG_BROWSER_TESTS !== "1", "Requires local backend fixture database");
  const site = baseURL ?? "http://localhost:3001";
  const account = z
    .object({ id: z.string(), roleId: z.string(), token: z.string() })
    .parse(JSON.parse(fixture("create")));
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const slug = `browser-article-${account.id}`;
  test.setTimeout(180000);
  try {
    await context.addCookies([
      {
        name: PLATFORM_STAFF_COOKIE,
        value: account.token,
        url: site,
        httpOnly: true,
        sameSite: "Lax",
      },
    ]);
    await page.goto(ROUTES.PLATFORM.BLOG_TAXONOMY);
    // Empty fixtures also render an equivalent creation action in the empty state.
    await page.getByRole("button", { name: "Create category", exact: true }).first().click();
    await page.getByLabel("Name", { exact: true }).fill("Browser category");
    await page.getByLabel("URL slug", { exact: true }).fill(`category-${account.id}`);
    await page.getByLabel("SEO title", { exact: true }).fill("Browser category SEO");
    await page.getByLabel("Meta description", { exact: true }).fill("A verified category archive.");
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await expect(page.getByText("Browser category · Active", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Tags", exact: true }).click();
    await page.getByRole("button", { name: "Create tag", exact: true }).first().click();
    await page.getByLabel("Name", { exact: true }).fill("Browser tag");
    await page.getByLabel("URL slug", { exact: true }).fill(`tag-${account.id}`);
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await expect(page.getByText("Browser tag · Active", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Authors", exact: true }).click();
    await page.getByRole("button", { name: "Create author", exact: true }).first().click();
    await page.getByLabel("Name", { exact: true }).fill("Browser author");
    await page.getByLabel("URL slug", { exact: true }).fill(`author-${account.id}`);
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await expect(page.getByText("Browser author · Active", { exact: true })).toBeVisible();
    await page.goto(ROUTES.PLATFORM.BLOG_MEDIA);
    await page.getByRole("button", { name: "Upload image", exact: true }).click();
    const mediaDrawer = page.getByRole("dialog");
    await mediaDrawer.getByLabel("Image file", { exact: true }).setInputFiles({
      name: "fixture.png",
      mimeType: "image/png",
      buffer: Buffer.from(
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aTp0AAAAASUVORK5CYII=",
        "base64",
      ),
    });
    await mediaDrawer
      .getByLabel("Image description (alt text)", { exact: true })
      .fill("Verified test image");
    const confirmation = page.waitForResponse(
      (r) => r.url().includes("/platform/blog/media/") && r.url().endsWith("/confirm"),
    );
    await mediaDrawer.getByRole("button", { name: "Upload image", exact: true }).click();
    const confirmed = await confirmation;
    expect(confirmed.status()).toBe(200);
    const imageId = z.object({ data: z.object({ id: z.string() }) }).parse(await confirmed.json())
      .data.id;
    expect((await page.request.get(`/api/blog/media/${imageId}`)).status()).toBe(404);
    await expect(page.getByText("fixture.png", { exact: true })).toBeVisible();
    await page.goto(ROUTES.PLATFORM.BLOG_NEW);
    await page.getByRole("textbox", { name: /^Title/ }).fill("Related browser article");
    await page.getByRole("textbox", { name: /^URL slug/ }).fill(`related-${account.id}`);
    await page.locator('[contenteditable="true"]').fill("A related published article.");
    await page.getByRole("checkbox", { name: "Browser category", exact: true }).check();
    await page.screenshot({ path: "test-results/blog-admin-editor.png", fullPage: true });
    await page.getByRole("button", { name: "Save draft", exact: true }).click();
    await expect(page).toHaveURL(/\/platform\/blog$/);
    const relatedRow = page.locator("article").filter({ hasText: `related-${account.id}` });
    await relatedRow.getByRole("button", { name: "Publish", exact: true }).click();
    await expect(relatedRow.getByText(/published/)).toBeVisible();
    await page.goto(ROUTES.PLATFORM.BLOG);
    await expect(page.getByRole("heading", { name: "Blog management" })).toBeVisible();
    await page.getByRole("link", { name: "Create draft", exact: true }).click();
    await page.getByRole("textbox", { name: /^Title/ }).fill("Browser verified article");
    await expect(page.getByRole("textbox", { name: /^URL slug/ })).toHaveValue(
      "browser-verified-article",
    );
    await page.getByRole("textbox", { name: /^URL slug/ }).fill(slug);
    await page.getByLabel("Excerpt", { exact: true }).fill("A disposable verification article.");
    await page.locator('[contenteditable="true"]').fill("Verified rich article content.");
    await page.getByRole("combobox", { name: "Author", exact: true }).click();
    await page.getByRole("option", { name: "Browser author", exact: true }).click();
    await page.getByRole("combobox", { name: "Cover image", exact: true }).click();
    await page.getByRole("option", { name: "fixture.png", exact: true }).click();
    await page.getByRole("checkbox", { name: "Browser category", exact: true }).check();
    await page.getByRole("checkbox", { name: "Browser tag", exact: true }).check();
    await page.getByRole("button", { name: "Save draft", exact: true }).click();
    await expect(page).toHaveURL(/\/platform\/blog$/);
    let row = page.locator("article").filter({ hasText: slug });
    await expect(row).toBeVisible();
    await page.screenshot({ path: "test-results/blog-admin-list.png", fullPage: true });
    await row.getByRole("link", { name: "Preview", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Browser verified article" })).toBeVisible();
    await expect(page.getByText("Verified rich article content.", { exact: true })).toBeVisible();
    await page.goto(ROUTES.PLATFORM.BLOG);
    row = page.locator("article").filter({ hasText: slug });
    await row.getByRole("button", { name: "Publish", exact: true }).click();
    await expect(row.getByText(/published/)).toBeVisible();
    await page.getByLabel("Search title, slug or author", { exact: true }).fill("Browser author");
    await page.getByRole("button", { name: "More filters", exact: true }).click();
    await page.getByLabel("Published from", { exact: true }).fill("2000-01-01");
    await page.getByLabel("Published through", { exact: true }).fill("2000-01-01");
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: "Apply", exact: true }).click();
    await expect(page.locator("article")).toHaveCount(0);
    await page.getByRole("button", { name: "More filters", exact: true }).click();
    await page.getByLabel("Published from", { exact: true }).fill("");
    await page.getByLabel("Published through", { exact: true }).fill("");
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: "Apply", exact: true }).click();
    await expect(page.locator("article")).toHaveCount(1);

    const reader = await browser.newContext();
    const publicPage = await reader.newPage();
    publicPage.on("pageerror", (error) => errors.push(error.message));
    await publicPage.addInitScript(() => {
      window.__blogMetrics = { cls: 0, lcp: 0 };
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          if (window.__blogMetrics) window.__blogMetrics.lcp = entry.startTime;
        }
      }).observe({ type: "largest-contentful-paint", buffered: true });
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          if (
            window.__blogMetrics &&
            "value" in entry &&
            typeof entry.value === "number" &&
            (!("hadRecentInput" in entry) || !entry.hadRecentInput)
          )
            window.__blogMetrics.cls += entry.value;
        }
      }).observe({ type: "layout-shift", buffered: true });
    });
    await publicPage.goto(`${site}${ROUTES.MARKETING.BLOG_POST(slug)}`);
    await expect(
      publicPage.getByRole("heading", { name: "Browser verified article" }),
    ).toBeVisible();
    await expect(publicPage.getByText(/^Browser author ·/)).toBeVisible();
    await expect
      .poll(() =>
        publicPage
          .getByRole("img", { name: "Verified test image", exact: true })
          .evaluate((image: HTMLImageElement) => image.naturalWidth),
      )
      .toBeGreaterThan(0);
    await expect(
      publicPage.getByRole("link", { name: "Related browser article", exact: true }),
    ).toBeVisible();
    const metrics = await publicPage.evaluate(() => ({
      ...window.__blogMetrics,
      fcp: performance.getEntriesByName("first-contentful-paint")[0]?.startTime,
      navigation: performance.getEntriesByType("navigation")[0]?.duration,
    }));
    writeFileSync(
      "test-results/blog-performance.json",
      JSON.stringify({ environment: site, ...metrics }, null, 2),
    );
    await publicPage.screenshot({ path: "test-results/blog-public-article.png", fullPage: true });
    await publicPage.goto(`${site}${ROUTES.MARKETING.BLOG}`);
    await publicPage.getByLabel("Search articles", { exact: true }).fill(slug);
    await publicPage.getByRole("button", { name: "Search", exact: true }).click();
    await expect(
      publicPage.getByRole("link", { name: "Browser verified article", exact: true }),
    ).toBeVisible();
    await publicPage.screenshot({ path: "test-results/blog-public-list.png", fullPage: true });
    await publicPage.goto(`${site}${ROUTES.MARKETING.BLOG_CATEGORY(`category-${account.id}`)}`);
    await expect(
      publicPage.getByRole("heading", { name: "Browser category", exact: true }),
    ).toBeVisible();
    await expect(publicPage).toHaveTitle(/Browser category SEO/);
    await expect(
      publicPage.getByRole("link", { name: "Browser verified article", exact: true }),
    ).toBeVisible();
    await publicPage.screenshot({ path: "test-results/blog-public-category.png", fullPage: true });
    await publicPage.goto(`${site}${ROUTES.MARKETING.BLOG_TAG(`tag-${account.id}`)}`);
    await expect(
      publicPage.getByRole("heading", { name: "Browser tag", exact: true }),
    ).toBeVisible();
    await publicPage.setViewportSize({ width: 390, height: 844 });
    await publicPage.screenshot({ path: "test-results/blog-mobile.png", fullPage: true });
    await publicPage.goto(`${site}${ROUTES.MARKETING.HOME}`);
    await publicPage.setViewportSize({ width: 1440, height: 1000 });
    await publicPage.screenshot({ path: "test-results/homepage-desktop.png" });
    await publicPage.setViewportSize({ width: 390, height: 844 });
    await expect
      .poll(() =>
        publicPage.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
      )
      .toBe(true);
    await publicPage.getByRole("button", { name: "Open navigation", exact: true }).click();
    await expect(publicPage.getByRole("dialog")).toBeVisible();
    await publicPage.keyboard.press("Escape");
    await expect(publicPage.getByRole("dialog")).toBeHidden();
    await publicPage.screenshot({ path: "test-results/homepage-mobile.png" });
    await reader.close();
    await page.goto(ROUTES.PLATFORM.BLOG_TAXONOMY);
    const categoryRow = page
      .locator("div.rounded-xl")
      .filter({ hasText: "Browser category · Active" });
    await categoryRow.getByRole("button", { name: "Edit", exact: true }).click();
    await page.getByLabel("URL slug", { exact: true }).fill(`category-${account.id}-new`);
    const categorySaved = page.waitForResponse(
      (r) => r.request().method() === "PATCH" && r.url().includes("/platform/blog/categories/"),
    );
    await page.getByRole("button", { name: "Save", exact: true }).click();
    expect((await categorySaved).status()).toBe(200);
    await expect(page.getByRole("dialog")).toBeHidden();
    const categoryRedirect = await page.request.get(
      ROUTES.MARKETING.BLOG_CATEGORY(`category-${account.id}`),
      { maxRedirects: 0 },
    );
    expect(categoryRedirect.status()).toBe(308);
    expect(categoryRedirect.headers().location).toBe(
      ROUTES.MARKETING.BLOG_CATEGORY(`category-${account.id}-new`),
    );
    await page.screenshot({ path: "test-results/blog-admin-taxonomy.png", fullPage: true });
    await page.getByRole("button", { name: "Tags", exact: true }).click();
    const tagRow = page.locator("div.rounded-xl").filter({ hasText: "Browser tag · Active" });
    await tagRow.getByRole("button", { name: "Edit", exact: true }).click();
    await page.getByLabel("URL slug", { exact: true }).fill(`tag-${account.id}-new`);
    const tagSaved = page.waitForResponse(
      (r) => r.request().method() === "PATCH" && r.url().includes("/platform/blog/tags/"),
    );
    await page.getByRole("button", { name: "Save", exact: true }).click();
    expect((await tagSaved).status()).toBe(200);
    expect(
      (
        await page.request.get(ROUTES.MARKETING.BLOG_TAG(`tag-${account.id}`), { maxRedirects: 0 })
      ).status(),
    ).toBe(308);
    await page.goto(ROUTES.PLATFORM.BLOG);
    row = page.locator("article").filter({ hasText: slug });
    await row.getByRole("button", { name: "Unpublish", exact: true }).click();
    await row.getByRole("link", { name: "Edit", exact: true }).click();
    await page.getByRole("textbox", { name: /^URL slug/ }).fill(`${slug}-new`);
    await page.getByRole("button", { name: "Save draft", exact: true }).click();
    await expect(page).toHaveURL(/\/platform\/blog$/);
    row = page.locator("article").filter({ hasText: `${slug}-new` });
    await row.getByRole("button", { name: "Publish", exact: true }).click();
    await expect(row.getByText(/published/)).toBeVisible();
    await row.getByRole("button", { name: "URL history", exact: true }).click();
    await expect(row.getByText(`${slug} (historical)`, { exact: true })).toBeVisible();
    await page.screenshot({ path: "test-results/blog-slug-history.png", fullPage: true });
    const old = await page.request.get(ROUTES.MARKETING.BLOG_POST(slug), { maxRedirects: 0 });
    expect(old.status()).toBe(308);
    expect(old.headers().location).toBe(ROUTES.MARKETING.BLOG_POST(`${slug}-new`));
    await row.getByRole("button", { name: "Delete", exact: true }).click();
    await row.getByRole("button", { name: "Confirm deletion", exact: true }).click();
    await expect(row).toHaveCount(0);
    expect((await page.request.get(ROUTES.MARKETING.BLOG_POST(`${slug}-new`))).status()).toBe(404);
    expect((await page.request.get(`/api/blog/media/${imageId}`)).status()).toBe(404);
    expect(errors).toEqual([]);
  } finally {
    try {
      await context.clearCookies();
    } finally {
      fixture("cleanup", account.id, account.roleId);
    }
  }
});

test("read-only staff cannot see or invoke editorial mutations", async ({
  page,
  context,
  baseURL,
}) => {
  test.skip(process.env.RUN_BLOG_BROWSER_TESTS !== "1", "Requires local backend fixture database");
  const site = baseURL ?? "http://localhost:3001";
  const account = z
    .object({ id: z.string(), roleId: z.string(), token: z.string() })
    .parse(JSON.parse(fixture("create", "readonly")));
  try {
    await context.addCookies([
      {
        name: PLATFORM_STAFF_COOKIE,
        value: account.token,
        url: site,
        httpOnly: true,
        sameSite: "Lax",
      },
    ]);
    await page.goto(ROUTES.PLATFORM.BLOG);
    await expect(page.getByRole("heading", { name: "Blog management" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Create draft", exact: true })).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Media", exact: true })).toHaveCount(0);
    await page.goto(ROUTES.PLATFORM.BLOG_NEW);
    await expect(page.getByRole("heading", { name: "Access Restricted" })).toBeVisible();
    expect((await page.request.post("/api/proxy/platform/blog/posts", { data: {} })).status()).toBe(
      403,
    );
    expect(
      (await page.request.post("/api/proxy/platform/blog/media/upload", { data: {} })).status(),
    ).toBe(403);
    await context.clearCookies();
    await page.goto(ROUTES.PLATFORM.BLOG);
    await expect(page).toHaveURL(/platform\/login/);
  } finally {
    fixture("cleanup", account.id, account.roleId);
  }
});
