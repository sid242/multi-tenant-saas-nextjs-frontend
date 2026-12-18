"use client";

import { useCallback, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { queryOptions, useQueryClient } from "@tanstack/react-query";

import {
  useAppMutation,
  useAppQuery,
  type MutationOverrides,
  type QueryOverrides,
} from "@/lib/query/hooks";
import { useTenantUrl } from "@/lib/tenancy/context";

import {
  addTenantMember,
  changeTenantSlug,
  checkMemberEmail,
  checkTenantSlug,
  createTenant,
  deleteTenantCustomDomain,
  executeMemberImport,
  getMemberImportJob,
  getTenantAuditLogs,
  getTenantBranding,
  getTenantContext,
  getTenantEmailConfig,
  getTenantMembers,
  getTenantModules,
  getTenantOrgChart,
  getTenants,
  getTenantSecurityPolicy,
  getTenantSettings,
  getTenantUrlSettings,
  offboardTenantMember,
  queueMemberImport,
  removeTenantMember,
  saveTenantEmailConfig,
  searchTenantAuditLogs,
  testTenantEmailConfig,
  toggleTenantModule,
  transferTenantOwnership,
  updateTenant,
  updateTenantBranding,
  updateTenantMemberRole,
  updateTenantSecurityPolicy,
  updateTenantSettings,
  updateTenantUrlSettings,
  validateMemberImport,
  verifyTenantCustomDomain,
} from "./api";
import type {
  ExecuteImportResult,
  ImportMemberRow,
  MemberImportJob,
  OrgChartResponse,
  ValidateImportResult,
} from "./import-export.types";
import { tenantKeys } from "./keys";
import type {
  AddMemberInput,
  AuditLogEntry,
  CreateTenantInput,
  OffboardMemberInput,
  SearchAuditLogsInput,
  Tenant,
  TenantBranding,
  TenantContext,
  TenantEmailConfig,
  TenantMember,
  TenantModule,
  TenantSecurityPolicy,
  TenantSettings,
  TenantUrlSettings,
  TestEmailInput,
  UpdateTenantBrandingInput,
  UpdateTenantInput,
  UpdateTenantUrlSettingsInput,
} from "./schemas";
import { useTenantStore } from "./store";

/** Handles tenants query options. */
export const tenantsQueryOptions = () =>
  queryOptions({
    queryKey: tenantKeys.list(),
    queryFn: ({ signal }) => getTenants(signal),
    staleTime: 5 * 60 * 1000,
  });

/**
 * Handles tenant branding query options.
 */
export const tenantBrandingQueryOptions = (tenantId: string) =>
  queryOptions({
    queryKey: tenantKeys.branding(tenantId),
    queryFn: ({ signal }) => getTenantBranding(tenantId, signal),
    enabled: Boolean(tenantId),
    staleTime: 5 * 60 * 1000,
  });

/**
 * Handles tenant members query options.
 */
export const tenantMembersQueryOptions = (tenantId: string) =>
  queryOptions({
    queryKey: tenantKeys.members(tenantId),
    queryFn: ({ signal }) => getTenantMembers(tenantId, signal),
    enabled: Boolean(tenantId),
    staleTime: 60 * 1000,
  });

/**
 * Handles tenant email config query options.
 */
export const tenantEmailConfigQueryOptions = (tenantId: string) =>
  queryOptions({
    queryKey: tenantKeys.emailConfig(tenantId),
    queryFn: ({ signal }) => getTenantEmailConfig(tenantId, signal),
    enabled: Boolean(tenantId),
    staleTime: 5 * 60 * 1000,
  });

/**
 * Handles tenant audit logs query options.
 */
export const tenantAuditLogsQueryOptions = (tenantId: string, page = 1) =>
  queryOptions({
    queryKey: tenantKeys.auditLogs(tenantId, page),
    queryFn: ({ signal }) => getTenantAuditLogs(tenantId, page, 50, signal),
    enabled: Boolean(tenantId),
    staleTime: 30 * 1000,
  });

/**
 * Handles tenant audit logs search query options.
 */
export const tenantAuditLogsSearchQueryOptions = (
  tenantId: string,
  criteria: Partial<SearchAuditLogsInput> = {},
) => {
  const fullCriteria: SearchAuditLogsInput = { page: 1, limit: 50, ...criteria };
  return queryOptions({
    queryKey: tenantKeys.auditLogsSearch(tenantId, fullCriteria as Record<string, unknown>),
    queryFn: ({ signal }) => searchTenantAuditLogs(tenantId, fullCriteria, signal),
    placeholderData: (previousData) => previousData,
    staleTime: 30 * 1000,
  });
};

/**
 * Handles tenant URL settings query options.
 */
export const tenantUrlSettingsQueryOptions = (tenantId: string) =>
  queryOptions({
    queryKey: tenantKeys.urlSettings(tenantId),
    queryFn: ({ signal }) => getTenantUrlSettings(tenantId, signal),
    enabled: Boolean(tenantId),
    staleTime: 60 * 1000,
  });

/**
 * React hook for tenants.
 */
export function useTenants(options?: QueryOverrides<Tenant[]>) {
  return useAppQuery<Tenant[]>(tenantsQueryOptions(), options);
}

/**
 * React hook for tenant branding.
 */
export function useTenantBranding(
  tenantId?: string | null,
  options?: QueryOverrides<TenantBranding | null>,
) {
  return useAppQuery<TenantBranding | null>(tenantBrandingQueryOptions(tenantId ?? ""), options);
}

/**
 * React hook for tenant members.
 */
export function useTenantMembers(
  tenantId?: string | null,
  options?: QueryOverrides<TenantMember[]>,
) {
  return useAppQuery<TenantMember[]>(tenantMembersQueryOptions(tenantId ?? ""), options);
}

/**
 * React hook for tenant email config.
 */
export function useTenantEmailConfig(
  tenantId?: string | null,
  options?: QueryOverrides<TenantEmailConfig | null>,
) {
  return useAppQuery<TenantEmailConfig | null>(
    tenantEmailConfigQueryOptions(tenantId ?? ""),
    options,
  );
}

/**
 * React hook for tenant audit logs.
 */
export function useTenantAuditLogs(
  tenantId?: string | null,
  page = 1,
  options?: QueryOverrides<AuditLogEntry[]>,
) {
  return useAppQuery<AuditLogEntry[]>(tenantAuditLogsQueryOptions(tenantId ?? "", page), options);
}

/**
 * React hook for tenant audit logs search.
 */
export function useTenantAuditLogsSearch(
  tenantId?: string | null,
  criteria: Partial<SearchAuditLogsInput> = {},
  options?: QueryOverrides<AuditLogEntry[]>,
) {
  return useAppQuery<AuditLogEntry[]>(
    tenantAuditLogsSearchQueryOptions(tenantId ?? "", criteria),
    options,
  );
}

/**
 * Handles tenant context query options.
 */
export const tenantContextQueryOptions = (tenantId: string) =>
  queryOptions({
    queryKey: tenantKeys.context(tenantId),
    queryFn: ({ signal }) => getTenantContext(tenantId, signal),
    enabled: Boolean(tenantId),
    staleTime: 60 * 1000,
  });

/**
 * React hook for tenant context.
 */
export function useTenantContext(
  tenantId?: string | null,
  options?: QueryOverrides<TenantContext>,
) {
  const storeActiveId = useTenantStore((s) => s.activeTenantId);
  const tenantUrl = useTenantUrl();
  const params = useParams<{ tenantSlug?: string }>();
  const resolvedTenantId =
    tenantId !== undefined ? tenantId : (tenantUrl?.slug ?? params?.tenantSlug ?? storeActiveId);
  return useAppQuery<TenantContext>(tenantContextQueryOptions(resolvedTenantId ?? ""), options);
}

/**
 * React hook for active tenant.
 */
export function useActiveTenant(options?: QueryOverrides<Tenant[]>) {
  const queryClient = useQueryClient();
  const params = useParams();
  const router = useRouter();
  const tenantUrlCtx = useTenantUrl();
  const { data: tenants = [], isLoading } = useTenants(options);
  const activeTenantId = useTenantStore((s) => s.activeTenantId);
  const setActiveTenantState = useTenantStore((s) => s.setActiveTenant);

  const slugFromParam = typeof params?.tenantSlug === "string" ? params.tenantSlug : undefined;
  const activeSlug = tenantUrlCtx?.slug ?? slugFromParam;

  const activeTenant: Tenant | undefined = activeSlug
    ? tenants?.find((t) => t?.slug === activeSlug || t?.id === activeSlug)
    : undefined;

  useEffect(() => {
    if (activeTenant?.id && activeTenant.id !== activeTenantId) {
      setActiveTenantState({ id: activeTenant.id, slug: activeTenant.slug });
    }
  }, [activeTenant?.id, activeTenant?.slug, activeTenantId, setActiveTenantState]);

  const setActiveTenantId = useCallback(
    (nextTenantId: string) => {
      if (nextTenantId === activeTenantId) return;

      const targetTenant = tenants?.find((t) => t?.id === nextTenantId);
      if (targetTenant?.slug && targetTenant.slug !== activeSlug) {
        router.push(`/w/${targetTenant.slug}/dashboard`);
      }

      // 1. Update active tenant in in-memory store
      setActiveTenantState({ id: nextTenantId, slug: targetTenant?.slug ?? null });

      // 2. Clear tenant-scoped queries to prevent cache leakage across tenants
      queryClient.removeQueries({
        predicate: (query) => {
          const firstKey = String(query.queryKey[0]);
          return !["user", "auth", "tenants"].includes(firstKey);
        },
      });

      // 3. Immediately trigger background refetches for new tenant context
      void queryClient.invalidateQueries();
    },
    [activeTenantId, activeSlug, tenants, router, setActiveTenantState, queryClient],
  );

  return {
    activeTenant,
    activeSlug,
    tenants,
    activeTenantId: activeTenant?.id ?? null,
    setActiveTenantId,
    isLoading,
  };
}

/**
 * React hook for create tenant.
 */
export function useCreateTenant(options?: MutationOverrides<Tenant, CreateTenantInput>) {
  const queryClient = useQueryClient();
  const { setActiveTenantId } = useActiveTenant();

  return useAppMutation(
    {
      mutationFn: (input: CreateTenantInput) => createTenant(input),
      onSuccess: (newTenant: Tenant) => {
        queryClient.setQueryData<Tenant[]>(tenantKeys.list(), (old = []) => [
          ...(old ?? []),
          newTenant,
        ]);
        setActiveTenantId(newTenant.id);
      },
    },
    options,
  );
}

/**
 * React hook for add tenant member.
 */
export function useAddTenantMember(
  tenantId: string,
  options?: MutationOverrides<
    {
      member: TenantMember;
      role: string;
      inviteToken?: string;
      inviteUrl?: string;
      message?: string;
    },
    AddMemberInput
  >,
) {
  const queryClient = useQueryClient();

  return useAppMutation(
    {
      mutationFn: (input: AddMemberInput) => addTenantMember(tenantId, input),
      onSuccess: (res: {
        member: TenantMember;
        role: string;
        inviteToken?: string;
        inviteUrl?: string;
        message?: string;
      }) => {
        const nextMember = res?.member
          ? { ...res.member, role: res.member.role || res.role }
          : undefined;
        if (nextMember) {
          queryClient.setQueryData<TenantMember[]>(tenantKeys.members(tenantId), (old = []) => {
            const list = old ?? [];
            const exists = list.some((m) => m?.id === nextMember.id);
            return exists
              ? list.map((m) => (m?.id === nextMember.id ? { ...m, ...nextMember } : m))
              : [...list, nextMember];
          });
        }
        void queryClient.invalidateQueries({ queryKey: tenantKeys.members(tenantId) });
        void queryClient.invalidateQueries({ queryKey: tenantKeys.orgChart(tenantId) });
        void queryClient.invalidateQueries({ queryKey: ["plans"] });
      },
    },
    options,
  );
}

/**
 * React hook for remove tenant member.
 */
export function useRemoveTenantMember(tenantId: string, options?: MutationOverrides<void, string>) {
  const queryClient = useQueryClient();

  return useAppMutation(
    {
      mutationFn: (memberId: string) => removeTenantMember(tenantId, memberId),
      onSuccess: (_: void, memberId: string) => {
        queryClient.setQueryData<TenantMember[]>(
          tenantKeys.members(tenantId),
          (old = []) => old?.filter((m) => m?.id !== memberId) ?? [],
        );
      },
    },
    options,
  );
}

/**
 * React hook for offboard tenant member.
 */
export function useOffboardTenantMember(
  tenantId: string,
  options?: MutationOverrides<
    { message: string; member: TenantMember; reassignedFilesCount: number },
    { memberId: string; input?: OffboardMemberInput }
  >,
) {
  const queryClient = useQueryClient();

  return useAppMutation(
    {
      mutationFn: ({ memberId, input }: { memberId: string; input?: OffboardMemberInput }) =>
        offboardTenantMember(tenantId, memberId, input),
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: tenantKeys.members(tenantId) });
      },
    },
    options,
  );
}

