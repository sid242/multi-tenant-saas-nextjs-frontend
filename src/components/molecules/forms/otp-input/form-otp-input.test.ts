import { expect, it } from "vitest";

import { normalizeOtp } from "./otp-input.utils";

it("accepts pasted codes while preserving leading zeros and rejecting non-digits", () => {
  expect(normalizeOtp("00 1234")).toBe("001234");
  expect(normalizeOtp("12345678")).toBe("123456");
  expect(normalizeOtp("abc-123")).toBe("123");
});
