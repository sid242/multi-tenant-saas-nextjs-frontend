import { describe, expect, it } from "vitest";

import { hasPbacCapability, hasPermissionKey, type CapabilitiesPayload } from "../capabilities";

describe("capabilities helpers (Task N5)", () => {
  it("fails closed when permissions are undefined", () => {
    expect(hasPermissionKey(undefined, "leads:read")).toBe(false);
    expect(hasPermissionKey(undefined, ["leads:read", "leads:create"])).toBe(false);
  });

  it("matches exact, wildcard, and array permission keys", () => {
    expect(hasPermissionKey(["*"], "departments:create")).toBe(true);
    expect(hasPermissionKey(["leads:read"], "leads:read")).toBe(true);
    expect(hasPermissionKey(["leads:read"], "leads:delete")).toBe(false);
    expect(hasPermissionKey(["shifts:read"], ["departments:read", "shifts:read"])).toBe(true);
  });

  it("evaluates PBAC capabilities with fail-closed defaults and OWNER bypass", () => {
    expect(hasPbacCapability(undefined, "leads", "read")).toBe(false);

    const managerCaps: CapabilitiesPayload = {
      tenantId: "t1",
      memberId: "m1",
      roles: ["MANAGER"],
      permissions: ["leads:read"],
      pbac: {
        leads: {
          read: "TEAM",
          create: true,
          delete: false,
        },
      },
    };
    expect(hasPbacCapability(managerCaps, "leads", "read")).toBe(true);
    expect(hasPbacCapability(managerCaps, "leads", "create")).toBe(true);
    expect(hasPbacCapability(managerCaps, "leads", "delete")).toBe(false);
    expect(hasPbacCapability(managerCaps, "leads", "reassign")).toBe(false);

    const ownerCaps: CapabilitiesPayload = {
      ...managerCaps,
      roles: ["OWNER"],
      pbac: {},
    };
    expect(hasPbacCapability(ownerCaps, "leads", "delete")).toBe(true);
  });
});
