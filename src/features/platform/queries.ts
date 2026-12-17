"use client";

import { queryOptions, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { PLATFORM_ROUTES } from "@/config/routes";
import type {
  CreatePolicyInput,
  EvaluatePolicyInput,
  ListPoliciesFilter,
  UpdatePolicyInput,
} from "@/features/access/policies";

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
  deletePlatformRole,
  detachPlatformPolicyFromRole,
  disablePlatformTwoFactor,
  enablePlatformTwoFactor,
  enableStaffEnrollment,
  endSupportSession,
  evaluatePlatformPolicyDryRun,
  executeTenantDatabaseOperation,
  generatePlatformUserActivationLink,
  getPlatformAuditLogs,
  getPlatformGeoChildren,
  getPlatformGeoCountries,
  getPlatformGeoEntities,
  getPlatformGeoSources,
  getPlatformGeoStates,
  getPlatformMe,
  getPlatformPermissions,
  getPlatformPolicies,
  getPlatformPolicy,
  getPlatformPolicyRegistry,
  getPlatformRolePolicies,
  getPlatformRoles,
  getPlatformSummary,
  getPlatformTenant,
  getPlatformTenantMemberOptions,
  getPlatformTenantOptions,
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
  lookupPlatformGeoPin,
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
  ListPlatformGeoQuery,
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

export function usePlatformSummary() {
  const { data: staff } = usePlatformMe();
  return useQuery({
    queryKey: platformKeys.summary(staff?.id),
    queryFn: ({ signal }) => getPlatformSummary(signal),
    enabled: Boolean(staff),
    refetchInterval: 60_000,
  });
}

/** React hook for setup staff enrollment. */
export function useSetupStaffEnrollment() {
  return useMutation({ mutationFn: setupStaffEnrollment });
}
/** React hook for enable staff enrollment. */
export function useEnableStaffEnrollment() {
  return useMutation({ mutationFn: enableStaffEnrollment });
}

// ==========================================
// 1. Staff Management Hooks
// ==========================================

/**
 * Handles staff list query options.
 */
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

/**
 * React hook for staff list.
 */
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

/** React hook for create staff. */
export function useCreateStaff() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateStaffInput) => createStaffMember(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: platformKeys.staff() });
    },
  });
}

/** React hook for update staff. */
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

/** React hook for suspend staff. */
export function useSuspendStaff() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, reason }: { id: string; reason?: string }) => suspendStaffMember(id, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: platformKeys.staff() });
    },
  });
}

/** React hook for activate staff. */
export function useActivateStaff() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => activateStaffMember(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: platformKeys.staff() });
    },
  });
}

/** React hook for reset staff password. */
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

/** React hook for invite staff. */
export function useInviteStaff() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: InviteStaffInput) => inviteStaffMember(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: platformKeys.staff() });
    },
  });
}

/** React hook for resend staff invite. */
export function useResendStaffInvite() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => resendStaffInvite(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: platformKeys.staff() });
    },
  });
}

/** React hook for revoke staff invite. */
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

/**
 * Handles platform users query options.
 */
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

/**
 * React hook for platform users.
 */
export function usePlatformUsers(params?: {
  page?: number;
  limit?: number;
  status?: string;
  search?: string;
}) {
  return useQuery(platformUsersQueryOptions(params));
}

/**
 * React hook for platform user.
 */
export function usePlatformUser(id: string) {
  return useQuery({
    queryKey: platformKeys.userDetail(id),
    queryFn: ({ signal }) => getPlatformUser(id, signal),
    enabled: Boolean(id),
  });
}

/** React hook for update platform user status. */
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

/** React hook for generate platform user activation link. */
export function useGeneratePlatformUserActivationLink() {
  return useMutation({
    mutationFn: ({ userId, sendEmail = false }: { userId: string; sendEmail?: boolean }) =>
      generatePlatformUserActivationLink(userId, sendEmail),
  });
}

// ==========================================
// 2. Platform Roles & Permissions Hooks
// ==========================================