/**
 * React hook for update member role.
 */
export function useUpdateMemberRole(
  tenantId: string,
  options?: MutationOverrides<
    void,
    { memberId: string; role: string; validFrom?: string | null; validTo?: string | null }
  >,
) {
  const queryClient = useQueryClient();

  return useAppMutation(
    {
      mutationFn: ({
        memberId,
        role,
        validFrom,
        validTo,
      }: {
        memberId: string;
        role: string;
        validFrom?: string | null;
        validTo?: string | null;
      }) => updateTenantMemberRole(tenantId, memberId, role, { validFrom, validTo }),
      onSuccess: (
        _: void,
        {
          memberId,
          role,
        }: { memberId: string; role: string; validFrom?: string | null; validTo?: string | null },
      ) => {
        queryClient.setQueryData<TenantMember[]>(
          tenantKeys.members(tenantId),
          (old = []) => old?.map((m) => (m?.id === memberId ? { ...m, role } : m)) ?? [],
        );
        void queryClient.invalidateQueries({ queryKey: tenantKeys.members(tenantId) });
      },
    },
    options,
  );
}

/**
 * React hook for update tenant branding.
 */
export function useUpdateTenantBranding(
  tenantId: string,
  options?: MutationOverrides<TenantBranding, UpdateTenantBrandingInput>,
) {
  const queryClient = useQueryClient();

  return useAppMutation(
    {
      mutationFn: (input: UpdateTenantBrandingInput) => updateTenantBranding(tenantId, input),
      onSuccess: (updated: TenantBranding) => {
        queryClient.setQueryData(tenantKeys.branding(tenantId), updated);
        void queryClient.invalidateQueries({ queryKey: tenantKeys.context(tenantId) });
      },
    },
    options,
  );
}

