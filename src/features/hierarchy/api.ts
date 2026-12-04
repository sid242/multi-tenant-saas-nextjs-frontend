"use client";

import { api } from "@/lib/api/http";

import type { HierarchyNode, ReportingChainEntry } from "./types";

/**
 * Retrieves hierarchy tree.
 * @param signal - Input parameter.
 */
export async function getHierarchyTree(signal?: AbortSignal): Promise<HierarchyNode[]> {
  const data = await api.get<HierarchyNode[]>("/org/hierarchy", { signal });
  return Array.isArray(data) ? data : [];
}

/**
 * Retrieves reporting chain.
 * @param memberId - Input parameter.
 * @param signal - Input parameter.
 */
export async function getReportingChain(
  memberId: string,
  signal?: AbortSignal,
): Promise<ReportingChainEntry[]> {
  const data = await api.get<ReportingChainEntry[]>(`/org/hierarchy/members/${memberId}/chain`, {
    signal,
  });
  return Array.isArray(data) ? data : [];
}

/**
 * Sets member manager.
 * @param memberId - Input parameter.
 * @param managerMemberId - Input parameter.
 */
export async function setMemberManager(
  memberId: string,
  managerMemberId: string | null,
): Promise<{ memberId: string; managerMemberId: string | null }> {
  return api.patch<{ memberId: string; managerMemberId: string | null }>(
    `/org/members/${memberId}/manager`,
    { managerMemberId },
  );
}

/**
 * Handles rebuild hierarchy.
 * @param sync - Input parameter.
 */
export async function rebuildHierarchy(
  sync = true,
): Promise<{ rebuiltRows?: number; jobId?: string | null }> {
  return api.post(`/org/hierarchy/rebuild${sync ? "?sync=true" : ""}`);
}
