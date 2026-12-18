"use client";

import {
  keepPreviousData,
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";

import { tenantKeys } from "@/features/tenants";

import * as api from "./api";
import { groupKeys } from "./keys";
import type { CreateGroupValues, UpdateGroupValues } from "./schemas";
import type { GroupFilters } from "./types";

function invalidateTenantAccess(queryClient: QueryClient, tenantId?: string) {
  if (!tenantId) return;
  return queryClient.invalidateQueries({
    queryKey: tenantKeys.all,
    predicate: (query) => {
      const context = query.state.data as { tenant?: { id?: string } } | undefined;
      return (
        query.queryKey[1] === "context" &&
        (query.queryKey[2] === tenantId || context?.tenant?.id === tenantId)
      );
    },
  });
}

// ============================================================================
// TENANT QUERIES & MUTATIONS
// ============================================================================

/**
 * Handles tenant groups query options.
 */
export const tenantGroupsQueryOptions = (tenantId?: string, filters?: GroupFilters) =>
  queryOptions({
    queryKey: groupKeys.tenantList(tenantId, filters),
    queryFn: ({ signal }) => api.getTenantGroups(filters, signal),
    enabled: Boolean(tenantId),
    placeholderData: keepPreviousData,
  });

/**
 * React hook for tenant groups.
 */
export function useTenantGroups(tenantId?: string, filters?: GroupFilters) {
  return useQuery(tenantGroupsQueryOptions(tenantId, filters));
}

/**
 * Handles tenant group detail query options.
 */
export const tenantGroupDetailQueryOptions = (tenantId?: string, groupId?: string) =>
  queryOptions({
    queryKey: groupKeys.tenantDetail(tenantId, groupId),
    queryFn: ({ signal }) => api.getTenantGroup(groupId!, signal),
    enabled: Boolean(tenantId && groupId),
  });

/**
 * React hook for tenant group.
 */
export function useTenantGroup(tenantId?: string, groupId?: string) {
  return useQuery(tenantGroupDetailQueryOptions(tenantId, groupId));
}

/**
 * Handles tenant group members query options.
 */
export const tenantGroupMembersQueryOptions = (
  tenantId?: string,
  groupId?: string,
  params?: { page?: number; limit?: number },
) =>
  queryOptions({
    queryKey: groupKeys.tenantMembers(tenantId, groupId, params?.page),
    queryFn: ({ signal }) => api.getTenantGroupMembers(groupId!, params, signal),
    enabled: Boolean(tenantId && groupId),
  });

/**
 * React hook for tenant group members.
 */
export function useTenantGroupMembers(
  tenantId?: string,
  groupId?: string,
  params?: { page?: number; limit?: number },
) {
  return useQuery(tenantGroupMembersQueryOptions(tenantId, groupId, params));
}

/**
 * React hook for create tenant group.
 */
export function useCreateTenantGroup(tenantId?: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateGroupValues) => api.createTenantGroup(input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: groupKeys.tenantAll(tenantId) });
    },
  });
}

/**
 * React hook for update tenant group.
 */
export function useUpdateTenantGroup(tenantId?: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ groupId, input }: { groupId: string; input: UpdateGroupValues }) =>
      api.updateTenantGroup(groupId, input),
    onSuccess: async (_, { groupId }) => {
      await Promise.all([
        invalidateTenantAccess(queryClient, tenantId),
        queryClient.invalidateQueries({ queryKey: groupKeys.tenantAll(tenantId) }),
        queryClient.invalidateQueries({ queryKey: groupKeys.tenantDetail(tenantId, groupId) }),
      ]);
    },
  });
}

/**
 * React hook for archive tenant group.
 */
export function useArchiveTenantGroup(tenantId?: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (groupId: string) => api.archiveTenantGroup(groupId),
    onSuccess: async () => {
      await Promise.all([
        invalidateTenantAccess(queryClient, tenantId),
        queryClient.invalidateQueries({ queryKey: groupKeys.tenantAll(tenantId) }),
      ]);
    },
  });
}

/**
 * React hook to permanently delete a tenant group.
 */
export function useDeleteTenantGroupPermanent(tenantId?: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (groupId: string) => api.deleteTenantGroupPermanent(groupId),
    onSuccess: async () => {
      await Promise.all([
        invalidateTenantAccess(queryClient, tenantId),
        queryClient.invalidateQueries({ queryKey: groupKeys.tenantAll(tenantId) }),
      ]);
    },
  });
}

/**
 * React hook for add tenant group members.
 */