/**
 * React hook for verify tenant custom domain.
 */
export function useVerifyTenantCustomDomain(
  tenantId: string,
  options?: MutationOverrides<TenantBranding, { bypassVerification?: boolean } | void>,
) {
  const queryClient = useQueryClient();

  return useAppMutation(
    {
      mutationFn: (variables?: { bypassVerification?: boolean } | void) =>
        verifyTenantCustomDomain(tenantId, variables?.bypassVerification),
      onSuccess: (updated: TenantBranding) => {
        queryClient.setQueryData(tenantKeys.branding(tenantId), updated);
        void queryClient.invalidateQueries({ queryKey: tenantKeys.context(tenantId) });
      },
    },
    options,
  );
}

/**
 * React hook for save tenant email config.
 */
export function useSaveTenantEmailConfig(
  tenantId: string,
  options?: MutationOverrides<void, TenantEmailConfig>,
) {
  const queryClient = useQueryClient();

  return useAppMutation(
    {
      mutationFn: (input: TenantEmailConfig) => saveTenantEmailConfig(tenantId, input),
      onSuccess: (_: void, input: TenantEmailConfig) => {
        queryClient.setQueryData(tenantKeys.emailConfig(tenantId), input);
      },
    },
    options,
  );
}

/**
 * React hook for test tenant email config.
 */
