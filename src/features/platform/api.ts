import { z } from "zod";

import type { CompleteStaffPasswordResetInput } from "@/config/platform-auth";
import type {
  CreatePolicyInput,
  EvaluatePolicyInput,
  EvaluationResult,
  ListPoliciesFilter,
  Policy,
  PolicyRegistry,
  UpdatePolicyInput,
} from "@/features/access/policies";
import { api, platformAuthApi } from "@/lib/api/http";
import { safeNextPath } from "@/lib/auth/paths";
import { buildQueryString } from "@/lib/utils";

import type {
  ChangePlatformPasswordInput,
  CreatePlatformRoleInput,
  CreateStaffInput,
  ExecuteTenantDatabaseOperationInput,
  InviteStaffInput,
  ListPlatformGeoQuery,
  ListTenantDatabasesQuery,
  PlatformAuditLog,
  PlatformGeoListResponse,
  PlatformGeoOption,
  PlatformGeoPinDetails,
  PlatformLoginInput,
  PlatformPermission,
  PlatformRole,
  PlatformSupportSession,
  PlatformTenant,
  PlatformTenantDetail,
  PlatformTenantMember,
  PlatformTenantOption,
  PlatformUser,
  ProvisionTenantInput,
  StaffAuthProfile,
  StaffMember,
  StaffPasswordResetRequest,
  StartSupportSessionInput,
  StartSupportSessionResponse,
  TenantDatabaseItem,
  TenantDbOperation,
  UpdatePlatformProfileInput,
  UpdatePlatformRoleInput,
  UpdatePlatformTenantInput,
  UpdatePlatformTenantSubscriptionInput,
  UpdateStaffInput,
} from "./schemas";
import { platformSummarySchema } from "./summary-schema";

export async function getPlatformSummary(signal?: AbortSignal) {
  return platformSummarySchema.parse(
    await api.get<unknown>("/platform/metrics/summary", { signal }),
  );
}

/**
 * Redeem an emailed, single-use staff recovery token and set a new password.
 * @param input Recovery token and validated new password.
 * @returns The password-reset confirmation message.
 * @throws ApiError if the link is invalid, expired, consumed, or the request fails.
 */
export async function completeStaffPasswordReset(
  input: CompleteStaffPasswordResetInput,
): Promise<{ message: string }> {
  return platformAuthApi.post<{ message: string }>("/password-reset/complete", input);
}

/**
 * Handles enter support workspace.
 */
export async function enterSupportWorkspace(sessionId: string): Promise<string> {
  const response = await fetch("/api/platform/support-session/enter", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ sessionId }),
  });
  if (!response.ok) throw new Error("Could not enter this support session");
  const data = z.object({ redirectUrl: z.string() }).parse(await response.json());
  const destination = safeNextPath(data.redirectUrl, "");
  if (!destination) throw new Error("Invalid support session destination");
  return destination;
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
}

// ==========================================
// 1. Staff Management
// ==========================================

/**
 * Retrieves staff members.
 */
export async function getStaffMembers(
  params?: { page?: number; limit?: number; status?: string; roleId?: string },
  signal?: AbortSignal,
): Promise<PaginatedResult<StaffMember>> {
  const qs = buildQueryString(params);
  return api.get<PaginatedResult<StaffMember>>(`/platform/staff${qs}`, { signal });
}

/**
 * Retrieves staff member.
 */
export async function getStaffMember(id: string, signal?: AbortSignal): Promise<StaffMember> {
  return api.get<StaffMember>(`/platform/staff/${id}`, { signal });
}

/**
 * Checks staff email.
 */
export async function checkStaffEmail(
  email: string,
  signal?: AbortSignal,
): Promise<{ email: string; available: boolean }> {
  return api.get<{ email: string; available: boolean }>(
    `/platform/staff/check-email?email=${encodeURIComponent(email)}`,
    { signal },
  );
}

/**
 * Creates staff member.
 */
export async function createStaffMember(input: CreateStaffInput): Promise<StaffMember> {
  return api.post<StaffMember>("/platform/staff", input);
}

/**
 * Invites staff member.
 */
export async function inviteStaffMember(input: InviteStaffInput): Promise<{
  staff: StaffMember;
  inviteToken?: string;
  inviteUrl?: string;
}> {
  return api.post<{
    staff: StaffMember;
    inviteToken?: string;
    inviteUrl?: string;
  }>("/platform/staff/invite", input);
}

