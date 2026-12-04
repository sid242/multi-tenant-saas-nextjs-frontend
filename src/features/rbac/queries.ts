"use client";

import { queryOptions, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  cloneTenantRole,
  createTenantRole,
  deleteTenantRole,
  explainMemberAccess,
  getPlatformModules,
  getPlatformPermissions,
  getTenantRoles,
  updateTenantRole,
} from "./api";
import { rbacKeys } from "./keys";
import type { CloneRoleInput, CreateRoleInput, ListRolesFilter, UpdateRoleInput } from "./schemas";

/**
 * Handles tenant roles query options.
 * @param tenantId - Input parameter.
 * @param params - Input parameter.
 */
export const tenantRolesQueryOptions = (tenantId: string, params?: ListRolesFilter) =>
  queryOptions({
    queryKey: [...rbacKeys.roles(tenantId), params],
    queryFn: ({ signal }) => getTenantRoles(tenantId, params, signal),
    enabled: Boolean(tenantId),
    staleTime: 60 * 1000,
  });

/** Handles permissions query options. */
export const permissionsQueryOptions = () =>
  queryOptions({
    queryKey: rbacKeys.permissions(),
    queryFn: ({ signal }) => getPlatformPermissions(signal),
    staleTime: 10 * 60 * 1000,
  });

/** Handles modules query options. */
export const modulesQueryOptions = () =>
  queryOptions({
    queryKey: rbacKeys.modules(),
    queryFn: ({ signal }) => getPlatformModules(signal),
    staleTime: 10 * 60 * 1000,
  });

/**
 * React hook for tenant roles.
 * @param tenantId - Input parameter.
 * @param params - Input parameter.
 */
export function useTenantRoles(tenantId?: string | null, params?: ListRolesFilter) {
  return useQuery(tenantRolesQueryOptions(tenantId ?? "", params));
}

/** React hook for permissions. */
export function usePermissions() {
  return useQuery(permissionsQueryOptions());
}

/** React hook for modules. */
export function useModules() {
  return useQuery(modulesQueryOptions());
}

/**
 * React hook for create tenant role.
 * @param tenantId - Input parameter.
 */
export function useCreateTenantRole(tenantId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: CreateRoleInput) => createTenantRole(tenantId, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: rbacKeys.roles(tenantId) });
    },
  });
}

/**
 * React hook for update tenant role.
 * @param tenantId - Input parameter.
 */
export function useUpdateTenantRole(tenantId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ roleId, input }: { roleId: string; input: UpdateRoleInput }) =>
      updateTenantRole(tenantId, roleId, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: rbacKeys.roles(tenantId) });
    },
  });
}

/**
 * React hook for delete tenant role.
 * @param tenantId - Input parameter.
 */
export function useDeleteTenantRole(tenantId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (roleId: string) => deleteTenantRole(tenantId, roleId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: rbacKeys.roles(tenantId) });
    },
  });
}

/**
 * React hook for clone tenant role.
 * @param tenantId - Input parameter.
 */
export function useCloneTenantRole(tenantId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ roleId, input }: { roleId: string; input: CloneRoleInput }) =>
      cloneTenantRole(tenantId, roleId, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: rbacKeys.roles(tenantId) });
    },
  });
}

/**
 * React hook for explain member access.
 * @param tenantId - Input parameter.
 * @param memberId - Input parameter.
 * @param permission - Input parameter.
 */
export function useExplainMemberAccess(
  tenantId?: string | null,
  memberId?: string | null,
  permission?: string | null,
) {
  return useQuery({
    queryKey: rbacKeys.accessExplain(tenantId ?? "", memberId ?? "", permission ?? ""),
    queryFn: ({ signal }) => explainMemberAccess(tenantId!, memberId!, permission!, signal),
    enabled: Boolean(tenantId && memberId && permission),
    staleTime: 30 * 1000,
  });
}