export function useTestTenantEmailConfig(
  tenantId: string,
  options?: MutationOverrides<{ success: boolean; message: string }, TestEmailInput>,
) {
  return useAppMutation(
    {
      mutationFn: (input: TestEmailInput) => testTenantEmailConfig(tenantId, input),
    },
    options,
  );
}

/**
 * React hook for update tenant.
 */
export function useUpdateTenant(
  tenantId: string,
  options?: MutationOverrides<Tenant, UpdateTenantInput>,
) {
  const queryClient = useQueryClient();

  return useAppMutation(
    {
      mutationFn: (input: UpdateTenantInput) => updateTenant(tenantId, input),
      onSuccess: (updated: Tenant) => {
        queryClient.setQueryData<Tenant[]>(
          tenantKeys.list(),
          (old = []) => old?.map((t) => (t?.id === tenantId ? { ...t, ...updated } : t)) ?? [],
        );
      },
    },
    options,
  );
}

/**
 * React hook for change tenant slug.
 */
export function useChangeTenantSlug(
  tenantId: string,
  options?: MutationOverrides<Tenant, { slug: string }>,
) {
  const queryClient = useQueryClient();

  return useAppMutation(
    {
      mutationFn: ({ slug }: { slug: string }) => changeTenantSlug(tenantId, slug),
      onSuccess: (updated: Tenant) => {
        queryClient.setQueryData<Tenant[]>(
          tenantKeys.list(),
          (old = []) => old?.map((t) => (t?.id === tenantId ? { ...t, ...updated } : t)) ?? [],
        );
        void queryClient.invalidateQueries({ queryKey: tenantKeys.detail(tenantId) });
      },
    },
    options,
  );
}