/**
 * Handles resend staff invite.
 */
export async function resendStaffInvite(
  id: string,
): Promise<{ success: boolean; inviteToken?: string; inviteUrl?: string }> {
  return api.post<{ success: boolean; inviteToken?: string; inviteUrl?: string }>(
    `/platform/staff/${id}/resend-invite`,
  );
}

/**
 * Revokes staff invite.
 */
export async function revokeStaffInvite(id: string): Promise<{ success: boolean }> {
  return api.post<{ success: boolean }>(`/platform/staff/${id}/revoke-invite`);
}

/**
 * Accepts staff invite.
 */
export async function acceptStaffInvite(input: {
  token: string;
  password: string;
  displayName?: string;
}): Promise<{ success: boolean; staff: StaffMember; token?: string }> {
  return api.post<{ success: boolean; staff: StaffMember; token?: string }>(
    "/platform/staff/invite/accept",
    input,
  );
}

/**
 * Updates staff member.
 */
export async function updateStaffMember(id: string, input: UpdateStaffInput): Promise<StaffMember> {
  return api.patch<StaffMember>(`/platform/staff/${id}`, input);
}

/**
 * Handles suspend staff member.
 */
export async function suspendStaffMember(
  id: string,
  reason?: string,
): Promise<{ success: boolean; message: string }> {
  return api.post<{ success: boolean; message: string }>(`/platform/staff/${id}/suspend`, {
    reason,
  });
}

// ==========================================
// 1b. Customer Users Management (Platform)
// ==========================================

/**
 * Retrieves platform users.
 */
export async function getPlatformUsers(
  params?: { page?: number; limit?: number; status?: string; search?: string },
  signal?: AbortSignal,
): Promise<PaginatedResult<PlatformUser>> {
  const qs = buildQueryString(params);
  return api.get<PaginatedResult<PlatformUser>>(`/platform/users${qs}`, { signal });
}

/**
 * Retrieves platform user.
 */
export async function getPlatformUser(id: string, signal?: AbortSignal): Promise<PlatformUser> {
  return api.get<PlatformUser>(`/platform/users/${id}`, { signal });
}

/**
 * Updates platform user status.
 */
export async function updatePlatformUserStatus(
  userId: string,
  status: "PENDING_VERIFICATION" | "ACTIVE" | "SUSPENDED" | "DEACTIVATED",
): Promise<PlatformUser> {
  return api.patch<PlatformUser>(`/platform/users/${userId}/status`, { status });
}

export interface PlatformUserActivationLinkResult {
  userId: string;
  email: string;
  magicLinkUrl: string;
  expiresInMinutes: number;
  emailQueued: boolean;
}

/**
 * Generates a single-use magic activation link for an individual user.
 */
export async function generatePlatformUserActivationLink(
  userId: string,
  sendEmail = false,
): Promise<PlatformUserActivationLinkResult> {
  return api.post<PlatformUserActivationLinkResult>(`/platform/users/${userId}/activation-link`, {
    sendEmail,
  });
}

/**
 * Handles activate staff member.
 */
export async function activateStaffMember(
  id: string,
): Promise<{ success: boolean; message: string }> {
  return api.post<{ success: boolean; message: string }>(`/platform/staff/${id}/activate`);
}

/**
 * Resets staff member password.
 */
export async function resetStaffMemberPassword(
  id: string,
  input: StaffPasswordResetRequest,
): Promise<{ message: string }> {
  return api.post<{ message: string }>(`/platform/staff/${id}/reset-password`, input);
}

// ==========================================
// 2. Platform Roles & Permissions
// ==========================================

/**
 * Retrieves platform roles.
 */
export async function getPlatformRoles(signal?: AbortSignal): Promise<PlatformRole[]> {
  return api.get<PlatformRole[]>("/platform/roles", { signal });
}

/**
 * Retrieves platform role.
 */
export async function getPlatformRole(id: string, signal?: AbortSignal): Promise<PlatformRole> {
  return api.get<PlatformRole>(`/platform/roles/${id}`, { signal });
}

/**
 * Creates platform role.
 */
