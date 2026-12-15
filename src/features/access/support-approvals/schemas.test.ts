import { expect, it } from "vitest";

import { approvalConfirmationSchema, supportApprovalSchema, supportRequestSchema } from "./schemas";

const request = {
  tenantId: "baf49cc8-af70-4be8-af45-e6133699c876",
  targetUserId: "",
  scope: "FULL_ADMIN",
  kind: "TENANT_CONSENT",
  reason: "Investigate support ticket",
  durationMinutes: 30,
};
it("validates exact support boundaries and rejects invalid target identifiers or durations", () => {
  expect(supportRequestSchema.safeParse(request).success).toBe(true);
  expect(supportRequestSchema.safeParse({ ...request, targetUserId: "invalid" }).success).toBe(
    false,
  );
  expect(supportRequestSchema.safeParse({ ...request, durationMinutes: 121 }).success).toBe(false);
  expect(supportRequestSchema.safeParse({ ...request, scope: "SUPER_ADMIN" }).success).toBe(false);
  expect(supportRequestSchema.safeParse({ ...request, reason: " " }).success).toBe(false);
});
it("requires an explicit confirmation before approval or session initiation", () => {
  expect(approvalConfirmationSchema.safeParse({ confirmation: false }).success).toBe(false);
  expect(approvalConfirmationSchema.safeParse({ confirmation: true }).success).toBe(true);
});
it("parses enriched workspace, staff, and target member names on supportApprovalSchema", () => {
  const parsed = supportApprovalSchema.parse({
    id: "11111111-1111-4111-8111-111111111111",
    tenantId: "22222222-2222-4222-8222-222222222222",
    tenantName: "Acme Realty",
    tenantSlug: "acme-realty",
    requestedByStaffId: "33333333-3333-4333-8333-333333333333",
    requestedByStaffName: "Support Lead",
    requestedByStaffEmail: "lead@platform.io",
    kind: "STAFF",
    scope: "ASSIST",
    mode: "AS_MEMBER",
    targetMemberId: "44444444-4444-4444-8444-444444444444",
    targetMemberName: "Member One",
    targetMemberEmail: "member@acme.com",
    durationMinutes: 30,
    reason: "Assist with configuration",
    approvedAt: null,
    expiresAt: "2030-01-01T00:00:00.000Z",
    consumedAt: null,
  });

  expect(parsed.tenantName).toBe("Acme Realty");
  expect(parsed.requestedByStaffName).toBe("Support Lead");
  expect(parsed.targetMemberName).toBe("Member One");
});