/**
 * Handles tenant modules query options.
 */
export const tenantModulesQueryOptions = (tenantId: string) =>
  queryOptions({
    queryKey: tenantKeys.modules(tenantId),
    queryFn: ({ signal }) => getTenantModules(tenantId, signal),
    enabled: Boolean(tenantId),
    staleTime: 60 * 1000,
  });

/**
 * React hook for tenant modules.
 */
export function useTenantModules(
  tenantId?: string | null,
  options?: QueryOverrides<TenantModule[]>,
) {
  return useAppQuery<TenantModule[]>(tenantModulesQueryOptions(tenantId ?? ""), options);
}

/**
 * React hook for toggle tenant module.
 */
export function useToggleTenantModule(
  tenantId: string,
  options?: MutationOverrides<void, { moduleId: string; isEnabled: boolean }>,
) {
  const queryClient = useQueryClient();

  return useAppMutation(
    {
      mutationFn: ({ moduleId, isEnabled }: { moduleId: string; isEnabled: boolean }) =>
        toggleTenantModule(tenantId, moduleId, isEnabled),
      onSuccess: (_: void, { moduleId, isEnabled }: { moduleId: string; isEnabled: boolean }) => {
        queryClient.setQueryData<
          { id: string; key: string; name: string; description?: string; isEnabled: boolean }[]
        >(
          tenantKeys.modules(tenantId),
          (old = []) => old?.map((m) => (m?.id === moduleId ? { ...m, isEnabled } : m)) ?? [],
        );
      },
    },
    options,
  );
}

/**
 * React hook for transfer tenant ownership.
 */
export function useTransferTenantOwnership(
  tenantId: string,
  options?: MutationOverrides<
    { newOwnerId: string; formerOwnerRole: string; message: string },
    { memberId: string; newRoleForFormerOwner?: string }
  >,
) {
  const queryClient = useQueryClient();

  return useAppMutation(
    {
      mutationFn: ({
        memberId,
        newRoleForFormerOwner,
      }: {
        memberId: string;
        newRoleForFormerOwner?: string;
      }) => transferTenantOwnership(tenantId, memberId, newRoleForFormerOwner),
      onSuccess: () => {
        void queryClient.invalidateQueries({ queryKey: tenantKeys.members(tenantId) });
        void queryClient.invalidateQueries({ queryKey: tenantKeys.all });
      },
    },
    options,
  );
}

/**
 * React hook for tenant URL settings.
 */
export function useTenantUrlSettings(
  tenantId?: string | null,
  options?: QueryOverrides<TenantUrlSettings>,
) {
  return useAppQuery<TenantUrlSettings>(tenantUrlSettingsQueryOptions(tenantId ?? ""), {
    enabled: Boolean(tenantId),
    ...options,
  });
}

/**
 * React hook for update tenant URL settings.
 */
