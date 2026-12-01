"use client";

import { queryOptions, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { PLATFORM_ROUTES } from "@/config/routes";
import type { CreatePolicyInput, ListPoliciesFilter, UpdatePolicyInput } from "@/features/policies";

import {
  activateStaffMember,
  activateTenant,
  approveTenantDbOperation,
  attachPlatformPolicyToRole,
  cancelTenantDbOperation,
  changePlatformPassword,
  checkStaffEmail,
  closeTenant,
  createPlatformPolicy,
  createPlatformRole,
  createStaffMember,
  deletePlatformPolicy,
  detachPlatformPolicyFromRole,
  disablePlatformTwoFactor,
  enablePlatformTwoFactor,
  enableStaffEnrollment,
  endSupportSession,
  executeTenantDatabaseOperation,
  getPlatformAuditLogs,
  getPlatformMe,
  getPlatformPermissions,
  getPlatformPolicies,
  getPlatformPolicy,
  getPlatformRolePolicies,
  getPlatformRoles,
  getPlatformTenant,
  getPlatformTenants,
  getPlatformTwoFactorStatus,
  getPlatformUser,
  getPlatformUsers,
  getStaffMembers,
  getSupportSessions,
  getTenantDatabaseHealth,
  getTenantDatabases,
  getTenantDbOperation,
  getTenantDbOperations,
  getTenantMembers,
  inviteStaffMember,
  loginPlatformStaff,
  logoutPlatformStaff,
  migrateTenantDatabase,
  provisionTenant,
  resendStaffInvite,
  resetStaffMemberPassword,
  retryTenantProvisioning,
  revokeStaffInvite,
  rollbackTenantDatabase,
  setupPlatformTwoFactor,
  setupStaffEnrollment,
  startSupportSession,
  suspendStaffMember,
  suspendTenant,
  updatePlatformMe,
  updatePlatformPolicy,
  updatePlatformRole,
  updatePlatformTenant,
  updatePlatformTenantSubscription,
  updatePlatformUserStatus,
  updateStaffMember,
  verifyPlatformTwoFactor,
  type MigrateTenantDatabaseInput,
} from "./api";
import { platformKeys } from "./keys";
import type {
  ChangePlatformPasswordInput,
  CreatePlatformRoleInput,
  CreateStaffInput,
  ExecuteTenantDatabaseOperationInput,
  InviteStaffInput,
  ListTenantDatabasesQuery,
  PlatformLoginInput,
  ProvisionTenantInput,
  StaffPasswordResetRequest,
  StartSupportSessionInput,
  UpdatePlatformProfileInput,
  UpdatePlatformRoleInput,
  UpdatePlatformTenantInput,
  UpdatePlatformTenantSubscriptionInput,
  UpdateStaffInput,
} from "./schemas";

export function useSetupStaffEnrollment() {
  return useMutation({ mutationFn: setupStaffEnrollment });
}
export function useEnableStaffEnrollment() {
  return useMutation({ mutationFn: enableStaffEnrollment });
}

// ==========================================
// 1. Staff Management Hooks
// ==========================================

export const staffListQueryOptions = (params?: {
  page?: number;
  limit?: number;
  status?: string;
  roleId?: string;
}) =>
  queryOptions({
    queryKey: platformKeys.staffList(params),
    queryFn: ({ signal }) => getStaffMembers(params, signal),
  });

export function useStaffList(
  params?: {
    page?: number;
    limit?: number;
    status?: string;
    roleId?: string;
  },
  options?: { enabled?: boolean },
) {
  return useQuery({
    ...staffListQueryOptions(params),
    ...options,
  });
}

export function useCreateStaff() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateStaffInput) => createStaffMember(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: platformKeys.staff() });
    },
  });
}

export function useUpdateStaff() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateStaffInput }) =>
      updateStaffMember(id, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: platformKeys.staff() });
    },
  });
}

export function useSuspendStaff() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, reason }: { id: string; reason?: string }) => suspendStaffMember(id, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: platformKeys.staff() });
    },
  });
}

export function useActivateStaff() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => activateStaffMember(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: platformKeys.staff() });
    },
  });
}

export function useResetStaffPassword() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...input }: { id: string } & StaffPasswordResetRequest) =>
      resetStaffMemberPassword(id, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: platformKeys.staff() });
    },
  });
}

export function useInviteStaff() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: InviteStaffInput) => inviteStaffMember(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: platformKeys.staff() });
    },
  });
}

