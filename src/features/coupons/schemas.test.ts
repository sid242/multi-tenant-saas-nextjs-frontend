import { describe, expect, it } from "vitest";

import { couponFormSchema, redemptionSchema } from "./schemas";

describe("Coupons schemas", () => {
  it("accepts multi-select plan keys and billing intervals arrays on couponFormSchema", () => {
    const parsed = couponFormSchema.parse({
      code: "SAVE20",
      name: "Save 20%",
      type: "PERCENT",
      value: 20,
      currency: "INR",
      maxRedemptions: "100",
      maxDiscountMinor: "",
      validFrom: "",
      validUntil: "",
      allowedPlanKeys: ["PRO", "ENTERPRISE"],
      allowedIntervals: ["MONTHLY", "ANNUAL"],
      firstPurchaseOnly: true,
      isActive: true,
    });

    expect(parsed.allowedPlanKeys).toEqual(["PRO", "ENTERPRISE"]);
    expect(parsed.allowedIntervals).toEqual(["MONTHLY", "ANNUAL"]);
  });

  it("parses workspace name and slug on coupon redemption history records", () => {
    const parsed = redemptionSchema.parse({
      id: "11111111-1111-4111-8111-111111111111",
      tenantId: "22222222-2222-4222-8222-222222222222",
      tenantName: "Acme Corp",
      tenantSlug: "acme-corp",
      status: "APPLIED",
      discountMinor: 5000,
      finalAmountMinor: 45000,
      createdAt: "2026-12-15T00:00:00.000Z",
    });

    expect(parsed.tenantName).toBe("Acme Corp");
    expect(parsed.tenantSlug).toBe("acme-corp");
  });

  it("PLT-016: rejects internal name shorter than 2 characters with user-friendly copy", () => {
    const res = couponFormSchema.safeParse({
      code: "",
      name: "A",
      type: "PERCENT",
      value: 10,
      currency: "INR",
      maxRedemptions: "",
      maxDiscountMinor: "",
      validFrom: "",
      validUntil: "",
      allowedPlanKeys: [],
      allowedIntervals: [],
      firstPurchaseOnly: true,
      isActive: true,
    });

    expect(res.success).toBe(false);
    if (!res.success) {
      expect(res.error.issues[0]?.message).toBe("Internal name must be at least 2 characters");
    }
  });
});
