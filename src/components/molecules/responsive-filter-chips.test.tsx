import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import { ResponsiveFilterChips } from "./responsive-filter-chips";

describe("ResponsiveFilterChips", () => {
  it("renders all filter chip options with active aria-pressed state", () => {
    const html = renderToStaticMarkup(
      <ResponsiveFilterChips
        label="Lead stages"
        value="qualified"
        onChange={vi.fn()}
        options={[
          { value: "all", label: "All", count: 8 },
          { value: "new", label: "New", count: 2 },
          { value: "qualified", label: "Qualified", count: 3 },
        ]}
      />,
    );

    expect(html).toContain('role="group"');
    expect(html).toContain('aria-label="Lead stages"');
    expect(html).toContain(">All<");
    expect(html).toContain(">Qualified<");
    expect(html).toContain('aria-pressed="true"');
  });
});
