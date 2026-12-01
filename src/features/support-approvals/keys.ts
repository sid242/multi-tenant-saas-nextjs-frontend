export const supportApprovalKeys = {
  all: ["support-approvals"] as const,
  list: (tenantId?: string) => ["support-approvals", tenantId ?? "platform"] as const,
};