export async function createPlatformRole(input: CreatePlatformRoleInput): Promise<PlatformRole> {
  return api.post<PlatformRole>("/platform/roles", input);
}

/**
 * Updates platform role.
 */
export async function updatePlatformRole(
  id: string,
  input: UpdatePlatformRoleInput,
): Promise<PlatformRole> {
  return api.patch<PlatformRole>(`/platform/roles/${id}`, input);
}

/**
 * Deletes a non-system platform role.
 */
export async function deletePlatformRole(id: string): Promise<void> {
  await api.delete(`/platform/roles/${id}`);
}

/**
 * Retrieves platform permissions.
 */
export async function getPlatformPermissions(signal?: AbortSignal): Promise<PlatformPermission[]> {
  return api.get<PlatformPermission[]>("/platform/permissions", { signal });
}

// ==========================================
// 3. Audited Support Sessions
// ==========================================

/**
 * Retrieves support sessions.
 */
export async function getSupportSessions(
  params?: { page?: number; limit?: number },
  signal?: AbortSignal,
): Promise<PaginatedResult<PlatformSupportSession>> {
  const qs = buildQueryString(params);
  return api.get<PaginatedResult<PlatformSupportSession>>(`/platform/support-sessions${qs}`, {
    signal,
  });
}

/**
 * Starts support session.
 */
export async function startSupportSession(
  input: StartSupportSessionInput,
): Promise<StartSupportSessionResponse> {
  return api.post<StartSupportSessionResponse>(
    `/platform/tenants/${input.tenantId}/support-sessions`,
    {
      mode: input?.mode ?? (input?.targetUserId ? "AS_MEMBER" : "TENANT_SCOPED"),
      scope: input?.scope ?? "READ_ONLY",
      approvalId: input?.approvalId,
      targetMemberId: input?.targetMemberId,
      reason: input.reason,
      durationMinutes: input.durationMinutes,
      targetUserId: input?.targetUserId ? input.targetUserId.trim() : undefined,
      ticketRef: input?.ticketRef ? input.ticketRef.trim() : undefined,
    },
  );
}

/**
 * Retrieves tenant members.
 */
export async function getTenantMembers(
  tenantId: string,
  signal?: AbortSignal,
): Promise<PlatformTenantMember[]> {
  return api.get<PlatformTenantMember[]>(`/platform/tenants/${tenantId}/members`, { signal });
}

/**
 * Retrieves lightweight active workspace member options for platform dropdowns.
 */
export async function getPlatformTenantMemberOptions(
  tenantId: string,
  search?: string,
  signal?: AbortSignal,
): Promise<PlatformTenantMember[]> {
  const qs = buildQueryString(search ? { search } : undefined);
  return api.get<PlatformTenantMember[]>(`/platform/options/tenants/${tenantId}/members${qs}`, {
    signal,
  });
}

/**
 * Handles end support session.
 */
export async function endSupportSession(
  sessionId: string,
  outcome?: string,
): Promise<PlatformSupportSession> {
  return api.post<PlatformSupportSession>(`/platform/support-sessions/${sessionId}/end`, {
    outcome,
  });
}

// ==========================================
// 4. Platform Audit Trail
// ==========================================

/**
 * Retrieves platform audit logs.
 */
export interface PlatformAuditQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  actorStaffId?: string;
  action?: string;
  targetType?: string;
  targetId?: string;
  tenantId?: string;
  startDate?: string;
  endDate?: string;
}

export async function getPlatformAuditLogs(
  params?: PlatformAuditQueryParams,
  signal?: AbortSignal,
): Promise<PaginatedResult<PlatformAuditLog>> {
  const qs = buildQueryString(params);
  return api.get<PaginatedResult<PlatformAuditLog>>(`/platform/audit-logs${qs}`, {
    signal,
  });
}

export interface PlatformAuditVerifyResult {
  verified: boolean;
  totalChecked: number;
  brokenAtId?: string;
  error?: string;
}

/**
 * Verifies the cryptographic SHA-256 hash chain over platform audit logs.
 */
export async function verifyPlatformAuditChain(): Promise<PlatformAuditVerifyResult> {
  return api.get<PlatformAuditVerifyResult>("/platform/audit-logs/verify");
}

/**
 * Exports filtered platform audit logs as CSV.
 */
