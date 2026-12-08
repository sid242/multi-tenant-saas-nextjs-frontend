import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { FilterBar, type FilterBarItem } from "./filter-bar";

function makeItems(count: number, priority: "primary" | "secondary"): FilterBarItem[] {
  return Array.from({ length: count }, (_, idx) => ({
    id: `f-${idx}`,
    label: `Filter ${idx}`,
    priority,
    active: idx === 0,
    render: <input aria-label={`Filter ${idx}`} />,
  }));
}

describe("FilterBar", () => {
  it("renders primary filters inline and shows More filters button with active count badge", () => {
    const html = renderToStaticMarkup(
      <FilterBar
        label="Test filters"
        filters={[
          { id: "search", label: "Search", priority: "always", render: <input aria-label="Search" /> },
          ...makeItems(2, "secondary"),
        ]}
      />,
    );
    expect(html).toContain('aria-label="Search"');
    expect(html).toContain('aria-label="More filters"');
    expect(html).toContain(">1<");
  });
});
