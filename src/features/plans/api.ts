import { api, http } from "@/lib/api/http";
import { buildQueryString } from "@/lib/utils";

import {
  catalogPlanSchema,
  tenantBillingOverviewSchema,
  type AssignSubscriptionInput,
  type ChangeSubscriptionInput,
  type CreatePlanInput,
  type EntitlementDefinition,
  type Plan,
  type PlanFilters,
  type PlatformSubscriptionItem,
  type PlatformSubscriptionsResponse,
  type SubscriptionFilters,
  type TenantEntitlementOverrideInput,
  type TenantEntitlementOverrideResult,
  type TenantSubscription,
  type UpdatePlanInput,
} from "./schemas";

/**
 * Retrieves public plans.
 */
export async function getPublicPlans(signal?: AbortSignal): Promise<Plan[]> {
  const plans = await api.get<unknown>("/plans", { signal });
  return catalogPlanSchema.array().parse(plans);
}

/**
 * Retrieves platform plans.
 */
export async function getPlatformPlans(
  params?: Partial<PlanFilters> & { includeInactive?: boolean },
  signal?: AbortSignal,
): Promise<Plan[]> {
  const qs = buildQueryString(
    {
      includeInactive: params?.includeInactive ? true : undefined,
      search: params?.search,
      status: params?.status,
      billingInterval: params?.billingInterval,
      currency: params?.currency,
      entitlement: params?.entitlement,
      minPriceMinor: params?.minPrice,
      maxPriceMinor: params?.maxPrice,
    },
    ["minPriceMinor"],
  );
  const plans = await api.get<unknown>(`/billing/platform/plans${qs}`, { signal });
  return catalogPlanSchema.array().parse(plans);
}

/**
 * Creates plan.
 */
export async function createPlan(input: CreatePlanInput): Promise<Plan> {
  const { priceCents, currency, entitlements, ...rest } = input;
  const pricePayload =
    input.billingInterval === "ANNUAL"
      ? { priceMonthlyMinor: 0, priceYearlyMinor: priceCents }
      : { priceMonthlyMinor: priceCents, priceYearlyMinor: priceCents * 10 };
  const limits = {
    maxMembers: entitlements?.maxMembers ?? null,
    maxStorageBytes: entitlements?.maxStorageMb ? entitlements.maxStorageMb * 1024 * 1024 : null,
    maxCustomRoles: entitlements?.hasCustomRoles ? null : 0,
    urlAccess: { path: true as const, subdomain: true, customDomain: false },
  };
  return api.post<Plan>("/billing/platform/plans", {
    ...rest,
    ...pricePayload,
    currency: currency.trim().toUpperCase(),
    limits,
    entitlements,
  });
}

/**
 * Updates plan.
 */
export async function updatePlan(id: string, input: UpdatePlanInput): Promise<Plan> {
  const { priceCents, currency, ...rest } = input;
  const pricePayload =
    input.billingInterval === "ANNUAL"
      ? { priceYearlyMinor: priceCents }
      : { priceMonthlyMinor: priceCents };
  return api.patch<Plan>(`/billing/platform/plans/${id}`, {
    ...rest,
    ...pricePayload,
    currency: currency.trim().toUpperCase(),
  });
}

/**
 * Retrieves tenant subscription.
 */
export async function getTenantSubscription(
  signal?: AbortSignal,
): Promise<TenantSubscription | null> {
  const overview = await api.get<unknown>("/plans/subscription", { signal });
  return tenantBillingOverviewSchema.parse(overview);
}

/**
 * Handles change tenant subscription.
 */
export async function changeTenantSubscription(
  input: ChangeSubscriptionInput,
): Promise<TenantSubscription> {
  return api.post<TenantSubscription>("/plans/subscription/change", input);
}

/**
 * Assigns platform subscription.
 */
export async function assignPlatformSubscription(
  input: AssignSubscriptionInput,
): Promise<TenantSubscription> {
  return api.post<TenantSubscription>("/plans/platform/subscriptions/assign", input);
}

type FlatPlatformSubscription = PlatformSubscriptionItem["subscription"] & {
  tenantName?: string;
  tenantSlug?: string;
  planKey?: string;
  planName?: string;
  priceMonthlyMinor?: number;
  currency?: string;
};

function normalizePlatformSubscription(
  item: PlatformSubscriptionItem | FlatPlatformSubscription,
): PlatformSubscriptionItem {
  if ("subscription" in item && item.subscription) {
    return item;
  }
  const flat = item as FlatPlatformSubscription;
  return {
    subscription: flat,
    tenant: {
      id: flat.tenantId,
      name: flat.tenantName ?? "",
      slug: flat.tenantSlug ?? "",
    },
    plan: {
      id: flat.planId,
      key: flat.planKey ?? "",
      name: flat.planName ?? "",
      priceMonthlyMinor: flat.priceMonthlyMinor ?? 0,
      currency: flat.currency ?? "INR",
    },
  };
}

/**
 * Retrieves platform subscriptions.
 */
export async function getPlatformSubscriptions(
  params?: SubscriptionFilters,
  signal?: AbortSignal,
): Promise<PlatformSubscriptionsResponse> {
  const qs = buildQueryString({
    search: params?.search,
    status: params?.status,
    billingInterval: params?.billingInterval,
    provider: params?.provider,
    complimentary: params?.complimentary,
    planKey: params?.planKey,
  });
  const { data: res } = await http.get<
    | Array<PlatformSubscriptionItem | FlatPlatformSubscription>
    | {
        subscriptions?: Array<PlatformSubscriptionItem | FlatPlatformSubscription>;
        items?: Array<PlatformSubscriptionItem | FlatPlatformSubscription>;
        data?: Array<PlatformSubscriptionItem | FlatPlatformSubscription>;
        total?: number;
        page?: number;
        limit?: number;
        meta?: { total?: number; page?: number; limit?: number };
      }
  >(`/plans/platform/subscriptions${qs}`, { signal });

  const rawList = Array.isArray(res)
    ? res
    : Array.isArray(res?.subscriptions)
      ? res.subscriptions
      : Array.isArray(res?.items)
        ? res.items
        : Array.isArray(res?.data)
          ? res.data
          : [];

  return {
    subscriptions: rawList.map(normalizePlatformSubscription),
    total: Array.isArray(res) ? res.length : (res?.meta?.total ?? res?.total ?? rawList.length),
    page: Array.isArray(res) ? 1 : (res?.meta?.page ?? res?.page ?? 1),
    limit: Array.isArray(res) ? rawList.length || 20 : (res?.meta?.limit ?? res?.limit ?? 20),
  };
}

/**
 * Sets tenant entitlement override.
 */
export async function setTenantEntitlementOverride(
  tenantId: string,
  input: TenantEntitlementOverrideInput,
): Promise<TenantEntitlementOverrideResult> {
  return api.post<TenantEntitlementOverrideResult>(
    `/plans/platform/tenants/${tenantId}/entitlements/override`,
    input,
  );
}

/**
 * Removes tenant entitlement override.
 */
export async function removeTenantEntitlementOverride(
  tenantId: string,
  key: string,
): Promise<{ success: boolean }> {
  return api.delete<{ success: boolean }>(
    `/plans/platform/tenants/${tenantId}/entitlements/override/${key}`,
  );
}

/**
 * Retrieves entitlement definitions.
 */
export async function getEntitlementDefinitions(
  signal?: AbortSignal,
): Promise<EntitlementDefinition[]> {
  return api.get<EntitlementDefinition[]>("/plans/platform/entitlements", { signal });
}
