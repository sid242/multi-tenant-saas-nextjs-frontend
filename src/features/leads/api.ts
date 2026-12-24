import { api, http } from "@/lib/api/http";
import { buildQueryString } from "@/lib/utils";

import { leadSummarySchema } from "./schemas";
import type { CreateLeadInput, Lead, LeadStatus, ListLeadsFilter, UpdateLeadInput } from "./types";

/**
 * Retrieves leads.
 */
export async function getLeads(
  params?: ListLeadsFilter,
  signal?: AbortSignal,
): Promise<{ items: Lead[]; total: number; page: number; limit: number }> {
  const qs = buildQueryString(params);
  // The standard API helper unwraps array data and drops the envelope's pagination metadata.
  const { data: res } = await http.get<
    | Lead[]
    | {
        items?: Lead[];
        data?: Lead[];
        total?: number;
        page?: number;
        limit?: number;
        meta?: { total?: number; page?: number; limit?: number };
      }
  >(`/leads${qs}`, { signal });
  if (Array.isArray(res)) {
    return { items: res, total: res.length, page: params?.page ?? 1, limit: params?.limit ?? 20 };
  }
  if (res && Array.isArray(res.items)) {
    return {
      items: res.items,
      total: res.meta?.total ?? res.total ?? res.items.length,
      page: res.meta?.page ?? res.page ?? params?.page ?? 1,
      limit: res.meta?.limit ?? res.limit ?? params?.limit ?? 20,
    };
  }
  if (res && Array.isArray(res.data)) {
    return {
      items: res.data,
      total: res.meta?.total ?? res.total ?? res.data.length,
      page: res.meta?.page ?? res.page ?? params?.page ?? 1,
      limit: res.meta?.limit ?? res.limit ?? params?.limit ?? 20,
    };
  }
  return { items: [], total: 0, page: 1, limit: 20 };
}

export async function getLeadSummary(filters: ListLeadsFilter = {}, signal?: AbortSignal) {
  const data = await api.get<unknown>(
    "/leads/summary" + buildQueryString(filters as Record<string, unknown>),
    { signal },
  );
  return leadSummarySchema.parse(data);
}

export interface LeadAssigneeOption {
  id: string;
  userId: string;
  name: string | null;
  email: string;
}

export interface LeadDepartmentOption {
  id: string;
  name: string;
  code: string | null;
}

export interface LeadShiftOption {
  id: string;
  name: string;
  startTime: string;
  endTime: string;
  timezone: string;
}

export interface LeadOrgOptions {
  departments: LeadDepartmentOption[];
  shifts: LeadShiftOption[];
}

/**
 * Retrieves active workspace members selectable as lead assignees.
 */
export async function getLeadAssigneeOptions(signal?: AbortSignal): Promise<LeadAssigneeOption[]> {
  const data = await api.get<LeadAssigneeOption[]>("/leads/assignee-options", { signal });
  return Array.isArray(data) ? data : [];
}

/**
 * Retrieves active workspace departments and shifts for lead scoping.
 */
export async function getLeadOrgOptions(signal?: AbortSignal): Promise<LeadOrgOptions> {
  const data = await api.get<LeadOrgOptions>("/leads/org-options", { signal });
  return {
    departments: Array.isArray(data?.departments) ? data.departments : [],
    shifts: Array.isArray(data?.shifts) ? data.shifts : [],
  };
}

/**
 * Retrieves lead.
 */
export async function getLead(leadId: string, signal?: AbortSignal): Promise<Lead> {
  return api.get<Lead>(`/leads/${leadId}`, { signal });
}

/**
 * Creates lead.
 */
export async function createLead(input: CreateLeadInput): Promise<Lead> {
  return api.post<Lead>("/leads", input);
}

/**
 * Updates lead.
 */
export async function updateLead(leadId: string, input: UpdateLeadInput): Promise<Lead> {
  return api.patch<Lead>(`/leads/${leadId}`, input);
}

/**
 * Deletes lead.
 */
export async function deleteLead(leadId: string): Promise<void> {
  await api.delete(`/leads/${leadId}`);
}

export interface BulkLeadResult {
  leadId: string;
  success: boolean;
  error?: string;
}

/**
 * Batch updates status across selected leads.
 */
export async function bulkUpdateLeadStatus(
  leadIds: string[],
  status: LeadStatus,
): Promise<{ results: BulkLeadResult[] }> {
  return api.post<{ results: BulkLeadResult[] }>("/leads/bulk/status", { leadIds, status });
}

/**
 * Batch deletes selected leads.
 */
export async function bulkDeleteLeads(leadIds: string[]): Promise<{ results: BulkLeadResult[] }> {
  return api.post<{ results: BulkLeadResult[] }>("/leads/bulk/delete", { leadIds });
}
