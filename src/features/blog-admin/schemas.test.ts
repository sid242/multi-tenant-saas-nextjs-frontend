import { describe, expect, it } from "vitest";

import { editorSchema } from "./schemas";
import { suggestPostSlug } from "./slug.utils";

it("suggests canonical bounded slugs from titles", () => {
  expect(suggestPostSlug("  Café / Product — updates! ")).toBe("cafe-product-updates");
  expect(suggestPostSlug("x".repeat(159) + " -- tail")).toBe("x".repeat(159));
  expect(suggestPostSlug("你好")).toBe("");
});
describe("blog editor selections", () => {
  it("allows an unselected registered taxonomy checkbox", () => {
    const result = editorSchema.safeParse({
      title: "Title",
      slug: "title",
      excerpt: "",
      content: "<p>Content</p>",
      authorId: "none",
      coverUrl: "none",
      coverAlt: "",
      featured: false,
      robotsIndex: true,
      robotsFollow: true,
      ogTitle: "",
      ogDescription: "",
      categorySelection: { one: true },
      tagSelection: { two: undefined },
      seoTitle: "",
      metaDescription: "",
    });
    expect(result.success).toBe(true);
  });
});