export async function exportPlatformAuditLogs(params?: PlatformAuditQueryParams): Promise<Blob> {
  const qs = buildQueryString(params);
  const response = await fetch(`/api/proxy/platform/audit-logs/export${qs}`, {
    method: "GET",
    headers: { Accept: "text/csv" },
  });
  if (!response.ok) {
    throw new Error(`Export failed with status ${response.status}`);
  }
  return response.blob();
}

// ==========================================
// 5. Staff Authentication
// ==========================================

export type PlatformLoginResult =
  | { enrollmentRequired: true; twoFactorRequired?: false; staff?: never; token?: never }
  | { token: string; staff: StaffAuthProfile; twoFactorRequired?: false }
  | {
      token?: never;
      staff?: never;
      twoFactorRequired: true;
      challengeToken: string;
      method: "totp";
    };

/**
 * Handles login platform staff.
 */
export async function loginPlatformStaff(
  credentials: PlatformLoginInput,
): Promise<PlatformLoginResult> {
  return platformAuthApi.post<PlatformLoginResult>("/login", credentials);
}

/**
 * Prepare authenticator enrollment using the restricted enrollment HttpOnly session cookie.
 * @returns The manual setup secret and authenticator URI.
 * @throws ApiError if the enrollment session is missing, expired, or the request fails.
 */
export const setupStaffEnrollment = () =>
  platformAuthApi.post<{ secret: string; otpauthUri: string }>("/enroll/setup");
/**
 * Finish authenticator enrollment using the restricted enrollment HttpOnly session cookie.
 * @param input Fresh six-digit authenticator code for the prepared secret.
 * @returns Single-use recovery codes to store before signing in again.
 * @throws ApiError if the code or enrollment session is invalid, or the request fails.
 */
export const enableStaffEnrollment = (input: { code: string }) =>
  platformAuthApi.post<{ recoveryCodes: string[] }>("/enroll/enable", input);

/**
 * Verifies platform two factor.
 */
export async function verifyPlatformTwoFactor(input: {
  challengeToken: string;
  code: string;
}): Promise<{ token?: string; staff: StaffAuthProfile }> {
  return platformAuthApi.post<{ token?: string; staff: StaffAuthProfile }>("/2fa/verify", input);
}

/** Handles setup platform two factor. */
export async function setupPlatformTwoFactor(): Promise<{
  secret: string;
  otpauthUri: string;
}> {
  return api.post<{ secret: string; otpauthUri: string }>("/platform/auth/2fa/setup");
}

/**
 * Enables platform two factor.
 */
export async function enablePlatformTwoFactor(input: {
  code: string;
}): Promise<{ message: string; recoveryCodes: string[] }> {
  return api.post<{ message: string; recoveryCodes: string[] }>("/platform/auth/2fa/enable", input);
}

/**
 * Disables platform two factor.
 */
export async function disablePlatformTwoFactor(input: {
  password: string;
  code: string;
}): Promise<{ message: string }> {
  return api.post<{ message: string }>("/platform/auth/2fa/disable", input);
}

/**
 * Retrieves platform two factor status.
 */
export async function getPlatformTwoFactorStatus(
  signal?: AbortSignal,
): Promise<{ enabled: boolean; enabledAt: string | null }> {
  return api.get<{ enabled: boolean; enabledAt: string | null }>("/platform/auth/2fa/status", {
    signal,
  });
}

/**
 * Retrieves platform me.
 */
export async function getPlatformMe(signal?: AbortSignal): Promise<StaffAuthProfile> {
  return api.get<StaffAuthProfile>("/platform/auth/me", { signal });
}

/**
 * Updates platform me.
 */
export async function updatePlatformMe(
  input: UpdatePlatformProfileInput,
): Promise<StaffAuthProfile> {
  return api.patch<StaffAuthProfile>("/platform/auth/me", input);
}

/**
 * Handles change platform password.
 */
export async function changePlatformPassword(
  input: Omit<ChangePlatformPasswordInput, "confirmPassword">,
): Promise<{ message: string }> {
  return api.post<{ message: string }>("/platform/auth/change-password", input);
}

/** Handles logout platform staff. */
export async function logoutPlatformStaff(): Promise<void> {
  const { unsubscribeBrowserPushOnLogout } = await import("@/features/notifications");
  await unsubscribeBrowserPushOnLogout("platform");
  return platformAuthApi.post<void>("/logout");
}

