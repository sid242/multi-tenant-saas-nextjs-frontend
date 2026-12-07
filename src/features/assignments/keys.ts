export const assignmentKeys = {
  all: ["assignments"] as const,
  entity: (entityType: string, entityId: string, tenantScope: string) =>
    ["assignments", tenantScope, entityType, entityId] as const,
};
