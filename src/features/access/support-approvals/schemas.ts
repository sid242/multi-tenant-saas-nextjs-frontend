import { z } from "zod";

export const supportApprovalSchema = z.object({
  id: z.string().uuid(),
  tenantId: z.string().uuid(),
  requestedByStaffId: z.string().uuid(),
  kind: z.enum(["STAFF", "TENANT_CONSENT"]),
  scope: z.enum(["READ_ONLY", "ASSIST", "FULL", "FULL_ADMIN"]),
  mode: z.enum(["TENANT_SCOPED", "AS_MEMBER"]),
  targetMemberId: z.string().nullable(),
  durationMinutes: z.number(),
  reason: z.string(),
  approvedAt: z.string().nullable(),
  expiresAt: z.string(),
  consumedAt: z.string().nullable(),
});
export type SupportApproval = z.infer<typeof supportApprovalSchema>;

export const supportRequestSchema = z.object({
  tenantId: z.string().uuid("Enter a valid workspace ID"),
  kind: z.enum(["STAFF", "TENANT_CONSENT"]),
  scope: z.enum(["READ_ONLY", "ASSIST", "FULL_ADMIN"]),
  targetUserId: z.union([z.literal(""), z.string().uuid("Enter a valid user ID")]),
  reason: z.string().trim().min(5).max(500),
  durationMinutes: z.number().int().min(5).max(120),
});
export type SupportRequest = z.infer<typeof supportRequestSchema>;
export const approvalConfirmationSchema = z.object({
  confirmation: z
    .boolean()
    .refine((value) => value, "Confirm the access request before continuing"),
});