// ==========================================
// 6. Platform Tenant Oversight & Provisioning
// ==========================================

/**
 * Retrieves platform tenants.
 */
export async function getPlatformTenants(
  params?: {
    page?: number;
    limit?: number;
    search?: string;
    status?: string;
    plan?: string;
    databaseMode?: string;
  },
  signal?: AbortSignal,
): Promise<PaginatedResult<PlatformTenant>> {
  const qs = buildQueryString(params);
  return api.get<PaginatedResult<PlatformTenant>>(`/platform/tenants${qs}`, {
    signal,
  });
}

/**
 * Retrieves lightweight workspace options for platform dropdowns.
 */
export async function getPlatformTenantOptions(
  params?: { page?: number; limit?: number; search?: string },
  signal?: AbortSignal,
): Promise<PaginatedResult<PlatformTenantOption>> {
  const qs = buildQueryString(params);
  return api.get<PaginatedResult<PlatformTenantOption>>(`/platform/options/tenants${qs}`, {
    signal,
  });
}

/**
 * Retrieves platform tenant.
 */
export async function getPlatformTenant(
  id: string,
  signal?: AbortSignal,
): Promise<PlatformTenantDetail> {
  return api.get<PlatformTenantDetail>(`/platform/tenants/${id}`, { signal });
}

/**
 * Provisions tenant.
 */
export async function provisionTenant(input: ProvisionTenantInput): Promise<{
  tenant: PlatformTenant;
  owner: { id: string; email: string; name: string };
  inviteUrl: string;
  inviteToken: string;
}> {
  return api.post<{
    tenant: PlatformTenant;
    owner: { id: string; email: string; name: string };
    inviteUrl: string;
    inviteToken: string;
  }>("/platform/tenants", input);
}

/**
 * Updates platform tenant.
 */
export async function updatePlatformTenant(
  id: string,
  input: UpdatePlatformTenantInput,
): Promise<PlatformTenant> {
  return api.patch<PlatformTenant>(`/platform/tenants/${id}`, input);
}

/**
 * Handles suspend tenant.
 */
export async function suspendTenant(id: string, reason: string): Promise<PlatformTenant> {
  return api.post<PlatformTenant>(`/platform/tenants/${id}/suspend`, { reason });
}

/**
 * Handles activate tenant.
 */
export async function activateTenant(id: string, reason?: string): Promise<PlatformTenant> {
  return api.post<PlatformTenant>(`/platform/tenants/${id}/activate`, { reason });
}

/**
 * Handles retry tenant provisioning.
 */
export async function retryTenantProvisioning(
  id: string,
  reason?: string,
): Promise<{ tenant: PlatformTenant; inviteUrl?: string }> {
  return api.post<{ tenant: PlatformTenant; inviteUrl?: string }>(
    `/platform/tenants/${id}/retry-provisioning`,
    { reason },
  );
}

/**
 * Closes tenant.
 */
export async function closeTenant(id: string, reason: string): Promise<PlatformTenant> {
  return api.post<PlatformTenant>(`/platform/tenants/${id}/close`, { reason });
}

/**
 * Retrieves platform tenant subscription.
 */
export async function getPlatformTenantSubscription(
  tenantId: string,
  signal?: AbortSignal,
): Promise<Record<string, unknown>> {
  return api.get<Record<string, unknown>>(`/platform/tenants/${tenantId}/subscription`, { signal });
}

/**
 * Updates platform tenant subscription.
 */
export async function updatePlatformTenantSubscription(
  tenantId: string,
  input: UpdatePlatformTenantSubscriptionInput,
): Promise<Record<string, unknown>> {
  return api.put<Record<string, unknown>>(
    `/plans/platform/tenants/${tenantId}/subscription`,
    input,
  );
}

// ==========================================
// 7. Dedicated Database Lifecycle & Health
// ==========================================

export interface TenantDbHealth {
  healthy: boolean;
  databaseMode: string;
  databaseKey?: string;
  databaseName?: string;
  latencyMs: number;
  error?: string;
}

/**
 * Retrieves tenant database health.
 */