export function useResendStaffInvite() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => resendStaffInvite(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: platformKeys.staff() });
    },
  });
}

export function useRevokeStaffInvite() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => revokeStaffInvite(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: platformKeys.staff() });
    },
  });
}

// ==========================================
// 1b. Customer Users Management Hooks
// ==========================================

export const platformUsersQueryOptions = (params?: {
  page?: number;
  limit?: number;
  status?: string;
  search?: string;
}) =>
  queryOptions({
    queryKey: platformKeys.usersList(params),
    queryFn: ({ signal }) => getPlatformUsers(params, signal),
  });

export function usePlatformUsers(params?: {
  page?: number;
  limit?: number;
  status?: string;
  search?: string;
}) {
  return useQuery(platformUsersQueryOptions(params));
}

export function usePlatformUser(id: string) {
  return useQuery({
    queryKey: platformKeys.userDetail(id),
    queryFn: ({ signal }) => getPlatformUser(id, signal),
    enabled: Boolean(id),
  });
}

export function useUpdatePlatformUserStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      userId,
      status,
    }: {
      userId: string;
      status: "PENDING_VERIFICATION" | "ACTIVE" | "SUSPENDED" | "DEACTIVATED";
    }) => updatePlatformUserStatus(userId, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: platformKeys.users() });
    },
  });
}

// ==========================================
// 2. Platform Roles & Permissions Hooks
// ==========================================

export const platformRolesQueryOptions = () =>
  queryOptions({
    queryKey: platformKeys.rolesList(),
    queryFn: ({ signal }) => getPlatformRoles(signal),
  });

export function usePlatformRoles() {
  return useQuery(platformRolesQueryOptions());
}

export function useCreatePlatformRole() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreatePlatformRoleInput) => createPlatformRole(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: platformKeys.roles() });
    },
  });
}

export function useUpdatePlatformRole() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdatePlatformRoleInput }) =>
      updatePlatformRole(id, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: platformKeys.roles() });
    },
  });
}

export const platformPermissionsQueryOptions = () =>
  queryOptions({
    queryKey: platformKeys.permissions(),
    queryFn: ({ signal }) => getPlatformPermissions(signal),
  });

export function usePlatformPermissions() {
  return useQuery(platformPermissionsQueryOptions());
}

// ==========================================
// 3. Audited Support Sessions Hooks
// ==========================================

export const supportSessionsQueryOptions = (params?: { page?: number; limit?: number }) =>
  queryOptions({
    queryKey: platformKeys.supportSessionsList(params),
    queryFn: ({ signal }) => getSupportSessions(params, signal),
  });

export function useSupportSessions(
  params?: { page?: number; limit?: number },
  options?: { enabled?: boolean },
) {
  return useQuery({
    ...supportSessionsQueryOptions(params),
    enabled: options?.enabled,
  });
}

export function useStartSupportSession() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: StartSupportSessionInput) => startSupportSession(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: platformKeys.supportSessions() });
      queryClient.invalidateQueries({ queryKey: platformKeys.auditLogs() });
    },
  });
}

export function useEndSupportSession() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ sessionId, outcome }: { sessionId: string; outcome?: string }) =>
      endSupportSession(sessionId, outcome),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: platformKeys.supportSessions() });
      queryClient.invalidateQueries({ queryKey: platformKeys.auditLogs() });
    },
  });
}

// ==========================================
// 4. Platform Audit Trail Hooks
// ==========================================

export const platformAuditLogsQueryOptions = (params?: {
  page?: number;
  limit?: number;
  actorStaffId?: string;
  action?: string;
  targetType?: string;
  targetId?: string;
  tenantId?: string;
  startDate?: string;
  endDate?: string;
}) =>
  queryOptions({
    queryKey: platformKeys.auditLogsList(params),
    queryFn: ({ signal }) => getPlatformAuditLogs(params, signal),
  });

export function usePlatformAuditLogs(params?: {
  page?: number;
  limit?: number;
  actorStaffId?: string;
  action?: string;
  targetType?: string;
  targetId?: string;
  tenantId?: string;
  startDate?: string;
  endDate?: string;
}) {
  return useQuery(platformAuditLogsQueryOptions(params));
}

// ==========================================
// 5. Staff Authentication Hooks
// ==========================================

