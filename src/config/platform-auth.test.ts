import { describe, expect, it } from "vitest";

import { completeStaffPasswordResetSchema } from "./platform-auth";

describe("staff recovery password byte limit", () => {
  it.each([`Aa1!${"x".repeat(68)}`, `Aa1!${"é".repeat(34)}`])(
    "accepts 72 UTF-8 bytes",
    (password) => {
      expect(
        completeStaffPasswordResetSchema.safeParse({ token: "a".repeat(64), password }).success,
      ).toBe(true);
    },
  );
  it.each([`Aa1!${"x".repeat(69)}`, `Aa1!${"é".repeat(35)}`, `Aa1!${"😀".repeat(18)}`])(
    "rejects more than 72 UTF-8 bytes",
    (password) => {
      expect(
        completeStaffPasswordResetSchema.safeParse({ token: "a".repeat(64), password }).success,
      ).toBe(false);
    },
  );
});
