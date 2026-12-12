import { describe, expect, it } from "vitest";

import { appendPlanHintParams, readPlanHintFromSearchParams, validatePlanHint } from "./plan-hint";

describe("coupon plan hints", () => {
  it("normalizes and carries coupons across signup URLs", () => {
    const hint = readPlanHintFromSearchParams(
      new URLSearchParams("plan=PRO&interval=yearly&coupon=welcome-10"),
    );
    expect(hint?.couponCode).toBe("WELCOME-10");
    expect(appendPlanHintParams("/register", hint)).toContain("coupon=WELCOME-10");
  });
  it("drops malformed coupons while preserving the valid plan", () => {
    expect(validatePlanHint("PRO", "monthly", undefined, "<script>")).toEqual({
      planKey: "PRO",
      interval: "monthly",
    });
  });
});
