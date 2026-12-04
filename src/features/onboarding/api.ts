import { api } from "@/lib/api/http";

import type { OnboardingOverview, UpdateStepProgressInput } from "./types";

/**
 * Retrieves onboarding overview.
 * @param tenantId - Input parameter.
 */
export const getOnboardingOverview = (tenantId: string) =>
  api.get<OnboardingOverview>(`/tenants/${tenantId}/onboarding`);

/**
 * Updates step progress.
 * @param tenantId - Input parameter.
 * @param stepKey - Input parameter.
 * @param input - Input parameter.
 */
export const updateStepProgress = (
  tenantId: string,
  stepKey: string,
  input: UpdateStepProgressInput,
) => api.patch(`/tenants/${tenantId}/onboarding/steps/${stepKey}`, input);

/**
 * Handles skip step.
 * @param tenantId - Input parameter.
 * @param stepKey - Input parameter.
 */
export const skipStep = (tenantId: string, stepKey: string) =>
  api.post(`/tenants/${tenantId}/onboarding/steps/${stepKey}/skip`);