export async function getTenantDatabaseHealth(
  tenantId: string,
  signal?: AbortSignal,
): Promise<TenantDbHealth> {
  return api.get<TenantDbHealth>(`/platform/tenants/${tenantId}/database/health`, { signal });
}

export interface MigrateTenantDatabaseInput {
  customDatabaseName?: string;
  poolLimit?: number;
  connectionUrl?: string;
}

export interface MigrateTenantDatabaseResult {
  tenant: PlatformTenant;
  databaseName: string;
  databaseKey: string;
  recordsMigrated: Record<string, number>;
}

/**
 * Migrates tenant database.
 */
export async function migrateTenantDatabase(
  tenantId: string,
  input?: MigrateTenantDatabaseInput,
): Promise<MigrateTenantDatabaseResult> {
  return api.post<MigrateTenantDatabaseResult>(
    `/platform/tenants/${tenantId}/database/migrate-to-dedicated`,
    input ?? {},
  );
}

export interface RollbackTenantDatabaseResult {
  tenant: PlatformTenant;
  previousDatabaseKey: string;
  rolledBackAt: string;
}

/**
 * Handles rollback tenant database.
 */
export async function rollbackTenantDatabase(
  tenantId: string,
): Promise<RollbackTenantDatabaseResult> {
  return api.post<RollbackTenantDatabaseResult>(
    `/platform/tenants/${tenantId}/database/rollback-to-shared`,
    {},
  );
}

/**
 * Retrieves tenant databases.
 */
export async function getTenantDatabases(
  params?: ListTenantDatabasesQuery,
  signal?: AbortSignal,
): Promise<PaginatedResult<TenantDatabaseItem>> {
  const qs = buildQueryString(params);
  return api.get<PaginatedResult<TenantDatabaseItem>>(`/platform/database-operations${qs}`, {
    signal,
  });
}

/**
 * Executes tenant database operation.
 */
export async function executeTenantDatabaseOperation(
  tenantId: string,
  input: ExecuteTenantDatabaseOperationInput,
): Promise<Record<string, unknown>> {
  return api.post<Record<string, unknown>>(
    `/platform/database-operations/${tenantId}/execute`,
    input,
  );
}

/**
 * Retrieves tenant db operation.
 */
export async function getTenantDbOperation(
  operationId: string,
  signal?: AbortSignal,
): Promise<TenantDbOperation> {
  return api.get<TenantDbOperation>(`/platform/database-operations/history/${operationId}`, {
    signal,
  });
}

/**
 * Retrieves tenant db operations.
 */
export async function getTenantDbOperations(
  tenantId: string,
  signal?: AbortSignal,
): Promise<TenantDbOperation[]> {
  return api.get<TenantDbOperation[]>(`/platform/tenants/${tenantId}/database-operations`, {
    signal,
  });
}

/**
 * Approves tenant db operation.
 */
export async function approveTenantDbOperation(
  operationId: string,
  reason: string,
): Promise<TenantDbOperation> {
  return api.post<TenantDbOperation>(
    `/platform/database-operations/history/${operationId}/approve`,
    {
      reason,
    },
  );
}

/**
 * Cancels tenant db operation.
 */
export async function cancelTenantDbOperation(operationId: string): Promise<TenantDbOperation> {
  return api.post<TenantDbOperation>(
    `/platform/database-operations/history/${operationId}/cancel`,
    {},
  );
}

// ==========================================
// 10. Platform PBAC Policies
// ==========================================

/**
 * Retrieves platform policies.
 */
export async function getPlatformPolicies(
  params?: ListPoliciesFilter,
  signal?: AbortSignal,
): Promise<PaginatedResult<Policy>> {
  const qs = buildQueryString(params);
  const res = await api.get<
    | Policy[]
    | {
        items?: Policy[];
        data?: Policy[];
        meta?: { total?: number; page?: number; limit?: number };
        total?: number;
        page?: number;
        limit?: number;
      }
  >(`/platform/policies${qs}`, { signal });
  if (Array.isArray(res)) {
    return { items: res, total: res.length, page: 1, limit: res.length || 20 };
  }
  if (res && Array.isArray(res.items)) {
    return {
      items: res.items,
      total: res.total ?? res.meta?.total ?? res.items.length,
      page: res.page ?? res.meta?.page ?? 1,
      limit: res.limit ?? res.meta?.limit ?? 20,
    };
  }
  if (res && Array.isArray(res.data)) {
    return {
      items: res.data,
      total: res.total ?? res.meta?.total ?? res.data.length,
      page: res.page ?? res.meta?.page ?? 1,
      limit: res.limit ?? res.meta?.limit ?? 20,
    };
  }
  return { items: [], total: 0, page: 1, limit: 20 };
}