/** Handles platform roles query options. */
export const platformRolesQueryOptions = () =>
  queryOptions({
    queryKey: platformKeys.rolesList(),
    queryFn: ({ signal }) => getPlatformRoles(signal),
  });

/** React hook for platform roles. */
export function usePlatformRoles(options?: { enabled?: boolean }) {
  return useQuery({
    ...platformRolesQueryOptions(),
    ...options,
  });
}

/** React hook for create platform role. */
export function useCreatePlatformRole() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreatePlatformRoleInput) => createPlatformRole(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: platformKeys.roles() });
    },
  });
}

/** React hook for update platform role. */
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

/** React hook for deleting a platform role. */
export function useDeletePlatformRole() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deletePlatformRole(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: platformKeys.roles() });
    },
  });
}

/** Handles platform permissions query options. */
export const platformPermissionsQueryOptions = () =>
  queryOptions({
    queryKey: platformKeys.permissions(),
    queryFn: ({ signal }) => getPlatformPermissions(signal),
  });

/** React hook for platform permissions. */
export function usePlatformPermissions() {
  return useQuery(platformPermissionsQueryOptions());
}

// ==========================================
// 3. Audited Support Sessions Hooks
// ==========================================

/**
 * Handles support sessions query options.
 */
export const supportSessionsQueryOptions = (params?: { page?: number; limit?: number }) =>
  queryOptions({
    queryKey: platformKeys.supportSessionsList(params),
    queryFn: ({ signal }) => getSupportSessions(params, signal),
  });

/**
 * React hook for support sessions.
 */
export function useSupportSessions(
  params?: { page?: number; limit?: number },
  options?: { enabled?: boolean },
) {
  return useQuery({
    ...supportSessionsQueryOptions(params),
    enabled: options?.enabled,
  });
}

/** React hook for start support session. */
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

/** React hook for end support session. */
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

/**
 * Handles platform audit logs query options.
 */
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

/**
 * React hook for platform audit logs.
 */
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

/** Handles platform me query options. */
export const platformMeQueryOptions = () =>
  queryOptions({
    queryKey: platformKeys.me(),
    queryFn: ({ signal }) => getPlatformMe(signal),
    retry: false,
    staleTime: 5 * 60 * 1000,
  });

/**
 * React hook for platform me.
 */
export function usePlatformMe(options?: { enabled?: boolean }) {
  return useQuery({ ...platformMeQueryOptions(), ...options });
}

/** React hook for update platform profile. */
export function useUpdatePlatformProfile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdatePlatformProfileInput) => updatePlatformMe(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: platformKeys.me() });
    },
  });
}

/** React hook for change platform password. */
export function useChangePlatformPassword() {
  return useMutation({
    mutationFn: (input: Omit<ChangePlatformPasswordInput, "confirmPassword">) =>
      changePlatformPassword(input),
  });
}

/** React hook for platform login. */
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

/** React hook for platform logout. */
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

/** Handles platform two factor status query options. */
export const platformTwoFactorStatusQueryOptions = () =>
  queryOptions({
    queryKey: platformKeys.twoFactorStatus(),
    queryFn: ({ signal }) => getPlatformTwoFactorStatus(signal),
    staleTime: 60 * 1000,
  });

/** React hook for platform two factor status. */
export function usePlatformTwoFactorStatus() {
  return useQuery(platformTwoFactorStatusQueryOptions());
}

/** React hook for setup platform two factor. */
export function useSetupPlatformTwoFactor() {
  return useMutation({
    mutationFn: () => setupPlatformTwoFactor(),
  });
}

/** React hook for enable platform two factor. */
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

/** React hook for disable platform two factor. */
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

/** React hook for verify platform two factor. */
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

/**
 * Handles platform tenants query options.
 */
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

/**
 * React hook for platform tenants.
 */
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

/**
 * React hook for platform tenant dropdown options.
 */