export function useAddTenantGroupMembers(tenantId?: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ groupId, userIds }: { groupId: string; userIds: string[] }) =>
      api.addTenantGroupMembers(groupId, userIds),
    onSuccess: async (_, { groupId }) => {
      await Promise.all([
        invalidateTenantAccess(queryClient, tenantId),
        queryClient.invalidateQueries({ queryKey: groupKeys.tenantDetail(tenantId, groupId) }),
        queryClient.invalidateQueries({ queryKey: groupKeys.tenantMembers(tenantId, groupId) }),
        queryClient.invalidateQueries({ queryKey: groupKeys.tenantAll(tenantId) }),
      ]);
    },
  });
}

/**
 * React hook for remove tenant group member.
 */
export function useRemoveTenantGroupMember(tenantId?: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ groupId, userId }: { groupId: string; userId: string }) =>
      api.removeTenantGroupMember(groupId, userId),
    onSuccess: async (_, { groupId }) => {
      await Promise.all([
        invalidateTenantAccess(queryClient, tenantId),
        queryClient.invalidateQueries({ queryKey: groupKeys.tenantDetail(tenantId, groupId) }),
        queryClient.invalidateQueries({ queryKey: groupKeys.tenantMembers(tenantId, groupId) }),
        queryClient.invalidateQueries({ queryKey: groupKeys.tenantAll(tenantId) }),
      ]);
    },
  });
}

/**
 * Handles tenant group roles query options.
 */
export const tenantGroupRolesQueryOptions = (tenantId?: string, groupId?: string) =>
  queryOptions({
    queryKey: groupKeys.tenantRoles(tenantId, groupId),
    queryFn: ({ signal }) => api.getTenantGroupRoles(groupId!, signal),
    enabled: Boolean(tenantId && groupId),
  });

/**
 * React hook for tenant group roles.
 */
export function useTenantGroupRoles(tenantId?: string, groupId?: string) {
  return useQuery(tenantGroupRolesQueryOptions(tenantId, groupId));
}

/**
 * Handles tenant group permissions query options.
 */
export const tenantGroupPermissionsQueryOptions = (tenantId?: string, groupId?: string) =>
  queryOptions({
    queryKey: groupKeys.tenantPermissions(tenantId, groupId),
    queryFn: ({ signal }) => api.getTenantGroupPermissions(groupId!, signal),
    enabled: Boolean(tenantId && groupId),
  });

/**
 * React hook for tenant group permissions.
 */
export function useTenantGroupPermissions(tenantId?: string, groupId?: string) {
  return useQuery(tenantGroupPermissionsQueryOptions(tenantId, groupId));
}

/**
 * React hook for bind tenant group role.
 */
export function useBindTenantGroupRole(tenantId?: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      groupId,
      input,
    }: {
      groupId: string;
      input: { roleId?: string; roleIds?: string[]; reason?: string };
    }) => api.bindTenantGroupRole(groupId, input),
    onSuccess: (_, { groupId }) => {
      queryClient.invalidateQueries({ queryKey: groupKeys.tenantRoles(tenantId, groupId) });
      queryClient.invalidateQueries({ queryKey: groupKeys.tenantPermissions(tenantId, groupId) });
      queryClient.invalidateQueries({ queryKey: groupKeys.tenantPolicies(tenantId, groupId) });
      queryClient.invalidateQueries({ queryKey: groupKeys.tenantAll(tenantId) });
      void invalidateTenantAccess(queryClient, tenantId);
      queryClient.invalidateQueries({ queryKey: ["rbac", "tenants", tenantId, "roles"] });
    },
  });
}

/**
 * React hook for unbind tenant group role.
 */
export function useUnbindTenantGroupRole(tenantId?: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ groupId, roleId }: { groupId: string; roleId: string }) =>
      api.unbindTenantGroupRole(groupId, roleId),
    onSuccess: (_, { groupId }) => {
      queryClient.invalidateQueries({ queryKey: groupKeys.tenantRoles(tenantId, groupId) });
      queryClient.invalidateQueries({ queryKey: groupKeys.tenantPermissions(tenantId, groupId) });
      queryClient.invalidateQueries({ queryKey: groupKeys.tenantPolicies(tenantId, groupId) });
      queryClient.invalidateQueries({ queryKey: groupKeys.tenantAll(tenantId) });
      void invalidateTenantAccess(queryClient, tenantId);
      queryClient.invalidateQueries({ queryKey: ["rbac", "tenants", tenantId, "roles"] });
    },
  });
}

/**
 * Handles tenant group policies query options.
 */
export const tenantGroupPoliciesQueryOptions = (tenantId?: string, groupId?: string) =>
  queryOptions({
    queryKey: groupKeys.tenantPolicies(tenantId, groupId),
    queryFn: ({ signal }) => api.getTenantGroupPolicies(groupId!, signal),
    enabled: Boolean(tenantId && groupId),
  });

