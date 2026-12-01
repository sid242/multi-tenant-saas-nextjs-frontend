import { expect, it } from "vitest";

import { getNextEnabledOptionIndex } from "./virtualized-select.utils";

const options = [{ disabled: true }, {}, { disabled: true }, {}];
it.each([
  [-1, "ArrowDown", 1],
  [-1, "ArrowUp", 3],
  [1, "ArrowDown", 3],
  [3, "ArrowDown", 1],
  [1, "ArrowUp", 3],
  [3, "ArrowUp", 1],
  [3, "Home", 1],
  [1, "End", 3],
] as const)("navigates from %s with %s to enabled index %s", (current, key, expected) => {
  expect(getNextEnabledOptionIndex(options, current, key)).toBe(expected);
});
it("handles empty and entirely disabled option lists", () => {
  for (const key of ["Home", "End", "ArrowUp", "ArrowDown"]) {
    expect(getNextEnabledOptionIndex([], -1, key)).toBe(-1);
    expect(getNextEnabledOptionIndex([{ disabled: true }], -1, key)).toBe(-1);
  }
});
