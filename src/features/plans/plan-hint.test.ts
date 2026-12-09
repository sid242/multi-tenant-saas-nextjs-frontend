import { describe, expect, it } from "vitest";

import {
  appendPlanHintParams,
  parseBillingInterval,
  readPlanHintFromSearchParams,
  toApiBillingInterval,
  validatePlanHint,
} from "./plan-hint";
import type { Plan } from "./schemas";

const mockPlans: Plan[] = [
  {
    id: "00000000-0000-0000-0000-000000000001",
    key: "FREE",
    name: "Free",
    priceCents: 0,
    priceMonthlyMinor: 0,
    priceYearlyMinor: 0,
    currency: "INR",
    billingInterval: "MONTHLY",
    isActive: true,
    isPublic: true,
    createdAt: "2026-01-01T00:00:00.000Z",
    limits: { maxMembers: 5, maxStorageBytes: 1024, maxCustomRoles: 2 },
  },
  {
    id: "00000000-0000-0000-0000-000000000002",
    key: "PRO",
    name: "Pro",
    priceCents: 99900,
    priceMonthlyMinor: 99900,
    priceYearlyMinor: 999000,
    currency: "INR",
    billingInterval: "MONTHLY",
    isActive: true,
    isPublic: true,
    createdAt: "2026-01-01T00:00:00.000Z",
    limits: { maxMembers: 25, maxStorageBytes: 10240, maxCustomRoles: 10 },
  },
  {
    id: "00000000-0000-0000-0000-000000000003",
    key: "HIDDEN",
    name: "Hidden",
    priceCents: 50000,
    currency: "INR",
    billingInterval: "MONTHLY",
    isActive: true,
    isPublic: false,
    createdAt: "2026-01-01T00:00:00.000Z",
    limits: { maxMembers: 10, maxStorageBytes: 1024, maxCustomRoles: 5 },
  },
];

describe("plan-hint", () => {
  it("parses valid billing intervals and rejects invalid ones", () => {
    expect(parseBillingInterval("monthly")).toBe("monthly");
    expect(parseBillingInterval("YEARLY")).toBe("yearly");
    expect(parseBillingInterval("annual")).toBe("yearly");
    expect(parseBillingInterval("weekly")).toBeUndefined();
    expect(parseBillingInterval(null)).toBeUndefined();
  });

  it("maps UI intervals to API checkout intervals", () => {
    expect(toApiBillingInterval("monthly")).toBe("MONTHLY");
    expect(toApiBillingInterval("yearly")).toBe("ANNUAL");
  });

  it("validates plan hints against active public plans", () => {
    expect(validatePlanHint("pro", "yearly", mockPlans)).toEqual({
      planKey: "PRO",
      interval: "yearly",
    });
    expect(validatePlanHint("PRO", "bogus", mockPlans)).toEqual({
      planKey: "PRO",
      interval: "monthly",
    });
    expect(validatePlanHint("HIDDEN", "monthly", mockPlans)).toBeNull();
    expect(validatePlanHint("UNKNOWN", "monthly", mockPlans)).toBeNull();
    expect(validatePlanHint("PRO;DROP TABLE", "monthly")).toBeNull();
  });

  it("reads plan hints from search params", () => {
    const params = new URLSearchParams("plan=pro&interval=yearly");
    expect(readPlanHintFromSearchParams(params, mockPlans)).toEqual({
      planKey: "PRO",
      interval: "yearly",
    });
  });

  it("appends plan hint and extra params cleanly", () => {
    expect(
      appendPlanHintParams(
        "/register",
        { planKey: "PRO", interval: "yearly" },
        { next: "/w/acme/dashboard", empty: undefined },
      ),
    ).toBe("/register?plan=PRO&interval=yearly&next=%2Fw%2Facme%2Fdashboard");
    expect(appendPlanHintParams("/login", null)).toBe("/login");
  });
});
