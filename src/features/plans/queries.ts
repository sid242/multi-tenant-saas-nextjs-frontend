"use client";

import { queryOptions, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  assignPlatformSubscription,
  changeTenantSubscription,
  createPlan,
  getEntitlementDefinitions,
  getPlatformPlans,
  getPlatformSubscriptions,
  getPublicPlans,
  getTenantSubscription,
  updatePlan,
} from "./api";
import { planKeys } from "./keys";
import type {
  AssignSubscriptionInput,
  ChangeSubscriptionInput,
  CreatePlanInput,
  PlanFilters,
  SubscriptionFilters,
  UpdatePlanInput,
} from "./schemas";

/** Handles public plans query options. */
export const publicPlansQueryOptions = () =>
  queryOptions({
    queryKey: planKeys.public(),
    queryFn: ({ signal }) => getPublicPlans(signal),
    staleTime: 5 * 60 * 1000,
  });

/** React hook for public plans. */
export function usePublicPlans() {
  return useQuery(publicPlansQueryOptions());
}

/**
 * Handles platform plans query options.
 * @param params - Input parameter.
 */
export const platformPlansQueryOptions = (
  params?: Partial<PlanFilters> & { includeInactive?: boolean },
) =>
  queryOptions({
    queryKey: planKeys.platform(params),
    queryFn: ({ signal }) => getPlatformPlans(params, signal),
  });

/**
 * React hook for platform plans.
 * @param params - Input parameter.
 * @param options - Input parameter.
 */
export function usePlatformPlans(
  params?: Partial<PlanFilters> & { includeInactive?: boolean },
  options?: { enabled?: boolean },
) {
  return useQuery({
    ...platformPlansQueryOptions(params),
    ...options,
  });
}

/** Handles tenant subscription query options. */
export const tenantSubscriptionQueryOptions = () =>
  queryOptions({
    queryKey: planKeys.subscription(),
    queryFn: ({ signal }) => getTenantSubscription(signal),
  });

/** React hook for tenant subscription. */
export function useTenantSubscription() {
  return useQuery(tenantSubscriptionQueryOptions());
}

/** React hook for create plan. */
export function useCreatePlan() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreatePlanInput) => createPlan(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: planKeys.all });
    },
  });
}

/** React hook for update plan. */
export function useUpdatePlan() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdatePlanInput }) => updatePlan(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: planKeys.all });
    },
  });
}

/** React hook for change subscription. */
export function useChangeSubscription() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: ChangeSubscriptionInput) => changeTenantSubscription(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: planKeys.subscription() });
      queryClient.invalidateQueries({ queryKey: ["tenants"] });
    },
  });
}

/** React hook for assign subscription. */
export function useAssignSubscription() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: AssignSubscriptionInput) => assignPlatformSubscription(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: planKeys.all });
      queryClient.invalidateQueries({ queryKey: ["tenants"] });
    },
  });
}

/**
 * React hook for platform subscriptions.
 * @param params - Input parameter.
 */
export function usePlatformSubscriptions(params?: SubscriptionFilters) {
  return useQuery({
    queryKey: ["plans", "platform", "subscriptions", params],
    queryFn: ({ signal }) => getPlatformSubscriptions(params, signal),
  });
}

/** React hook for entitlement definitions. */
export function useEntitlementDefinitions() {
  return useQuery({
    queryKey: ["plans", "platform", "entitlements"],
    queryFn: ({ signal }) => getEntitlementDefinitions(signal),
    staleTime: 10 * 60 * 1000,
  });
}
