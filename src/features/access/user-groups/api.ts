import { api } from "@/lib/api/http";
import { buildQueryString } from "@/lib/utils";

import type { CreateGroupValues, UpdateGroupValues } from "./schemas";
import type {
  GroupContributedPermissions,
  GroupFilters,
  GroupPoliciesResult,
  GroupRole,
  PaginatedResult,
  PlatformGroupMember,
  TenantGroupMember,
  UserGroup,
} from "./types";

function buildQuery(filters?: GroupFilters): string {
  return buildQueryString(filters, { excludeValues: ["all"] });
}

function normalizePaginatedResult<T>(raw: unknown, defaultLimit = 20): PaginatedResult<T> {
  if (Array.isArray(raw)) {
    return {
      items: raw as T[],
      total: raw.length,
      page: 1,
      limit: raw.length || defaultLimit,
    };
  }
  const obj = raw as Partial<PaginatedResult<T>> | undefined;
  const items = Array.isArray(obj?.items) ? obj.items : [];
  return {
    items,
    total: typeof obj?.total === "number" ? obj.total : items.length,
    page: obj?.page ?? 1,
    limit: obj?.limit ?? defaultLimit,
    ...(obj?.summary ? { summary: obj.summary } : {}),
  };
}

// ============================================================================
// TENANT API FUNCTIONS
// ============================================================================

/**
 * Retrieves tenant groups.
 */
export async function getTenantGroups(
  filters?: GroupFilters,
  signal?: AbortSignal,
): Promise<PaginatedResult<UserGroup>> {
  const data = await api.get<unknown>(`/groups${buildQuery(filters)}`, { signal });
  return normalizePaginatedResult<UserGroup>(data, filters?.limit);
}

/**
 * Retrieves tenant group.
 */
export async function getTenantGroup(groupId: string, signal?: AbortSignal): Promise<UserGroup> {
  return api.get<UserGroup>(`/groups/${groupId}`, { signal });
}

/**
 * Creates tenant group.
 */
export async function createTenantGroup(input: CreateGroupValues): Promise<UserGroup> {
  const payload = {
    name: input.name,
    slug: input.slug && input.slug.length > 0 ? input.slug : undefined,
    description: input.description && input.description.length > 0 ? input.description : undefined,
  };
  return api.post<UserGroup>("/groups", payload);
}

/**
 * Updates tenant group.
 */
export async function updateTenantGroup(
  groupId: string,
  input: UpdateGroupValues,
): Promise<UserGroup> {
  const payload = {
    name: input.name,
    slug: input.slug && input.slug.length > 0 ? input.slug : undefined,
    description: input.description && input.description.length > 0 ? input.description : undefined,
    status: input.status,
  };
  return api.patch<UserGroup>(`/groups/${groupId}`, payload);
}

/**
 * Handles archive tenant group.
 */
export async function archiveTenantGroup(groupId: string): Promise<UserGroup> {
  return api.delete<UserGroup>(`/groups/${groupId}`);
}

/**
 * Permanently deletes a tenant group.
 */
export async function deleteTenantGroupPermanent(groupId: string): Promise<UserGroup> {
  return api.delete<UserGroup>(`/groups/${groupId}/permanent`);
}

/**
 * Retrieves tenant group members.
 */
export async function getTenantGroupMembers(
  groupId: string,
  params?: { page?: number; limit?: number },
  signal?: AbortSignal,
): Promise<PaginatedResult<TenantGroupMember>> {
  const queryStr = buildQueryString(params);
  const data = await api.get<unknown>(`/groups/${groupId}/members${queryStr}`, { signal });
  return normalizePaginatedResult<TenantGroupMember>(data, params?.limit);
}

/**
 * Adds tenant group members.
 */
export async function addTenantGroupMembers(
  groupId: string,
  userIds: string[],
): Promise<{ addedCount: number; skippedCount: number }> {
  return api.post<{ addedCount: number; skippedCount: number }>(`/groups/${groupId}/members`, {
    userIds,
  });
}