export function usePlatformTenantOptions(
  params?: { page?: number; limit?: number; search?: string },
  options?: { enabled?: boolean },
) {
  return useQuery({
    queryKey: platformKeys.tenantOptions(params),
    queryFn: ({ signal }) => getPlatformTenantOptions(params, signal),
    ...options,
  });
}

/**
 * Handles platform tenant detail query options.
 */
export const platformTenantDetailQueryOptions = (id: string) =>
  queryOptions({
    queryKey: platformKeys.tenantDetail(id),
    queryFn: ({ signal }) => getPlatformTenant(id, signal),
    enabled: Boolean(id),
  });

/**
 * React hook for platform tenant.
 */
export function usePlatformTenant(id: string) {
  return useQuery(platformTenantDetailQueryOptions(id));
}

/**
 * Handles platform tenant members query options.
 */
export const platformTenantMembersQueryOptions = (tenantId: string) =>
  queryOptions({
    queryKey: platformKeys.tenantMembers(tenantId),
    queryFn: ({ signal }) => getTenantMembers(tenantId, signal),
    enabled: Boolean(tenantId),
  });

/**
 * React hook for platform tenant members.
 */
export function usePlatformTenantMembers(tenantId: string) {
  return useQuery(platformTenantMembersQueryOptions(tenantId));
}

/**
 * React hook for active platform tenant member dropdown options.
 */
export function usePlatformTenantMemberOptions(tenantId: string, search?: string) {
  return useQuery({
    queryKey: platformKeys.tenantMemberOptions(tenantId, search),
    queryFn: ({ signal }) => getPlatformTenantMemberOptions(tenantId, search, signal),
    enabled: Boolean(tenantId),
  });
}

/** React hook for provision tenant. */
export function useProvisionTenant() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: ProvisionTenantInput) => provisionTenant(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: platformKeys.tenants() });
    },
  });
}

/**
 * React hook for update platform tenant.
 */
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

/** React hook for suspend tenant. */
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

/** React hook for activate tenant. */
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

/** React hook for close tenant. */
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

/** React hook for retry tenant provisioning. */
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

/**
 * React hook for update platform tenant subscription.
 */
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

/**
 * Handles tenant db health query options.
 */
export const tenantDbHealthQueryOptions = (tenantId: string) =>
  queryOptions({
    queryKey: platformKeys.tenantDbHealth(tenantId),
    queryFn: ({ signal }) => getTenantDatabaseHealth(tenantId, signal),
    staleTime: 10_000,
  });

/**
 * React hook for tenant db health.
 */
export function useTenantDbHealth(tenantId: string, enabled = false) {
  return useQuery({
    ...tenantDbHealthQueryOptions(tenantId),
    enabled: Boolean(tenantId) && enabled,
  });
}

/**
 * React hook for migrate tenant database.
 */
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

/**
 * React hook for rollback tenant database.
 */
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

/**
 * Handles tenant databases query options.
 */
export const tenantDatabasesQueryOptions = (params?: ListTenantDatabasesQuery) =>
  queryOptions({
    queryKey: platformKeys.databaseOperationsList(params),
    queryFn: ({ signal }) => getTenantDatabases(params, signal),
  });

/**
 * React hook for tenant databases.
 */
export function useTenantDatabases(params?: ListTenantDatabasesQuery) {
  return useQuery(tenantDatabasesQueryOptions(params));
}

/** React hook for execute tenant database operation. */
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

/**
 * React hook for tenant db operation.
 */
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

/**
 * React hook for tenant db operations.
 */
export function useTenantDbOperations(tenantId?: string | null) {
  return useQuery({
    queryKey: tenantId ? platformKeys.tenantDbOperations(tenantId) : ["platform", "ops-null"],
    queryFn: ({ signal }) => (tenantId ? getTenantDbOperations(tenantId, signal) : []),
    enabled: Boolean(tenantId),
    refetchInterval: 5000,
  });
}

/** React hook for approve tenant db operation. */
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

/** React hook for cancel tenant db operation. */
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

/**
 * React hook for check staff email.
 */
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

/**
 * React hook for platform policies.
 */
