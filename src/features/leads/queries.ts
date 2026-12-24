"use client";

import { queryOptions, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { getErrorMessage } from "@/lib/api/errors";
import { useTenantUrl } from "@/lib/tenancy";

import {
  bulkDeleteLeads,
  bulkUpdateLeadStatus,
  createLead,
  deleteLead,
  getLead,
  getLeadAssigneeOptions,
  getLeadOrgOptions,
  getLeads,
  getLeadSummary,
  updateLead,
} from "./api";
import type { CreateLeadInput, LeadStatus, ListLeadsFilter, UpdateLeadInput } from "./types";

export const leadsKeys = {
  all: ["leads"] as const,
  workspace: (slug: string) => [...leadsKeys.all, slug] as const,
  lists: (slug: string) => [...leadsKeys.workspace(slug), "list"] as const,
  list: (slug: string, filters?: ListLeadsFilter) => [...leadsKeys.lists(slug), filters] as const,
  details: (slug: string) => [...leadsKeys.workspace(slug), "detail"] as const,
  detail: (slug: string, id: string) => [...leadsKeys.details(slug), id] as const,
};

/**
 * Handles leads list query options.
 */
export const leadsListQueryOptions = (slug: string, filters?: ListLeadsFilter) =>
  queryOptions({
    queryKey: leadsKeys.list(slug, filters),
    enabled: Boolean(slug),
    queryFn: ({ signal }) => getLeads(filters, signal),
    staleTime: 30 * 1000,
  });

/**
 * React hook for leads.
 */
export function useLeads(filters?: ListLeadsFilter) {
  const slug = useTenantUrl()?.slug ?? "";
  return useQuery(leadsListQueryOptions(slug, filters));
}

export function useLeadSummary(filters: ListLeadsFilter = {}) {
  const slug = useTenantUrl()?.slug ?? "";
  return useQuery({
    queryKey: [...leadsKeys.lists(slug), "summary", filters],
    queryFn: ({ signal }) => getLeadSummary(filters, signal),
    enabled: Boolean(slug),
    retry: false,
  });
}

export function useLeadAssigneeOptions(options?: { enabled?: boolean }) {
  const slug = useTenantUrl()?.slug ?? "";
  return useQuery({
    queryKey: [...leadsKeys.workspace(slug), "assignee-options"],
    queryFn: ({ signal }) => getLeadAssigneeOptions(signal),
    enabled: Boolean(slug) && (options?.enabled ?? true),
    staleTime: 60 * 1000,
  });
}

export function useLeadOrgOptions(options?: { enabled?: boolean }) {
  const slug = useTenantUrl()?.slug ?? "";
  return useQuery({
    queryKey: [...leadsKeys.workspace(slug), "org-options"],
    queryFn: ({ signal }) => getLeadOrgOptions(signal),
    enabled: Boolean(slug) && (options?.enabled ?? true),
    staleTime: 60 * 1000,
  });
}

/**
 * React hook for lead.
 */
export function useLead(leadId: string) {
  const slug = useTenantUrl()?.slug ?? "";
  return useQuery({
    queryKey: leadsKeys.detail(slug, leadId),
    queryFn: ({ signal }) => getLead(leadId, signal),
    enabled: Boolean(slug && leadId),
  });
}

/** React hook for create lead. */
export function useCreateLead() {
  const queryClient = useQueryClient();
  const slug = useTenantUrl()?.slug ?? "";
  return useMutation({
    mutationFn: (input: CreateLeadInput) => createLead(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: leadsKeys.workspace(slug) });
    },
  });
}

/** React hook for update lead. */
export function useUpdateLead() {
  const queryClient = useQueryClient();
  const slug = useTenantUrl()?.slug ?? "";
  return useMutation({
    mutationFn: ({ leadId, input }: { leadId: string; input: UpdateLeadInput }) =>
      updateLead(leadId, input),
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({ queryKey: leadsKeys.detail(slug, vars.leadId) });
      queryClient.invalidateQueries({ queryKey: leadsKeys.lists(slug) });
    },
  });
}

/** React hook for delete lead. */
export function useDeleteLead() {
  const queryClient = useQueryClient();
  const slug = useTenantUrl()?.slug ?? "";
  return useMutation({
    mutationFn: (leadId: string) => deleteLead(leadId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: leadsKeys.workspace(slug) });
    },
  });
}

/** React hook for batch updating lead status. */
export function useBulkUpdateLeadStatus() {
  const queryClient = useQueryClient();
  const slug = useTenantUrl()?.slug ?? "";
  return useMutation({
    mutationFn: ({ leadIds, status }: { leadIds: string[]; status: LeadStatus }) =>
      bulkUpdateLeadStatus(leadIds, status),
    onSuccess: ({ results }) => {
      void queryClient.invalidateQueries({ queryKey: leadsKeys.workspace(slug) });
      const succeeded = results.filter((r) => r.success).length;
      const failed = results.length - succeeded;
      if (failed === 0) {
        toast.success(`Updated stage for ${succeeded} ${succeeded === 1 ? "lead" : "leads"}`);
      } else if (succeeded > 0) {
        toast.warning(`Updated ${succeeded} leads; ${failed} could not be updated`);
      } else {
        toast.error(results[0]?.error ?? "No selected leads could be updated");
      }
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
}

/** React hook for batch deleting leads. */
export function useBulkDeleteLeads() {
  const queryClient = useQueryClient();
  const slug = useTenantUrl()?.slug ?? "";
  return useMutation({
    mutationFn: (leadIds: string[]) => bulkDeleteLeads(leadIds),
    onSuccess: ({ results }) => {
      void queryClient.invalidateQueries({ queryKey: leadsKeys.workspace(slug) });
      const succeeded = results.filter((r) => r.success).length;
      const failed = results.length - succeeded;
      if (failed === 0) {
        toast.success(`Deleted ${succeeded} ${succeeded === 1 ? "lead" : "leads"}`);
      } else if (succeeded > 0) {
        toast.warning(`Deleted ${succeeded} leads; ${failed} could not be deleted`);
      } else {
        toast.error(results[0]?.error ?? "No selected leads could be deleted");
      }
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
}
