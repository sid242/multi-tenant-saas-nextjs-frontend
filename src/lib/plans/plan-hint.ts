export const BILLING_INTERVALS = ["monthly", "yearly"] as const;
export type BillingInterval = (typeof BILLING_INTERVALS)[number];

export const PLAN_HINT_STORAGE_KEY = "saas.pending_plan_hint";

export interface PlanHint {
  planKey: string;
  interval: BillingInterval;
  couponCode?: string;
}

export interface PlanHintCandidate {
  key: string;
  isPublic?: boolean;
  isActive?: boolean;
}

/**
 * Parses a URL/UI billing interval value into the canonical `'monthly' | 'yearly'` union.
 * Returns `undefined` for unrecognized values.
 */
export function parseBillingInterval(value: unknown): BillingInterval | undefined {
  if (typeof value !== "string") return undefined;
  const normalized = value.trim().toLowerCase();
  if (normalized === "monthly" || normalized === "month") return "monthly";
  if (normalized === "yearly" || normalized === "annual" || normalized === "year") return "yearly";
  return undefined;
}

/**
 * Maps a UI billing interval to the backend checkout DTO enum (`'MONTHLY' | 'ANNUAL'`).
 */
export function toApiBillingInterval(interval: BillingInterval): "MONTHLY" | "ANNUAL" {
  return interval === "yearly" ? "ANNUAL" : "MONTHLY";
}

/**
 * Normalizes a raw plan key candidate (e.g. `'pro'` -> `'PRO'`).
 * Returns `undefined` if empty or malformed.
 */
export function normalizePlanKey(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim().toUpperCase();
  if (!trimmed || trimmed.length > 50 || !/^[A-Z0-9_-]+$/.test(trimmed)) return undefined;
  return trimmed;
}

/**
 * Validates a plan hint against a list of public active plans (when available).
 * Silently drops invalid values.
 */
export function validatePlanHint(
  rawPlan: unknown,
  rawInterval: unknown,
  publicPlans?: PlanHintCandidate[],
  rawCoupon?: unknown,
): PlanHint | null {
  const planKey = normalizePlanKey(rawPlan);
  if (!planKey) return null;

  if (publicPlans && publicPlans.length > 0) {
    const exists = publicPlans.some(
      (p) => p.isPublic !== false && p.isActive !== false && p.key.toUpperCase() === planKey,
    );
    if (!exists) return null;
  }

  const interval = parseBillingInterval(rawInterval) ?? "monthly";
  const couponCode = typeof rawCoupon === "string" ? rawCoupon.trim().toUpperCase() : undefined;
  return {
    planKey,
    interval,
    ...(couponCode && /^[A-Z0-9_-]{3,32}$/.test(couponCode) ? { couponCode } : {}),
  };
}

/**
 * Reads a plan hint from URLSearchParams-like object.
 */
export function readPlanHintFromSearchParams(
  params: { get(name: string): string | null } | null | undefined,
  publicPlans?: PlanHintCandidate[],
): PlanHint | null {
  if (!params) return null;
  return validatePlanHint(
    params.get("plan"),
    params.get("interval"),
    publicPlans,
    params.get("coupon"),
  );
}

/**
 * Persists a plan hint in browser sessionStorage as a fallback across auth steps.
 */
export function writeSessionPlanHint(hint: PlanHint | null | undefined): void {
  if (typeof window === "undefined") return;
  try {
    if (!hint) {
      window.sessionStorage.removeItem(PLAN_HINT_STORAGE_KEY);
      return;
    }
    window.sessionStorage.setItem(PLAN_HINT_STORAGE_KEY, JSON.stringify(hint));
  } catch {
    /* ignore storage failures in private browsing */
  }
}

/**
 * Reads and validates the plan hint from browser sessionStorage.
 */
export function readSessionPlanHint(publicPlans?: PlanHintCandidate[]): PlanHint | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(PLAN_HINT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as {
      planKey?: unknown;
      interval?: unknown;
      couponCode?: unknown;
    } | null;
    return validatePlanHint(parsed?.planKey, parsed?.interval, publicPlans, parsed?.couponCode);
  } catch {
    return null;
  }
}

/**
 * Clears the stored plan hint from browser sessionStorage.
 */
export function clearSessionPlanHint(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(PLAN_HINT_STORAGE_KEY);
  } catch {
    /* ignore */
  }
}

/**
 * Appends `plan` and `interval` query params to a path if a valid hint is present.
 */
export function appendPlanHintParams(
  path: string,
  hint: PlanHint | null | undefined,
  extraParams?: Record<string, string | undefined | null>,
): string {
  const [base = "", existingQuery = ""] = path.split("?");
  const search = new URLSearchParams(existingQuery);
  if (hint?.planKey) {
    search.set("plan", hint.planKey);
    search.set("interval", hint.interval);
    if (hint.couponCode) search.set("coupon", hint.couponCode);
  }
  if (extraParams) {
    for (const [k, v] of Object.entries(extraParams)) {
      if (v) search.set(k, v);
    }
  }
  const qs = search.toString();
  return qs ? `${base}?${qs}` : base;
}
