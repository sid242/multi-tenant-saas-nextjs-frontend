"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import * as api from "./api";
import type { UpdateStepProgressInput } from "./types";

export const onboardingKeys = {
  all: ["onboarding"] as const,
  overview: (tenantId: string) => [...onboardingKeys.all, "overview", tenantId] as const,
};

/**
 * React hook for onboarding overview.
 * @param tenantId - Input parameter.
 * @param options - Input parameter.
 */
export function useOnboardingOverview(tenantId?: string | null, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: onboardingKeys.overview(tenantId ?? ""),
    queryFn: () =>
      tenantId ? api.getOnboardingOverview(tenantId) : Promise.reject(new Error("No tenantId")),
    enabled: Boolean(tenantId) && (options?.enabled ?? true),
    staleTime: 30 * 1000,
  });
}

/**
 * React hook for update step progress.
 * @param tenantId - Input parameter.
 */
export function useUpdateStepProgress(tenantId?: string | null) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ stepKey, input }: { stepKey: string; input: UpdateStepProgressInput }) => {
      if (!tenantId) throw new Error("Missing active tenant");
      return api.updateStepProgress(tenantId, stepKey, input);
    },
    onSuccess: () => {
      if (!tenantId) return;
      queryClient.invalidateQueries({ queryKey: onboardingKeys.overview(tenantId) });
    },
  });
}

/**
 * React hook for skip step.
 * @param tenantId - Input parameter.
 */
export function useSkipStep(tenantId?: string | null) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (stepKey: string) => {
      if (!tenantId) throw new Error("Missing active tenant");
      return api.skipStep(tenantId, stepKey);
    },
    onSuccess: () => {
      if (!tenantId) return;
      queryClient.invalidateQueries({ queryKey: onboardingKeys.overview(tenantId) });
    },
  });
}