/**
 * Removes tenant group member.
 */
export async function removeTenantGroupMember(
  groupId: string,
  userId: string,
): Promise<{ success: boolean }> {
  return api.delete<{ success: boolean }>(`/groups/${groupId}/members/${userId}`);
}

/**
 * Retrieves tenant group roles.
 */
export async function getTenantGroupRoles(
  groupId: string,
  signal?: AbortSignal,
): Promise<GroupRole[]> {
  return api.get<GroupRole[]>(`/groups/${groupId}/roles`, { signal });
}

/**
 * Handles bind tenant group role.
 */
export async function bindTenantGroupRole(
  groupId: string,
  input: { roleId?: string; roleIds?: string[]; reason?: string },
): Promise<{
  success: boolean;
  groupId: string;
  roleId?: string;
  roleName?: string;
  roles?: Array<{ id: string; name: string }>;
}> {
  return api.post(`/groups/${groupId}/roles`, input);
}

/**
 * Handles unbind tenant group role.
 */
export async function unbindTenantGroupRole(
  groupId: string,
  roleId: string,
): Promise<{ success: boolean }> {
  return api.delete(`/groups/${groupId}/roles/${roleId}`);
}

/**
 * Retrieves tenant group permissions.
 */
export async function getTenantGroupPermissions(
  groupId: string,
  signal?: AbortSignal,
): Promise<GroupContributedPermissions> {
  return api.get<GroupContributedPermissions>(`/groups/${groupId}/permissions`, { signal });
}

/**
 * Retrieves tenant group policies.
 */
export async function getTenantGroupPolicies(
  groupId: string,
  signal?: AbortSignal,
): Promise<GroupPoliciesResult> {
  return api.get<GroupPoliciesResult>(`/groups/${groupId}/policies`, { signal });
}

/**
 * Handles bind tenant group policy.
 */
export async function bindTenantGroupPolicy(
  groupId: string,
  input: { policyIds: string[]; reason?: string },
): Promise<{
  success: boolean;
  groupId: string;
  policies: Array<{ id: string; name: string }>;
}> {
  return api.post(`/groups/${groupId}/policies`, input);
}

/**
 * Handles unbind tenant group policy.
 */
export async function unbindTenantGroupPolicy(
  groupId: string,
  policyId: string,
): Promise<{ success: boolean }> {
  return api.delete(`/groups/${groupId}/policies/${policyId}`);
}

// ============================================================================
// PLATFORM API FUNCTIONS
// ============================================================================

/**
 * Retrieves platform groups.
 */
export async function getPlatformGroups(
  filters?: GroupFilters,
  signal?: AbortSignal,
): Promise<PaginatedResult<UserGroup>> {
  const data = await api.get<unknown>(`/platform/groups${buildQuery(filters)}`, { signal });
  return normalizePaginatedResult<UserGroup>(data, filters?.limit);
}

/**
 * Retrieves platform group.
 */
export async function getPlatformGroup(groupId: string, signal?: AbortSignal): Promise<UserGroup> {
  return api.get<UserGroup>(`/platform/groups/${groupId}`, { signal });
}

/**
 * Creates platform group.
 */
export async function createPlatformGroup(input: CreateGroupValues): Promise<UserGroup> {
  const payload = {
    name: input.name,
    slug: input.slug && input.slug.length > 0 ? input.slug : undefined,
    description: input.description && input.description.length > 0 ? input.description : undefined,
  };
  return api.post<UserGroup>("/platform/groups", payload);
}

/**
 * Updates platform group.
 */
export async function updatePlatformGroup(
  groupId: string,
  input: UpdateGroupValues,
): Promise<UserGroup> {
  const payload = {
    name: input.name,
    slug: input.slug && input.slug.length > 0 ? input.slug : undefined,
    description: input.description && input.description.length > 0 ? input.description : undefined,
    status: input.status,
  };
  return api.patch<UserGroup>(`/platform/groups/${groupId}`, payload);
}

