"use client";

import { api } from "@/lib/api/http";

import type { HierarchyNode, ReportingChainEntry } from "./types";

/**
 * Retrieves hierarchy tree.
 */
export async function getHierarchyTree(signal?: AbortSignal): Promise<HierarchyNode[]> {
  const data = await api.get<HierarchyNode[]>("/org/hierarchy", { signal });
  return Array.isArray(data) ? data : [];
}

/**
 * Retrieves reporting chain.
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
 */
export async function rebuildHierarchy(
  sync = true,
): Promise<{ rebuiltRows?: number; jobId?: string | null }> {
  return api.post(`/org/hierarchy/rebuild${sync ? "?sync=true" : ""}`);
}
