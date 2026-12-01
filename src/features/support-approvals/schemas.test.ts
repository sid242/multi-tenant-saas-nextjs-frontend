import { expect, it } from "vitest";

import { approvalConfirmationSchema, supportRequestSchema } from "./schemas";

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
