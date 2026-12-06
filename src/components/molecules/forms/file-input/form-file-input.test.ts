import { describe, expect, it } from "vitest";

import { isSupportedBlogImage } from "./file-input.utils";

describe("blog image input", () => {
  it("rejects spoofable SVG and oversized files before upload", () => {
    expect(isSupportedBlogImage(new File(["<svg/>"], "x.svg", { type: "image/svg+xml" }))).toBe(
      false,
    );
    expect(
      isSupportedBlogImage(
        new File([new Uint8Array(6 * 1024 * 1024)], "x.png", { type: "image/png" }),
      ),
    ).toBe(false);
    expect(isSupportedBlogImage(new File(["png"], "x.png", { type: "image/png" }))).toBe(true);
  });
});
