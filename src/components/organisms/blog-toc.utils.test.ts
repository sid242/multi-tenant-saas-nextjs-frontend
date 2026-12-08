import { describe, expect, it } from "vitest";

import { extractBlogToc } from "./blog-toc.utils";

describe("extractBlogToc", () => {
  it("extracts h2-h4 headings, strips inline markup, and deduplicates IDs", () => {
    const input =
      '<h2 style="text-align:left"><strong>Getting Started</strong></h2>' +
      "<p>Intro</p>" +
      "<h3>Step One</h3>" +
      "<h2>Getting Started</h2>" +
      "<h4>Deep Dive</h4>";

    const { html, items } = extractBlogToc(input);
    expect(items).toEqual([
      { id: "getting-started", text: "Getting Started", level: 2 },
      { id: "step-one", text: "Step One", level: 3 },
      { id: "getting-started-2", text: "Getting Started", level: 2 },
      { id: "deep-dive", text: "Deep Dive", level: 4 },
    ]);
    expect(html).toContain('<h2 style="text-align:left" id="getting-started">');
    expect(html).toContain('<h2 id="getting-started-2">');
  });

  it("ignores empty headings", () => {
    const { items } = extractBlogToc("<h2>   </h2><h3>Valid</h3>");
    expect(items).toEqual([{ id: "valid", text: "Valid", level: 3 }]);
  });
});