export function usePlatformPolicies(filters?: ListPoliciesFilter) {
  return useQuery({
    queryKey: platformPoliciesKeys.list(filters),
    queryFn: ({ signal }) => getPlatformPolicies(filters, signal),
    staleTime: 30 * 1000,
  });
}

/**
 * React hook for platform policy.
 */
export function usePlatformPolicy(policyId: string) {
  return useQuery({
    queryKey: platformPoliciesKeys.detail(policyId),
    queryFn: ({ signal }) => getPlatformPolicy(policyId, signal),
    enabled: Boolean(policyId),
  });
}

/** React hook for create platform policy. */
export function useCreatePlatformPolicy() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreatePolicyInput) => createPlatformPolicy(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: platformPoliciesKeys.all });
    },
  });
}

/** React hook for update platform policy. */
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

/** React hook for delete platform policy. */
export function useDeletePlatformPolicy() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (policyId: string) => deletePlatformPolicy(policyId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: platformPoliciesKeys.all });
    },
  });
}

/** React hook for attach platform policy to role. */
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

/** React hook for detach platform policy from role. */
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

/**
 * React hook for platform role policies.
 */
export function usePlatformRolePolicies(roleId: string) {
  return useQuery({
    queryKey: platformPoliciesKeys.rolePolicies(roleId),
    queryFn: ({ signal }) => getPlatformRolePolicies(roleId, signal),
    enabled: Boolean(roleId),
  });
}

export function usePlatformPolicyRegistry() {
  return useQuery({
    queryKey: ["platform", "policy-registry"],
    queryFn: ({ signal }) => getPlatformPolicyRegistry(signal),
    staleTime: 300_000,
  });
}

/** React mutation hook for platform PBAC policy dry-run evaluation. */
export function usePlatformDryRunEvaluation() {
  return useMutation({
    mutationFn: (input: EvaluatePolicyInput) => evaluatePlatformPolicyDryRun(input),
  });
}

// ==========================================
// Platform Geo Reference Data Hooks
// ==========================================

const GEO_STALE_TIME = 1000 * 60 * 60 * 24;

export function usePlatformGeoEntities(params?: ListPlatformGeoQuery) {
  return useQuery({
    queryKey: platformKeys.geoList(params),
    queryFn: ({ signal }) => getPlatformGeoEntities(params, signal),
    staleTime: 60_000,
  });
}

export function usePlatformGeoSources() {
  return useQuery({
    queryKey: platformKeys.geoSources(),
    queryFn: ({ signal }) => getPlatformGeoSources(signal),
    staleTime: GEO_STALE_TIME,
  });
}

export function usePlatformGeoCountries() {
  return useQuery({
    queryKey: platformKeys.geoCountries(),
    queryFn: ({ signal }) => getPlatformGeoCountries(signal),
    staleTime: GEO_STALE_TIME,
  });
}

export function usePlatformGeoStates() {
  return useQuery({
    queryKey: platformKeys.geoStates(),
    queryFn: ({ signal }) => getPlatformGeoStates(signal),
    staleTime: GEO_STALE_TIME,
  });
}

export function usePlatformGeoChildren(
  parentId?: number | null,
  level?: number | null,
  options?: { enabled?: boolean },
) {
  return useQuery({
    queryKey: platformKeys.geoChildren(parentId, level),
    queryFn: ({ signal }) => {
      if (!parentId || !level) return Promise.resolve([]);
      return getPlatformGeoChildren(parentId, level, signal);
    },
    enabled: Boolean(parentId && level && (options?.enabled ?? true)),
    staleTime: GEO_STALE_TIME,
  });
}

export function usePlatformGeoPin(pin?: string) {
  const normalized = pin?.trim() ?? "";
  const isValid = /^[1-9]\d{5}$/.test(normalized);
  return useQuery({
    queryKey: platformKeys.geoPin(normalized),
    queryFn: ({ signal }) => lookupPlatformGeoPin(normalized, signal),
    enabled: isValid,
    staleTime: GEO_STALE_TIME,
    retry: false,
  });
}