/**
 * Retrieves platform policy.
 */
export async function getPlatformPolicy(policyId: string, signal?: AbortSignal): Promise<Policy> {
  return api.get<Policy>(`/platform/policies/${policyId}`, { signal });
}

/**
 * Creates platform policy.
 */
export async function createPlatformPolicy(input: CreatePolicyInput): Promise<Policy> {
  return api.post<Policy>("/platform/policies", input);
}

/**
 * Updates platform policy.
 */
export async function updatePlatformPolicy(
  policyId: string,
  input: UpdatePolicyInput,
): Promise<Policy> {
  return api.patch<Policy>(`/platform/policies/${policyId}`, input);
}

/**
 * Deletes platform policy.
 */
export async function deletePlatformPolicy(policyId: string): Promise<void> {
  await api.delete(`/platform/policies/${policyId}`);
}

/**
 * Attaches platform policy to role.
 */
export async function attachPlatformPolicyToRole(policyId: string, roleId: string): Promise<void> {
  await api.post(`/platform/policies/${policyId}/roles/${roleId}`, {});
}

/**
 * Detaches platform policy from role.
 */
export async function detachPlatformPolicyFromRole(
  policyId: string,
  roleId: string,
): Promise<void> {
  await api.delete(`/platform/policies/${policyId}/roles/${roleId}`);
}

/**
 * Retrieves platform role policies.
 */
export async function getPlatformRolePolicies(
  roleId: string,
  signal?: AbortSignal,
): Promise<Policy[]> {
  const res = await api.get<Policy[] | { data: Policy[] }>(`/platform/policies/roles/${roleId}`, {
    signal,
  });
  if (Array.isArray(res)) return res;
  if (res && "data" in res && Array.isArray(res.data)) return res.data;
  return [];
}

export async function getPlatformPolicyRegistry(
  signal?: AbortSignal,
): Promise<Pick<PolicyRegistry, "resources" | "operators">> {
  return api.get("/platform/policies/registry", { signal });
}

/** Runs a non-persisted dry-run evaluation of a platform access policy or condition tree. */
export async function evaluatePlatformPolicyDryRun(
  input: EvaluatePolicyInput,
): Promise<EvaluationResult> {
  return api.post<EvaluationResult>("/platform/policies/evaluate", input);
}

// ==========================================
// Geo Reference Data (Read-Only)
// ==========================================

export async function getPlatformGeoEntities(
  params?: ListPlatformGeoQuery,
  signal?: AbortSignal,
): Promise<PlatformGeoListResponse> {
  const qs = buildQueryString(params as Record<string, unknown>);
  return api.get<PlatformGeoListResponse>(`/platform/geo${qs}`, { signal });
}

export async function getPlatformGeoSources(signal?: AbortSignal): Promise<string[]> {
  return api.get<string[]>("/platform/geo/sources", { signal });
}

export async function getPlatformGeoCountries(signal?: AbortSignal): Promise<PlatformGeoOption[]> {
  return api.get<PlatformGeoOption[]>("/platform/geo/countries", { signal });
}

export async function getPlatformGeoStates(signal?: AbortSignal): Promise<PlatformGeoOption[]> {
  return api.get<PlatformGeoOption[]>("/platform/geo/states", { signal });
}

export async function getPlatformGeoChildren(
  parentId: number,
  level: number,
  signal?: AbortSignal,
): Promise<PlatformGeoOption[]> {
  const qs = buildQueryString({ parentId, level });
  return api.get<PlatformGeoOption[]>(`/platform/geo/children${qs}`, { signal });
}

export async function lookupPlatformGeoPin(
  pin: string,
  signal?: AbortSignal,
): Promise<PlatformGeoPinDetails> {
  return api.get<PlatformGeoPinDetails>(`/platform/geo/pincode/${encodeURIComponent(pin)}`, {
    signal,
  });
}