export function useUpdateTenantUrlSettings(
  tenantId: string,
  options?: MutationOverrides<TenantUrlSettings, UpdateTenantUrlSettingsInput>,
) {
  const queryClient = useQueryClient();

  return useAppMutation(
    {
      mutationFn: (input: UpdateTenantUrlSettingsInput) => updateTenantUrlSettings(tenantId, input),
      onSuccess: (data: TenantUrlSettings) => {
        queryClient.setQueryData(tenantKeys.urlSettings(tenantId), data);
        void queryClient.invalidateQueries({ queryKey: tenantKeys.branding(tenantId) });
        void queryClient.invalidateQueries({ queryKey: tenantKeys.context(tenantId) });
        void queryClient.invalidateQueries({ queryKey: tenantKeys.detail(tenantId) });
      },
    },
    options,
  );
}

/**
 * React hook for delete tenant custom domain.
 */
export function useDeleteTenantCustomDomain(
  tenantId: string,
  options?: MutationOverrides<TenantUrlSettings, void>,
) {
  const queryClient = useQueryClient();

  return useAppMutation(
    {
      mutationFn: () => deleteTenantCustomDomain(tenantId),
      onSuccess: (data: TenantUrlSettings) => {
        queryClient.setQueryData(tenantKeys.urlSettings(tenantId), data);
        void queryClient.invalidateQueries({ queryKey: tenantKeys.branding(tenantId) });
        void queryClient.invalidateQueries({ queryKey: tenantKeys.context(tenantId) });
        void queryClient.invalidateQueries({ queryKey: tenantKeys.detail(tenantId) });
      },
    },
    options,
  );
}

/**
 * React hook for check tenant slug.
 */
export function useCheckTenantSlug(slug?: string) {
  const normalized = slug?.trim().toLowerCase() ?? "";
  const isValid = normalized.length >= 3 && /^[a-z0-9-]+$/.test(normalized);

  return useAppQuery<{ slug: string; available: boolean }>(
    queryOptions({
      queryKey: ["tenants", "check-slug", normalized],
      queryFn: ({ signal }) => checkTenantSlug(normalized, signal),
      enabled: isValid,
      staleTime: 30 * 1000,
      retry: false,
    }),
  );
}

/**
 * React hook for check member email.
 */
export function useCheckMemberEmail(tenantId?: string | null, email?: string) {
  const normalized = email?.trim().toLowerCase() ?? "";
  const isValid = Boolean(tenantId && normalized && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized));

  return useAppQuery<{ email: string; available: boolean; existsInWorkspace: boolean }>(
    queryOptions({
      queryKey: ["tenants", tenantId ?? "", "check-email", normalized],
      queryFn: ({ signal }) => checkMemberEmail(tenantId!, normalized, signal),
      enabled: isValid,
      staleTime: 30 * 1000,
      retry: false,
    }),
  );
}

// ─── Workspace Settings & Security Policies ─────────────────────────────────

/**
 * Handles tenant settings query options.
 */
export const tenantSettingsQueryOptions = (tenantId: string) =>
  queryOptions({
    queryKey: tenantKeys.settings(tenantId),
    queryFn: ({ signal }) => getTenantSettings(tenantId, signal),
    enabled: Boolean(tenantId),
    staleTime: 60 * 1000,
  });

/**
 * React hook for tenant settings.
 */
export function useTenantSettings(tenantId: string) {
  return useAppQuery<TenantSettings>(tenantSettingsQueryOptions(tenantId));
}

/**
 * React hook for update tenant settings.
 */
export function useUpdateTenantSettings(
  tenantId: string,
  options?: MutationOverrides<TenantSettings, Partial<TenantSettings>>,
) {
  const queryClient = useQueryClient();

  return useAppMutation(
    {
      mutationFn: (input: Partial<TenantSettings>) => updateTenantSettings(tenantId, input),
      onSuccess: (data: TenantSettings) => {
        queryClient.setQueryData(tenantKeys.settings(tenantId), data);
        void queryClient.invalidateQueries({ queryKey: tenantKeys.detail(tenantId) });
        void queryClient.invalidateQueries({ queryKey: tenantKeys.context(tenantId) });
      },
    },
    options,
  );
}

