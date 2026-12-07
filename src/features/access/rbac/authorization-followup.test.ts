import { describe, expect, it } from "vitest";

import { rbacKeys } from "./keys";
import { accessExplanationSchema } from "./schemas";

describe("record access explanations", () => {
  it("keeps record and operation decisions in separate cache entries", () => {
    const base = ["tenant", "member", "roles:read"] as const;
    const first = rbacKeys.accessExplain(...base, {
      recordId: "one",
      policyResource: "roles",
      policyAction: "read",
    });
    expect(first).not.toEqual(
      rbacKeys.accessExplain(...base, {
        recordId: "two",
        policyResource: "roles",
        policyAction: "read",
      }),
    );
    expect(first).not.toEqual(
      rbacKeys.accessExplain(...base, {
        recordId: "one",
        policyResource: "policies",
        policyAction: "read",
      }),
    );
  });
  it("preserves unresolved record decisions and inactive membership reasons", () => {
    const result = accessExplanationSchema.parse({
      allowed: false,
      requiresRecord: true,
      requiresOperation: false,
      policyTargets: [{ resource: "files", action: "read" }],
      recordId: null,
      permission: "files:read",
      permissionName: "Read files",
      moduleName: "Files",
      memberId: "member",
      userId: "user",
      isOwner: false,
      isModuleEnabled: true,
      reasons: [
        { source: "MEMBER_INACTIVE", granted: false, name: "Inactive", detail: "Suspended" },
      ],
    });
    expect(result.requiresRecord).toBe(true);
    expect(result.reasons[0]?.source).toBe("MEMBER_INACTIVE");
  });
});