/**
 * React hook for tenant group policies.
 */
export function useTenantGroupPolicies(tenantId?: string, groupId?: string) {
  return useQuery(tenantGroupPoliciesQueryOptions(tenantId, groupId));
}

/**
 * React hook for bind tenant group policy.
 */
export function useBindTenantGroupPolicy(tenantId?: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      groupId,
      input,
    }: {
      groupId: string;
      input: { policyIds: string[]; reason?: string };
    }) => api.bindTenantGroupPolicy(groupId, input),
    onSuccess: (_, { groupId }) => {
      void invalidateTenantAccess(queryClient, tenantId);
      queryClient.invalidateQueries({ queryKey: groupKeys.tenantPolicies(tenantId, groupId) });
      queryClient.invalidateQueries({ queryKey: groupKeys.tenantAll(tenantId) });
    },
  });
}

/**
 * React hook for unbind tenant group policy.
 */
export function useUnbindTenantGroupPolicy(tenantId?: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ groupId, policyId }: { groupId: string; policyId: string }) =>
      api.unbindTenantGroupPolicy(groupId, policyId),
    onSuccess: (_, { groupId }) => {
      void invalidateTenantAccess(queryClient, tenantId);
      queryClient.invalidateQueries({ queryKey: groupKeys.tenantPolicies(tenantId, groupId) });
      queryClient.invalidateQueries({ queryKey: groupKeys.tenantAll(tenantId) });
    },
  });
}

// ============================================================================
// PLATFORM QUERIES & MUTATIONS
// ============================================================================

/**
 * Handles platform groups query options.
 */
export const platformGroupsQueryOptions = (filters?: GroupFilters) =>
  queryOptions({
    queryKey: groupKeys.platformList(filters),
    queryFn: ({ signal }) => api.getPlatformGroups(filters, signal),
    placeholderData: keepPreviousData,
  });

/**
 * React hook for platform groups.
 */
export function usePlatformGroups(filters?: GroupFilters) {
  return useQuery(platformGroupsQueryOptions(filters));
}

/**
 * Handles platform group detail query options.
 */
export const platformGroupDetailQueryOptions = (groupId?: string) =>
  queryOptions({
    queryKey: groupKeys.platformDetail(groupId),
    queryFn: ({ signal }) => api.getPlatformGroup(groupId!, signal),
    enabled: Boolean(groupId),
  });

/**
 * React hook for platform group.
 */
export function usePlatformGroup(groupId?: string) {
  return useQuery(platformGroupDetailQueryOptions(groupId));
}

/**
 * Handles platform group members query options.
 */
export const platformGroupMembersQueryOptions = (
  groupId?: string,
  params?: { page?: number; limit?: number },
) =>
  queryOptions({
    queryKey: groupKeys.platformMembers(groupId, params?.page),
    queryFn: ({ signal }) => api.getPlatformGroupMembers(groupId!, params, signal),
    enabled: Boolean(groupId),
  });

/**
 * React hook for platform group members.
 */
export function usePlatformGroupMembers(
  groupId?: string,
  params?: { page?: number; limit?: number },
) {
  return useQuery(platformGroupMembersQueryOptions(groupId, params));
}

/** React hook for create platform group. */
export function useCreatePlatformGroup() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateGroupValues) => api.createPlatformGroup(input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: groupKeys.platformAll });
    },
  });
}

/** React hook for update platform group. */
export function useUpdatePlatformGroup() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ groupId, input }: { groupId: string; input: UpdateGroupValues }) =>
      api.updatePlatformGroup(groupId, input),
    onSuccess: async (_, { groupId }) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: groupKeys.platformAll }),
        queryClient.invalidateQueries({ queryKey: groupKeys.platformDetail(groupId) }),
      ]);
    },
  });
}

/** React hook for archive platform group. */
export function useArchivePlatformGroup() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (groupId: string) => api.archivePlatformGroup(groupId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: groupKeys.platformAll });
    },
  });
}

/** React hook to permanently delete a platform group. */
export function useDeletePlatformGroupPermanent() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (groupId: string) => api.deletePlatformGroupPermanent(groupId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: groupKeys.platformAll });
    },
  });
}

/** React hook for add platform group members. */
export function useAddPlatformGroupMembers() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ groupId, staffIds }: { groupId: string; staffIds: string[] }) =>
      api.addPlatformGroupMembers(groupId, staffIds),
    onSuccess: async (_, { groupId }) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: groupKeys.platformDetail(groupId) }),
        queryClient.invalidateQueries({ queryKey: groupKeys.platformMembers(groupId) }),
        queryClient.invalidateQueries({ queryKey: groupKeys.platformAll }),
      ]);
    },
  });
}

