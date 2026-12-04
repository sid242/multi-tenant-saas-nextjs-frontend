import { describe, expect, it } from "vitest";

import { tenantSchema, updateMemberRoleSchema } from "./schemas";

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
});