export const platformMeQueryOptions = () =>
  queryOptions({
    queryKey: platformKeys.me(),
    queryFn: ({ signal }) => getPlatformMe(signal),
    retry: false,
    staleTime: 5 * 60 * 1000,
  });

export function usePlatformMe(options?: { enabled?: boolean }) {
  return useQuery({ ...platformMeQueryOptions(), ...options });
}

export function useUpdatePlatformProfile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdatePlatformProfileInput) => updatePlatformMe(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: platformKeys.me() });
    },
  });
}

export function useChangePlatformPassword() {
  return useMutation({
    mutationFn: (input: Omit<ChangePlatformPasswordInput, "confirmPassword">) =>
      changePlatformPassword(input),
  });
}

export function usePlatformLogin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (credentials: PlatformLoginInput) => loginPlatformStaff(credentials),
    meta: { silent: true },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: platformKeys.me() });
    },
  });
}

export function usePlatformLogout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => logoutPlatformStaff(),
    onSuccess: () => {
      queryClient.clear();
      if (typeof window !== "undefined") {
        window.location.assign(PLATFORM_ROUTES.LOGIN);
      }
    },
  });
}

export const platformTwoFactorStatusQueryOptions = () =>
  queryOptions({
    queryKey: platformKeys.twoFactorStatus(),
    queryFn: ({ signal }) => getPlatformTwoFactorStatus(signal),
    staleTime: 60 * 1000,
  });

export function usePlatformTwoFactorStatus() {
  return useQuery(platformTwoFactorStatusQueryOptions());
}

export function useSetupPlatformTwoFactor() {
  return useMutation({
    mutationFn: () => setupPlatformTwoFactor(),
  });
}

export function useEnablePlatformTwoFactor() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { code: string }) => enablePlatformTwoFactor(input),
    onSuccess: () => {
      queryClient.setQueryData(platformKeys.twoFactorStatus(), {
        enabled: true,
        enabledAt: new Date().toISOString(),
      });
      queryClient.invalidateQueries({ queryKey: platformKeys.me() });
    },
  });
}

export function useDisablePlatformTwoFactor() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { password: string; code: string }) => disablePlatformTwoFactor(input),
    onSuccess: () => {
      queryClient.setQueryData(platformKeys.twoFactorStatus(), {
        enabled: false,
        enabledAt: null,
      });
      queryClient.invalidateQueries({ queryKey: platformKeys.me() });
    },
  });
}

export function useVerifyPlatformTwoFactor() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { challengeToken: string; code: string }) => verifyPlatformTwoFactor(input),
    meta: { silent: true },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: platformKeys.me() });
    },
  });
}

// ==========================================
// 6. Platform Tenant Oversight & Provisioning Hooks
// ==========================================

export const platformTenantsQueryOptions = (params?: {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
  plan?: string;
  databaseMode?: string;
}) =>
  queryOptions({
    queryKey: platformKeys.tenantsList(params),
    queryFn: ({ signal }) => getPlatformTenants(params, signal),
  });

export function usePlatformTenants(params?: {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
  plan?: string;
  databaseMode?: string;
}) {
  return useQuery(platformTenantsQueryOptions(params));
}

export const platformTenantDetailQueryOptions = (id: string) =>
  queryOptions({
    queryKey: platformKeys.tenantDetail(id),
    queryFn: ({ signal }) => getPlatformTenant(id, signal),
    enabled: Boolean(id),
  });

export function usePlatformTenant(id: string) {
  return useQuery(platformTenantDetailQueryOptions(id));
}

export const platformTenantMembersQueryOptions = (tenantId: string) =>
  queryOptions({
    queryKey: platformKeys.tenantMembers(tenantId),
    queryFn: ({ signal }) => getTenantMembers(tenantId, signal),
    enabled: Boolean(tenantId),
  });

export function usePlatformTenantMembers(tenantId: string) {
  return useQuery(platformTenantMembersQueryOptions(tenantId));
}

export function useProvisionTenant() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: ProvisionTenantInput) => provisionTenant(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: platformKeys.tenants() });
    },
  });
}

export function useUpdatePlatformTenant(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdatePlatformTenantInput) => updatePlatformTenant(id, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: platformKeys.tenantDetail(id) });
      queryClient.invalidateQueries({ queryKey: platformKeys.tenants() });
    },
  });
}

export function useSuspendTenant() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) => suspendTenant(id, reason),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: platformKeys.tenantDetail(variables.id) });
      queryClient.invalidateQueries({ queryKey: platformKeys.tenants() });
    },
  });
}

