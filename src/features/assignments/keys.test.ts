import { expect, it } from "vitest";

import { assignmentKeys } from "./keys";

it("isolates assignment data and access decisions by workspace", () => {
  expect(assignmentKeys.entity("files", "record", "first-workspace")).not.toEqual(
    assignmentKeys.entity("files", "record", "second-workspace"),
  );
  expect([...assignmentKeys.entity("files", "record", "first-workspace"), "access"]).not.toEqual([
    ...assignmentKeys.entity("files", "record", "second-workspace"),
    "access",
  ]);
});
