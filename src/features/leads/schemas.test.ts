import { describe, expect, it } from "vitest";

import { createLeadSchema } from "./schemas";

describe("createLeadSchema", () => {
  it("accepts nullable optional org, geo, and contact fields when editing or clearing", () => {
    const parsed = createLeadSchema.safeParse({
      name: "Zydus Campus Wellness Sponsorship",
      email: "wellness@zydus.example.com",
      phone: null,
      company: null,
      status: "qualified",
      value: 150000,
      departmentScopeId: null,
      shiftId: null,
      countryGeoId: 1,
      stateGeoId: 11,
      districtGeoId: 212,
      localityGeoId: null,
      assignedMemberId: null,
      isConfidential: false,
      notes: null,
    });

    expect(parsed.success).toBe(true);
  });
});
