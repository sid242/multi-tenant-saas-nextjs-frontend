import { describe, expect, it } from "vitest";

import {
  addMemberSchema,
  tenantMemberSchema,
  tenantSchema,
  updateMemberRoleSchema,
} from "./schemas";

describe("Tenants Wave 2 schemas", () => {
  it("parses canonical locale, supportEmail, and timezone on tenantSchema", () => {
    const parsed = tenantSchema.parse({
      id: "11111111-1111-4111-8111-111111111111",
      name: "Acme Workspace",
      slug: "acme-workspace",
      locale: "en-GB",
      timezone: "Europe/London",
      supportEmail: "help@acme.example",
      createdAt: "2026-12-04T00:00:00.000Z",
    });

    expect(parsed.locale).toBe("en-GB");
    expect(parsed.timezone).toBe("Europe/London");
    expect(parsed.supportEmail).toBe("help@acme.example");
  });

  it("supports optional temporal role grant timestamps on updateMemberRoleSchema", () => {
    const valid = updateMemberRoleSchema.safeParse({
      role: "ADMIN",
      validTo: "2030-01-01T00:00:00.000Z",
    });
    expect(valid.success).toBe(true);

    const permanent = updateMemberRoleSchema.safeParse({
      role: "MEMBER",
      validTo: null,
    });
    expect(permanent.success).toBe(true);
  });

  it("parses primaryDepartmentName, shiftName, and managerMemberName on tenantMemberSchema", () => {
    const member = tenantMemberSchema.parse({
      id: "11111111-1111-4111-8111-111111111111",
      userId: "22222222-2222-4222-8222-222222222222",
      name: "Jane Doe",
      email: "jane@acme.example",
      primaryDepartmentId: "33333333-3333-4333-8333-333333333333",
      primaryDepartmentName: "Engineering",
      shiftId: "44444444-4444-4444-8444-444444444444",
      shiftName: "Day Shift",
      managerMemberId: "55555555-5555-4555-8555-555555555555",
      managerMemberName: "Alex Manager",
    });

    expect(member.primaryDepartmentName).toBe("Engineering");
    expect(member.shiftName).toBe("Day Shift");
    expect(member.managerMemberName).toBe("Alex Manager");
  });

  it("accepts primaryDepartmentId and shiftId on addMemberSchema", () => {
    const parsed = addMemberSchema.parse({
      email: "new@acme.example",
      role: "MEMBER",
      primaryDepartmentId: "33333333-3333-4333-8333-333333333333",
      shiftId: "44444444-4444-4444-8444-444444444444",
    });

    expect(parsed.primaryDepartmentId).toBe("33333333-3333-4333-8333-333333333333");
    expect(parsed.shiftId).toBe("44444444-4444-4444-8444-444444444444");
  });
});
