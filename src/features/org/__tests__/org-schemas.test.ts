import { describe, expect, it } from "vitest";

import {
  createDepartmentSchema,
  createShiftSchema,
  memberScopesFormSchema,
  updateMemberScopesSchema,
} from "../schemas";

describe("org schemas", () => {
  it("validates department creation payloads", () => {
    expect(createDepartmentSchema.parse({ name: "Sales", code: "SLS" })).toEqual({
      name: "Sales",
      code: "SLS",
    });
    expect(() => createDepartmentSchema.parse({ name: "   " })).toThrow();
  });

  it("validates 24-hour HH:MM shift schedules", () => {
    const valid = createShiftSchema.parse({
      name: "Day Shift",
      startTime: "09:00",
      endTime: "18:00",
      timezone: "Asia/Kolkata",
    });
    expect(valid.startTime).toBe("09:00");
    expect(() =>
      createShiftSchema.parse({
        name: "Invalid Shift",
        startTime: "25:99",
        endTime: "18:00",
      }),
    ).toThrow();
  });

  it("validates member scopes payloads", () => {
    const parsed = updateMemberScopesSchema.parse({
      departmentIds: ["00000000-0000-4000-8000-000000000001"],
      geoScopes: [{ geoLevel: 2, geoEntityId: 1001, includeChildren: true }],
    });
    expect(parsed.geoScopes).toHaveLength(1);
  });

  it("allows untouched undefined checkbox entries in member scopes form", () => {
    const parsed = memberScopesFormSchema.parse({
      departments: {
        "00000000-0000-4000-8000-000000000001": true,
        "00000000-0000-4000-8000-000000000002": undefined,
      },
      shifts: {
        "00000000-0000-4000-8000-000000000003": undefined,
      },
      geoScopes: [],
      countryId: "",
      stateId: "",
      districtId: "",
    });
    expect(parsed.departments["00000000-0000-4000-8000-000000000001"]).toBe(true);
    expect(parsed.departments["00000000-0000-4000-8000-000000000002"]).toBeUndefined();
  });
});
