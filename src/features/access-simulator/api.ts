import { api } from "@/lib/api/http";

import type { EffectiveAccessResult, SimulateAccessInput, SimulationResult } from "./types";

/**
 * Retrieves effective access.
 * @param tenantId - Input parameter.
 * @param userId - Input parameter.
 * @param signal - Input parameter.
 */
export async function getEffectiveAccess(
  tenantId: string,
  userId: string,
  signal?: AbortSignal,
): Promise<EffectiveAccessResult> {
  return api.get<EffectiveAccessResult>(`/tenants/${tenantId}/access/effective/${userId}`, {
    signal,
  });
}

/**
 * Handles simulate access.
 * @param tenantId - Input parameter.
 * @param input - Input parameter.
 */
export async function simulateAccess(
  tenantId: string,
  input: SimulateAccessInput,
): Promise<SimulationResult> {
  return api.post<SimulationResult>(`/tenants/${tenantId}/access/simulate`, input);
}