export function useActivateTenant() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, reason }: { id: string; reason?: string }) => activateTenant(id, reason),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: platformKeys.tenantDetail(variables.id) });
      queryClient.invalidateQueries({ queryKey: platformKeys.tenants() });
    },
  });
}

export function useCloseTenant() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, reason }: { id: string; reason?: string }) =>
      closeTenant(id, reason ?? "Closed by platform staff"),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: platformKeys.tenantDetail(variables.id) });
      queryClient.invalidateQueries({ queryKey: platformKeys.tenants() });
    },
  });
}

export function useRetryTenantProvisioning() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => retryTenantProvisioning(id),
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: platformKeys.tenantDetail(id) });
      queryClient.invalidateQueries({ queryKey: platformKeys.tenants() });
    },
  });
}

export function useUpdatePlatformTenantSubscription(tenantId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdatePlatformTenantSubscriptionInput) =>
      updatePlatformTenantSubscription(tenantId, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: platformKeys.tenantDetail(tenantId) });
      queryClient.invalidateQueries({ queryKey: platformKeys.tenants() });
    },
  });
}

// ==========================================
// 8. Tenant Dedicated Database Lifecycle Hooks
// ==========================================

export const tenantDbHealthQueryOptions = (tenantId: string) =>
  queryOptions({
    queryKey: platformKeys.tenantDbHealth(tenantId),
    queryFn: ({ signal }) => getTenantDatabaseHealth(tenantId, signal),
    staleTime: 10_000,
  });

export function useTenantDbHealth(tenantId: string, enabled = false) {
  return useQuery({
    ...tenantDbHealthQueryOptions(tenantId),
    enabled: Boolean(tenantId) && enabled,
  });
}

export function useMigrateTenantDatabase(tenantId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input?: MigrateTenantDatabaseInput) => migrateTenantDatabase(tenantId, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: platformKeys.tenantDetail(tenantId) });
      queryClient.invalidateQueries({ queryKey: platformKeys.tenantDbHealth(tenantId) });
      queryClient.invalidateQueries({ queryKey: platformKeys.tenants() });
    },
  });
}

export function useRollbackTenantDatabase(tenantId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => rollbackTenantDatabase(tenantId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: platformKeys.tenantDetail(tenantId) });
      queryClient.invalidateQueries({ queryKey: platformKeys.tenantDbHealth(tenantId) });
      queryClient.invalidateQueries({ queryKey: platformKeys.tenants() });
    },
  });
}

// ==========================================
// 9. Database Operations Hooks
// ==========================================

export const tenantDatabasesQueryOptions = (params?: ListTenantDatabasesQuery) =>
  queryOptions({
    queryKey: platformKeys.databaseOperationsList(params),
    queryFn: ({ signal }) => getTenantDatabases(params, signal),
  });

export function useTenantDatabases(params?: ListTenantDatabasesQuery) {
  return useQuery(tenantDatabasesQueryOptions(params));
}

export function useExecuteTenantDatabaseOperation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      tenantId,
      input,
    }: {
      tenantId: string;
      input: ExecuteTenantDatabaseOperationInput;
    }) => executeTenantDatabaseOperation(tenantId, input),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: platformKeys.databaseOperations() });
      queryClient.invalidateQueries({ queryKey: platformKeys.tenantDetail(variables.tenantId) });
      queryClient.invalidateQueries({ queryKey: platformKeys.tenantDbHealth(variables.tenantId) });
      queryClient.invalidateQueries({
        queryKey: platformKeys.tenantDbOperations(variables.tenantId),
      });
      queryClient.invalidateQueries({ queryKey: platformKeys.tenants() });
    },
  });
}

export function useTenantDbOperation(operationId?: string | null) {
  return useQuery({
    queryKey: operationId ? platformKeys.tenantDbOperation(operationId) : ["platform", "op-null"],
    queryFn: ({ signal }) => (operationId ? getTenantDbOperation(operationId, signal) : null),
    enabled: Boolean(operationId),
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      return status === "RUNNING" || status === "QUEUED" ? 2000 : false;
    },
  });
}

export function useTenantDbOperations(tenantId?: string | null) {
  return useQuery({
    queryKey: tenantId ? platformKeys.tenantDbOperations(tenantId) : ["platform", "ops-null"],
    queryFn: ({ signal }) => (tenantId ? getTenantDbOperations(tenantId, signal) : []),
    enabled: Boolean(tenantId),
    refetchInterval: 5000,
  });
}