/**
 * Handles tenant security policy query options.
 */
export const tenantSecurityPolicyQueryOptions = (tenantId: string) =>
  queryOptions({
    queryKey: tenantKeys.securityPolicy(tenantId),
    queryFn: ({ signal }) => getTenantSecurityPolicy(tenantId, signal),
    staleTime: 60 * 1000,
  });

/**
 * React hook for tenant security policy.
 */
export function useTenantSecurityPolicy(tenantId: string) {
  return useAppQuery(tenantSecurityPolicyQueryOptions(tenantId));
}

/**
 * React hook for update tenant security policy.
 */
export function useUpdateTenantSecurityPolicy(
  tenantId: string,
  options?: MutationOverrides<TenantSecurityPolicy, Partial<TenantSecurityPolicy>>,
) {
  const queryClient = useQueryClient();

  return useAppMutation(
    {
      mutationFn: (input: Partial<TenantSecurityPolicy>) =>
        updateTenantSecurityPolicy(tenantId, input),
      onSuccess: (data: TenantSecurityPolicy) => {
        queryClient.setQueryData(tenantKeys.securityPolicy(tenantId), data);
        void queryClient.invalidateQueries({ queryKey: tenantKeys.context(tenantId) });
      },
    },
    options,
  );
}

/**
 * React hook for tenant org chart.
 */
export function useTenantOrgChart(tenantId?: string | null) {
  return useAppQuery<OrgChartResponse>({
    queryKey: tenantKeys.orgChart(tenantId ?? ""),
    queryFn: ({ signal }: { signal?: AbortSignal }) =>
      tenantId
        ? getTenantOrgChart(tenantId, signal)
        : Promise.reject(new Error("No active tenant")),
    enabled: Boolean(tenantId),
    staleTime: 60 * 1000,
  });
}

/**
 * React hook for validate member import.
 */
export function useValidateMemberImport(tenantId?: string | null) {
  return useAppMutation<ValidateImportResult, Error, ImportMemberRow[]>({
    mutationFn: (rows: ImportMemberRow[]) => {
      if (!tenantId) throw new Error("Missing active tenant");
      return validateMemberImport(tenantId, rows);
    },
  });
}

/**
 * React hook for queue member import.
 */
export function useQueueMemberImport(tenantId?: string | null) {
  return useAppMutation<MemberImportJob, Error, ImportMemberRow[]>({
    mutationFn: (rows: ImportMemberRow[]) => {
      if (!tenantId) throw new Error("Workspace context is required");
      return queueMemberImport(tenantId, rows);
    },
  });
}

/**
 * React hook for member import job.
 */
export function useMemberImportJob(tenantId?: string | null, jobId?: string | null) {
  return useAppQuery<MemberImportJob>(
    queryOptions<MemberImportJob>({
      queryKey: [...tenantKeys.all, tenantId, "member-import", jobId],
      queryFn: ({ signal }) => {
        if (!tenantId || !jobId) throw new Error("Import context is required");
        return getMemberImportJob(tenantId, jobId, signal);
      },
      enabled: Boolean(tenantId && jobId),
      staleTime: 0,
      refetchInterval: (query) =>
        query.state.data?.state === "completed" || query.state.data?.state === "failed"
          ? false
          : 1500,
    }),
  );
}

/**
 * React hook for execute member import.
 */
export function useExecuteMemberImport(tenantId?: string | null) {
  const queryClient = useQueryClient();

  return useAppMutation<
    ExecuteImportResult,
    Error,
    {
      rows: ImportMemberRow[];
      sendInviteEmails?: boolean;
    }
  >({
    mutationFn: ({
      rows,
      sendInviteEmails = true,
    }: {
      rows: ImportMemberRow[];
      sendInviteEmails?: boolean;
    }) => {
      if (!tenantId) throw new Error("Missing active tenant");
      return executeMemberImport(tenantId, rows, sendInviteEmails);
    },
    onSuccess: () => {
      if (!tenantId) return;
      void queryClient.invalidateQueries({ queryKey: tenantKeys.members(tenantId) });
      void queryClient.invalidateQueries({ queryKey: tenantKeys.orgChart(tenantId) });
    },
  });
}
