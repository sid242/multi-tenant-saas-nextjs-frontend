"use client";

import {
  keepPreviousData,
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import {
  attachPolicyToRole,
  createPolicy,
  createPolicyTemplate,
  deletePolicy,
  detachPolicyFromRole,
  evaluateDryRun,
  getPolicies,
  getPolicy,
  getPolicyRegistry,
  getRolePolicies,
  updatePolicy,
} from "./api";
import type {
  CreatePolicyInput,
  EvaluatePolicyInput,
  ListPoliciesFilter,
  UpdatePolicyInput,
} from "./types";

export function useCreatePolicyTemplate() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createPolicyTemplate,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: policiesKeys.all });
    },
  });
}

export const policiesKeys = {
  all: ["policies"] as const,
  lists: () => [...policiesKeys.all, "list"] as const,
  list: (filters?: ListPoliciesFilter) => [...policiesKeys.lists(), filters] as const,
  details: () => [...policiesKeys.all, "detail"] as const,
  detail: (id: string) => [...policiesKeys.details(), id] as const,
  rolePolicies: (roleId: string) => [...policiesKeys.all, "role", roleId] as const,
};

/**
 * Handles policies list query options.
 */
export const policiesListQueryOptions = (filters?: ListPoliciesFilter) =>
  queryOptions({
    queryKey: policiesKeys.list(filters),
    queryFn: ({ signal }) => getPolicies(filters, signal),
    staleTime: 30 * 1000,
    placeholderData: keepPreviousData,
  });

/**
 * React hook for policies.
 */
export function usePolicies(filters?: ListPoliciesFilter) {
  return useQuery(policiesListQueryOptions(filters));
}

/**
 * React hook for policy.
 */
export function usePolicy(policyId: string) {
  return useQuery({
    queryKey: policiesKeys.detail(policyId),
    queryFn: ({ signal }) => getPolicy(policyId, signal),
    enabled: Boolean(policyId),
  });
}

/**
 * React hook for role policies.
 */
export function useRolePolicies(roleId: string) {
  return useQuery({
    queryKey: policiesKeys.rolePolicies(roleId),
    queryFn: ({ signal }) => getRolePolicies(roleId, signal),
    enabled: Boolean(roleId),
  });
}

/** React hook for create policy. */
export function useCreatePolicy() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreatePolicyInput) => createPolicy(input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: policiesKeys.all });
    },
  });
}

/** React hook for update policy. */
export function useUpdatePolicy() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ policyId, input }: { policyId: string; input: UpdatePolicyInput }) =>
      updatePolicy(policyId, input),
    onSuccess: async (_, vars) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: policiesKeys.detail(vars.policyId) }),
        queryClient.invalidateQueries({ queryKey: policiesKeys.lists() }),
      ]);
    },
  });
}

/** React hook for delete policy. */
export function useDeletePolicy() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (policyId: string) => deletePolicy(policyId),
    onSuccess: async (_, deletedPolicyId) => {
      queryClient.setQueriesData(
        { queryKey: policiesKeys.lists() },
        (old: { items?: Array<{ id: string }>; total?: number } | undefined) => {
          if (!old?.items) return old;
          const nextItems = old.items.filter((item) => item.id !== deletedPolicyId);
          if (nextItems.length === old.items.length) return old;
          return {
            ...old,
            items: nextItems,
            total: typeof old.total === "number" ? Math.max(0, old.total - 1) : old.total,
          };
        },
      );
      await queryClient.invalidateQueries({ queryKey: policiesKeys.all });
    },
  });
}

/** React hook for attach policy to role. */
export function useAttachPolicyToRole() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ policyId, roleId }: { policyId: string; roleId: string }) =>
      attachPolicyToRole(policyId, roleId),
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({ queryKey: policiesKeys.rolePolicies(vars.roleId) });
      queryClient.invalidateQueries({ queryKey: policiesKeys.all });
    },
  });
}

/** React hook for detach policy from role. */
export function useDetachPolicyFromRole() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ policyId, roleId }: { policyId: string; roleId: string }) =>
      detachPolicyFromRole(policyId, roleId),
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({ queryKey: policiesKeys.rolePolicies(vars.roleId) });
      queryClient.invalidateQueries({ queryKey: policiesKeys.all });
    },
  });
}

/** Handles policy registry query options. */
export const policyRegistryQueryOptions = () =>
  queryOptions({
    queryKey: [...policiesKeys.all, "registry"] as const,
    queryFn: ({ signal }) => getPolicyRegistry(signal),
    staleTime: 5 * 60 * 1000,
  });

/** React hook for policy registry. */
export function usePolicyRegistry() {
  return useQuery(policyRegistryQueryOptions());
}

/** React hook for dry run evaluate policy. */
export function useDryRunEvaluatePolicy() {
  return useMutation({
    mutationFn: (input: EvaluatePolicyInput) => evaluateDryRun(input),
  });
}