export function useApproveTenantDbOperation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ operationId, reason }: { operationId: string; reason: string }) =>
      approveTenantDbOperation(operationId, reason),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: platformKeys.databaseOperations() });
      if (data?.tenantId) {
        queryClient.invalidateQueries({ queryKey: platformKeys.tenantDbOperations(data.tenantId) });
      }
      if (data?.id) {
        queryClient.invalidateQueries({ queryKey: platformKeys.tenantDbOperation(data.id) });
      }
    },
  });
}

export function useCancelTenantDbOperation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ operationId }: { operationId: string }) => cancelTenantDbOperation(operationId),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: platformKeys.databaseOperations() });
      if (data?.tenantId) {
        queryClient.invalidateQueries({ queryKey: platformKeys.tenantDbOperations(data.tenantId) });
      }
      if (data?.id) {
        queryClient.invalidateQueries({ queryKey: platformKeys.tenantDbOperation(data.id) });
      }
    },
  });
}

export function useCheckStaffEmail(email?: string) {
  const normalized = email?.trim().toLowerCase() ?? "";
  const isValid = Boolean(normalized && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized));

  return useQuery({
    queryKey: ["platform", "check-staff-email", normalized],
    queryFn: ({ signal }) => checkStaffEmail(normalized, signal),
    enabled: isValid,
    staleTime: 30 * 1000,
    retry: false,
  });
}

// ==========================================
// Platform PBAC Policies Hooks
// ==========================================

export const platformPoliciesKeys = {
  all: ["platform", "policies"] as const,
  lists: () => [...platformPoliciesKeys.all, "list"] as const,
  list: (filters?: ListPoliciesFilter) => [...platformPoliciesKeys.lists(), filters] as const,
  details: () => [...platformPoliciesKeys.all, "detail"] as const,
  detail: (id: string) => [...platformPoliciesKeys.details(), id] as const,
  rolePolicies: (roleId: string) => [...platformPoliciesKeys.all, "role", roleId] as const,
};

export function usePlatformPolicies(filters?: ListPoliciesFilter) {
  return useQuery({
    queryKey: platformPoliciesKeys.list(filters),
    queryFn: ({ signal }) => getPlatformPolicies(filters, signal),
    staleTime: 30 * 1000,
  });
}

export function usePlatformPolicy(policyId: string) {
  return useQuery({
    queryKey: platformPoliciesKeys.detail(policyId),
    queryFn: ({ signal }) => getPlatformPolicy(policyId, signal),
    enabled: Boolean(policyId),
  });
}

export function useCreatePlatformPolicy() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreatePolicyInput) => createPlatformPolicy(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: platformPoliciesKeys.all });
    },
  });
}

export function useUpdatePlatformPolicy() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ policyId, input }: { policyId: string; input: UpdatePolicyInput }) =>
      updatePlatformPolicy(policyId, input),
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({ queryKey: platformPoliciesKeys.detail(vars.policyId) });
      queryClient.invalidateQueries({ queryKey: platformPoliciesKeys.lists() });
    },
  });
}

export function useDeletePlatformPolicy() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (policyId: string) => deletePlatformPolicy(policyId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: platformPoliciesKeys.all });
    },
  });
}

export function useAttachPlatformPolicyToRole() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ policyId, roleId }: { policyId: string; roleId: string }) =>
      attachPlatformPolicyToRole(policyId, roleId),
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({ queryKey: platformPoliciesKeys.rolePolicies(vars.roleId) });
      queryClient.invalidateQueries({ queryKey: platformPoliciesKeys.all });
    },
  });
}

export function useDetachPlatformPolicyFromRole() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ policyId, roleId }: { policyId: string; roleId: string }) =>
      detachPlatformPolicyFromRole(policyId, roleId),
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({ queryKey: platformPoliciesKeys.rolePolicies(vars.roleId) });
      queryClient.invalidateQueries({ queryKey: platformPoliciesKeys.all });
    },
  });
}

export function usePlatformRolePolicies(roleId: string) {
  return useQuery({
    queryKey: platformPoliciesKeys.rolePolicies(roleId),
    queryFn: ({ signal }) => getPlatformRolePolicies(roleId, signal),
    enabled: Boolean(roleId),
  });
}