/** React hook for remove platform group member. */
export function useRemovePlatformGroupMember() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ groupId, staffId }: { groupId: string; staffId: string }) =>
      api.removePlatformGroupMember(groupId, staffId),
    onSuccess: async (_, { groupId }) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: groupKeys.platformDetail(groupId) }),
        queryClient.invalidateQueries({ queryKey: groupKeys.platformMembers(groupId) }),
        queryClient.invalidateQueries({ queryKey: groupKeys.platformAll }),
      ]);
    },
  });
}

/**
 * Handles platform group roles query options.
 */
export const platformGroupRolesQueryOptions = (groupId?: string) =>
  queryOptions({
    queryKey: groupKeys.platformRoles(groupId),
    queryFn: ({ signal }) => api.getPlatformGroupRoles(groupId!, signal),
    enabled: Boolean(groupId),
  });

/**
 * React hook for platform group roles.
 */
export function usePlatformGroupRoles(groupId?: string) {
  return useQuery(platformGroupRolesQueryOptions(groupId));
}

/**
 * Handles platform group permissions query options.
 */
export const platformGroupPermissionsQueryOptions = (groupId?: string) =>
  queryOptions({
    queryKey: groupKeys.platformPermissions(groupId),
    queryFn: ({ signal }) => api.getPlatformGroupPermissions(groupId!, signal),
    enabled: Boolean(groupId),
  });

/**
 * React hook for platform group permissions.
 */
export function usePlatformGroupPermissions(groupId?: string) {
  return useQuery(platformGroupPermissionsQueryOptions(groupId));
}

/** React hook for bind platform group role. */
export function useBindPlatformGroupRole() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      groupId,
      input,
    }: {
      groupId: string;
      input: { roleIds: string[]; reason?: string };
    }) => api.bindPlatformGroupRole(groupId, input),
    onSuccess: (_, { groupId }) => {
      queryClient.invalidateQueries({ queryKey: groupKeys.platformRoles(groupId) });
      queryClient.invalidateQueries({ queryKey: groupKeys.platformPermissions(groupId) });
      queryClient.invalidateQueries({ queryKey: groupKeys.platformPolicies(groupId) });
      queryClient.invalidateQueries({ queryKey: groupKeys.platformAll });
      queryClient.invalidateQueries({ queryKey: ["platform", "me"] });
    },
  });
}

/** React hook for unbind platform group role. */
export function useUnbindPlatformGroupRole() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ groupId, roleId }: { groupId: string; roleId: string }) =>
      api.unbindPlatformGroupRole(groupId, roleId),
    onSuccess: (_, { groupId }) => {
      queryClient.invalidateQueries({ queryKey: groupKeys.platformRoles(groupId) });
      queryClient.invalidateQueries({ queryKey: groupKeys.platformPermissions(groupId) });
      queryClient.invalidateQueries({ queryKey: groupKeys.platformPolicies(groupId) });
      queryClient.invalidateQueries({ queryKey: groupKeys.platformAll });
      queryClient.invalidateQueries({ queryKey: ["platform", "me"] });
    },
  });
}

/**
 * Handles platform group policies query options.
 */
export const platformGroupPoliciesQueryOptions = (groupId?: string) =>
  queryOptions({
    queryKey: groupKeys.platformPolicies(groupId),
    queryFn: ({ signal }) => api.getPlatformGroupPolicies(groupId!, signal),
    enabled: Boolean(groupId),
  });

/**
 * React hook for platform group policies.
 */
export function usePlatformGroupPolicies(groupId?: string) {
  return useQuery(platformGroupPoliciesQueryOptions(groupId));
}

/** React hook for bind platform group policy. */
export function useBindPlatformGroupPolicy() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      groupId,
      input,
    }: {
      groupId: string;
      input: { policyIds: string[]; reason?: string };
    }) => api.bindPlatformGroupPolicy(groupId, input),
    onSuccess: (_, { groupId }) => {
      queryClient.invalidateQueries({ queryKey: groupKeys.platformPolicies(groupId) });
      queryClient.invalidateQueries({ queryKey: groupKeys.platformAll });
    },
  });
}

/** React hook for unbind platform group policy. */
export function useUnbindPlatformGroupPolicy() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ groupId, policyId }: { groupId: string; policyId: string }) =>
      api.unbindPlatformGroupPolicy(groupId, policyId),
    onSuccess: (_, { groupId }) => {
      queryClient.invalidateQueries({ queryKey: groupKeys.platformPolicies(groupId) });
      queryClient.invalidateQueries({ queryKey: groupKeys.platformAll });
    },
  });
}