/**
 * Handles archive platform group.
 */
export async function archivePlatformGroup(groupId: string): Promise<UserGroup> {
  return api.delete<UserGroup>(`/platform/groups/${groupId}`);
}

/**
 * Permanently deletes a platform group.
 */
export async function deletePlatformGroupPermanent(groupId: string): Promise<UserGroup> {
  return api.delete<UserGroup>(`/platform/groups/${groupId}/permanent`);
}

/**
 * Retrieves platform group members.
 */
export async function getPlatformGroupMembers(
  groupId: string,
  params?: { page?: number; limit?: number },
  signal?: AbortSignal,
): Promise<PaginatedResult<PlatformGroupMember>> {
  const queryStr = buildQueryString(params);
  const data = await api.get<unknown>(`/platform/groups/${groupId}/members${queryStr}`, { signal });
  return normalizePaginatedResult<PlatformGroupMember>(data, params?.limit);
}

/**
 * Adds platform group members.
 */
export async function addPlatformGroupMembers(
  groupId: string,
  staffIds: string[],
): Promise<{ addedCount: number; skippedCount: number }> {
  return api.post<{ addedCount: number; skippedCount: number }>(
    `/platform/groups/${groupId}/members`,
    {
      staffIds,
    },
  );
}

/**
 * Removes platform group member.
 */
export async function removePlatformGroupMember(
  groupId: string,
  staffId: string,
): Promise<{ success: boolean }> {
  return api.delete<{ success: boolean }>(`/platform/groups/${groupId}/members/${staffId}`);
}

/**
 * Retrieves platform group roles.
 */
export async function getPlatformGroupRoles(
  groupId: string,
  signal?: AbortSignal,
): Promise<GroupRole[]> {
  return api.get<GroupRole[]>(`/platform/groups/${groupId}/roles`, { signal });
}

/**
 * Handles bind platform group role.
 */
export async function bindPlatformGroupRole(
  groupId: string,
  input: { roleIds: string[]; reason?: string },
): Promise<{
  success: boolean;
  groupId: string;
  roleId?: string;
  roleName?: string;
  roles?: Array<{ id: string; name: string }>;
}> {
  return api.post(`/platform/groups/${groupId}/roles`, input);
}

/**
 * Handles unbind platform group role.
 */
export async function unbindPlatformGroupRole(
  groupId: string,
  roleId: string,
): Promise<{ success: boolean }> {
  return api.delete(`/platform/groups/${groupId}/roles/${roleId}`);
}

/**
 * Retrieves platform group permissions.
 */
export async function getPlatformGroupPermissions(
  groupId: string,
  signal?: AbortSignal,
): Promise<GroupContributedPermissions> {
  return api.get<GroupContributedPermissions>(`/platform/groups/${groupId}/permissions`, {
    signal,
  });
}

/**
 * Retrieves platform group policies.
 */
export async function getPlatformGroupPolicies(
  groupId: string,
  signal?: AbortSignal,
): Promise<GroupPoliciesResult> {
  return api.get<GroupPoliciesResult>(`/platform/groups/${groupId}/policies`, { signal });
}

/**
 * Handles bind platform group policy.
 */
export async function bindPlatformGroupPolicy(
  groupId: string,
  input: { policyIds: string[]; reason?: string },
): Promise<{
  success: boolean;
  groupId: string;
  policies: Array<{ id: string; name: string }>;
}> {
  return api.post(`/platform/groups/${groupId}/policies`, input);
}

/**
 * Handles unbind platform group policy.
 */
export async function unbindPlatformGroupPolicy(
  groupId: string,
  policyId: string,
): Promise<{ success: boolean }> {
  return api.delete(`/platform/groups/${groupId}/policies/${policyId}`);
}
