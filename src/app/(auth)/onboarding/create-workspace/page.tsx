"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRightIcon,
  Building2Icon,
  CheckCircle2Icon,
  Loader2Icon,
  SparklesIcon,
  XCircleIcon,
} from "lucide-react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AUTH_ROUTES, ROUTES } from "@/config/routes";
import {
  appendPlanHintParams,
  BILLING_INTERVALS,
  clearSessionPlanHint,
  readPlanHintFromSearchParams,
  readSessionPlanHint,
  usePublicPlans,
  validatePlanHint,
  writeSessionPlanHint,
  type BillingInterval,
  type Plan,
} from "@/features/plans";
import { checkTenantSlug, createTenant, getSignupIntent, getTenants } from "@/features/tenants/api";
import { getErrorMessage, isApiError } from "@/lib/api/errors";
import { formatMinorCurrency } from "@/lib/format";
import {
  executePostLoginRouting,
  routeAfterLogin,
  type UserMembershipSummary,
} from "@/lib/tenancy/after-login";

const SLUG_REGEX = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;

function slugifyName(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
}

function getPlanPriceDisplay(plan: Plan, interval: BillingInterval): string {
  if (plan.key === "ENTERPRISE") return "Custom pricing";
  const amount =
    interval === "yearly"
      ? (plan.priceYearlyMinor ?? (plan.priceMonthlyMinor ?? plan.priceCents ?? 0) * 12)
      : (plan.priceMonthlyMinor ?? plan.priceCents ?? 0);
  if (amount <= 0) return "Free";
  return `${formatMinorCurrency(amount, plan.currency ?? "INR")}/${interval === "yearly" ? "yr" : "mo"}`;
}

function CreateWorkspaceContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data: publicPlans } = usePublicPlans();

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [slugCheck, setSlugCheck] = useState<{
    slug: string;
    status: "checking" | "available" | "taken";
  } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const localHint = useMemo(() => {
    const fromParams = readPlanHintFromSearchParams(searchParams, publicPlans);
    if (fromParams) return fromParams;
    return readSessionPlanHint(publicPlans);
  }, [searchParams, publicPlans]);

  const { data: serverIntent } = useQuery({
    queryKey: ["tenants", "signup-intent"],
    queryFn: ({ signal }) => getSignupIntent(signal),
    enabled: !localHint,
    staleTime: 60_000,
    retry: false,
  });

  const initialHint = useMemo(() => {
    if (localHint) return localHint;
    if (serverIntent) {
      return validatePlanHint(
        serverIntent.planKey,
        serverIntent.interval,
        publicPlans,
        serverIntent.couponCode,
      );
    }
    return null;
  }, [localHint, serverIntent, publicPlans]);

  const [userPlanKey, setUserPlanKey] = useState<string | null>(null);
  const [userInterval, setUserInterval] = useState<BillingInterval | null>(null);
  const selectedPlanKey = userPlanKey ?? initialHint?.planKey ?? "FREE";
  const selectedInterval = userInterval ?? initialHint?.interval ?? "monthly";

  const activePlans = useMemo(
    () => (publicPlans ?? []).filter((p) => p.isPublic && p.isActive),
    [publicPlans],
  );

  const selectedPlan = useMemo(
    () => activePlans.find((p) => p.key.toUpperCase() === selectedPlanKey.toUpperCase()) ?? null,
    [activePlans, selectedPlanKey],
  );

  const isEnterprise = selectedPlan?.key === "ENTERPRISE";
  const isPaidPlan =
    Boolean(selectedPlan) &&
    !isEnterprise &&
    selectedPlan!.key !== "FREE" &&
    (selectedInterval === "yearly"
      ? (selectedPlan!.priceYearlyMinor ??
        selectedPlan!.priceMonthlyMinor ??
        selectedPlan!.priceCents ??
        0)
      : (selectedPlan!.priceMonthlyMinor ?? selectedPlan!.priceCents ?? 0)) > 0;

  const cleanSlugInput = slug.trim().toLowerCase();
  const slugStatus: "idle" | "checking" | "available" | "taken" | "invalid" = !cleanSlugInput
    ? "idle"
    : !SLUG_REGEX.test(cleanSlugInput) || cleanSlugInput.length < 2
      ? "invalid"
      : slugCheck?.slug === cleanSlugInput
        ? slugCheck.status
        : "checking";

  // Debounced slug availability check
  useEffect(() => {
    const clean = slug.trim().toLowerCase();
    if (!clean || !SLUG_REGEX.test(clean) || clean.length < 2) {
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await checkTenantSlug(clean, controller.signal);
        setSlugCheck({ slug: clean, status: res?.available ? "available" : "taken" });
      } catch {
        if (!controller.signal.aborted) {
          setSlugCheck(null);
        }
      }
    }, 350);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [slug]);

  const continueWithWorkspace = async (membership: UserMembershipSummary) => {
    const currentHost = typeof window !== "undefined" ? window.location.host : "";
    const validated = validatePlanHint(
      selectedPlanKey,
      selectedInterval,
      activePlans,
      initialHint?.couponCode,
    );

    if (isPaidPlan && validated) {
      writeSessionPlanHint(validated);
      const billingPath = appendPlanHintParams(ROUTES.tenant(membership.slug).BILLING, validated, {
        checkout: "1",
        onboarding: "1",
      });
      const result = routeAfterLogin([membership], currentHost, billingPath, membership.slug);
      await executePostLoginRouting(result, router);
      return;
    }

    clearSessionPlanHint();
    const dashboardPath = ROUTES.tenant(membership.slug).DASHBOARD;
    const result = routeAfterLogin([membership], currentHost, dashboardPath, membership.slug);
    await executePostLoginRouting(result, router);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || isEnterprise) return;

    const cleanName = name.trim();
    const cleanSlug = slug.trim().toLowerCase();
    if (cleanName.length < 2) {
      setError("Workspace name must be at least 2 characters.");
      return;
    }
    if (!SLUG_REGEX.test(cleanSlug) || cleanSlug.length < 2) {
      setError("Workspace URL slug must be at least 2 lowercase letters, numbers, or hyphens.");
      return;
    }
    if (slugStatus === "taken") {
      setError("That workspace URL is already taken. Please choose another.");
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const created = await createTenant({ name: cleanName, slug: cleanSlug });
      await continueWithWorkspace({
        tenantId: created.id,
        slug: created.slug,
        name: created.name,
        canonicalBase: created.canonicalBase ?? "",
        status: "ACTIVE",
      });
    } catch (err: unknown) {
      // Double-click safety: if 409 conflict right after submit, check if workspace now belongs to us
      if (isApiError(err, 409)) {
        try {
          const existingList = await getTenants();
          const owned = existingList.find((t) => t.slug.toLowerCase() === cleanSlug);
          if (owned) {
            await continueWithWorkspace({
              tenantId: owned.id,
              slug: owned.slug,
              name: owned.name,
              canonicalBase: owned.canonicalBase ?? "",
              status: "ACTIVE",
            });
            return;
          }
        } catch {
          /* fall through to normal error display */
        }
      }
      setSubmitting(false);
      setError(getErrorMessage(err) || "Failed to create workspace. Please try again.");
    }
  };

  return (
    <div className="flex items-center justify-center">
      <Card className="w-full max-w-lg">
        <CardHeader className="text-center">
          <div className="bg-primary/10 text-primary mx-auto mb-3 flex size-12 items-center justify-center rounded-xl">
            <Building2Icon className="size-6" />
          </div>
          <CardTitle className="text-2xl font-bold tracking-tight">Create Your Workspace</CardTitle>
          <CardDescription>Set up your organization workspace to get started.</CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-5">
            {error ? (
              <Alert variant="destructive">
                <AlertDescription className="text-xs">{error}</AlertDescription>
              </Alert>
            ) : null}

            <div className="space-y-2">
              <Label htmlFor="workspace-name">Workspace Name</Label>
              <Input
                id="workspace-name"
                placeholder="Acme Corporation"
                value={name}
                onChange={(e) => {
                  const nextName = e.target.value;
                  setName(nextName);
                  if (!slugTouched) {
                    setSlug(slugifyName(nextName));
                  }
                }}
                disabled={submitting}
                required
                autoFocus
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="workspace-slug">Workspace URL</Label>
              <div className="flex items-center gap-2">
                <span className="text-muted-foreground text-sm select-none">/w/</span>
                <Input
                  id="workspace-slug"
                  placeholder="acme-corp"
                  value={slug}
                  onChange={(e) => {
                    setSlugTouched(true);
                    setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""));
                  }}
                  disabled={submitting}
                  required
                />
              </div>
              <div className="flex min-h-4 items-center gap-1.5 text-xs">
                {slugStatus === "checking" && (
                  <span className="text-muted-foreground flex items-center gap-1">
                    <Loader2Icon className="size-3 animate-spin" /> Checking availability…
                  </span>
                )}
                {slugStatus === "available" && (
                  <span className="text-success flex items-center gap-1">
                    <CheckCircle2Icon className="size-3" /> Available
                  </span>
                )}
                {slugStatus === "taken" && (
                  <span className="text-destructive flex items-center gap-1">
                    <XCircleIcon className="size-3" /> Already taken
                  </span>
                )}
                {slugStatus === "invalid" && (
                  <span className="text-destructive">
                    Use 2–63 lowercase letters, numbers, or hyphens.
                  </span>
                )}
              </div>
            </div>

            {/* Selected Plan Summary & Switcher */}
            <div className="bg-muted/40 space-y-3 rounded-xl border p-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <SparklesIcon className="text-primary size-4" />
                  <span className="text-sm font-semibold">Selected Plan</span>
                </div>
                <div className="flex items-center gap-1 rounded-lg border p-0.5 text-xs">
                  {BILLING_INTERVALS.map((iv) => (
                    <button
                      key={iv}
                      type="button"
                      onClick={() => setUserInterval(iv)}
                      className={`rounded-md px-2.5 py-1 font-medium capitalize transition-colors ${
                        selectedInterval === iv
                          ? "bg-primary text-primary-foreground"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {iv}
                    </button>
                  ))}
                </div>
              </div>

              {activePlans.length > 0 ? (
                <div className="grid gap-2">
                  {activePlans.map((plan) => {
                    const isSelected = plan.key.toUpperCase() === selectedPlanKey.toUpperCase();
                    return (
                      <button
                        key={plan.id}
                        type="button"
                        onClick={() => setUserPlanKey(plan.key)}
                        className={`flex items-center justify-between rounded-lg border px-3 py-2 text-left text-sm transition-colors ${
                          isSelected
                            ? "border-primary bg-primary/5 ring-primary/20 ring-1"
                            : "border-border/70 hover:bg-muted/60"
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <span className="font-medium">{plan.name}</span>
                          {plan.badge ? (
                            <Badge variant="secondary" className="text-[10px]">
                              {plan.badge}
                            </Badge>
                          ) : null}
                        </div>
                        <span className="text-muted-foreground text-xs font-medium">
                          {getPlanPriceDisplay(plan, selectedInterval)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <p className="text-muted-foreground text-xs">
                  Starting on the Free plan. You can upgrade anytime from workspace billing.
                </p>
              )}

              {isEnterprise ? (
                <Alert>
                  <AlertDescription className="text-xs">
                    Enterprise plans require custom onboarding.{" "}
                    <a
                      href="mailto:sales@example.com?subject=Enterprise%20Plan%20Inquiry"
                      className="font-medium underline"
                    >
                      Contact sales
                    </a>{" "}
                    or choose Free / Pro to start immediately.
                  </AlertDescription>
                </Alert>
              ) : isPaidPlan ? (
                <p className="text-muted-foreground text-xs">
                  Your workspace will be created first, then Razorpay checkout will open to activate{" "}
                  <span className="text-foreground font-medium">{selectedPlan?.name}</span>.
                </p>
              ) : null}
            </div>

            <div className="flex items-center justify-between gap-3 pt-1">
              <Button variant="ghost" size="sm" asChild disabled={submitting}>
                <Link href={AUTH_ROUTES.SELECT_WORKSPACE}>Back</Link>
              </Button>
              <Button
                type="submit"
                disabled={
                  submitting || isEnterprise || slugStatus === "taken" || slugStatus === "invalid"
                }
                className="gap-2"
              >
                {submitting ? (
                  <>
                    <Loader2Icon className="size-4 animate-spin" />
                    Creating workspace…
                  </>
                ) : isPaidPlan ? (
                  <>
                    Create & Continue to Payment
                    <ArrowRightIcon className="size-4" />
                  </>
                ) : (
                  <>
                    Create Workspace
                    <ArrowRightIcon className="size-4" />
                  </>
                )}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

export default function CreateWorkspacePage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center py-12">
          <Loader2Icon className="text-muted-foreground size-6 animate-spin" />
        </div>
      }
    >
      <CreateWorkspaceContent />
    </Suspense>
  );
}
