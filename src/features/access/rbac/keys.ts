export const rbacKeys = {
  all: ["rbac"] as const,
  roles: (tenantId: string) => [...rbacKeys.all, "roles", tenantId] as const,
  platformRoles: () => [...rbacKeys.all, "platform-roles"] as const,
  permissions: () => [...rbacKeys.all, "permissions"] as const,
  modules: () => [...rbacKeys.all, "modules"] as const,
  accessExplain: (
    tenantId: string,
    memberId: string,
    permission: string,
    target: {
      recordId?: string;
      targetType?: string;
      policyResource?: string;
      policyAction?: string;
    } = {},
  ) => [...rbacKeys.all, "explain", tenantId, memberId, permission, target] as const,
};
