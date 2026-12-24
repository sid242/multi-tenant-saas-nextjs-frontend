"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  Database,
  LockKeyhole,
  Minus,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";

import { EmptyState } from "@/components/molecules/empty-state";
import { ErrorState } from "@/components/molecules/error-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Typography } from "@/components/ui/typography";
import { AUTH_ROUTES, ROUTES } from "@/config/routes";
import { appendPlanHintParams, usePublicPlans, type BillingInterval } from "@/features/plans";
import { getTenants } from "@/features/tenants/api";
import { formatMinorCurrency, formatStorageLimit } from "@/lib/format";
import { cn } from "@/lib/utils";

gsap.registerPlugin(ScrollTrigger);

const WORKSPACE_GUARANTEES = [
  {
    icon: LockKeyhole,
    title: "Tenant isolation by default",
    text: "Dedicated or shared database isolation resolved per request.",
  },
  {
    icon: ShieldCheck,
    title: "RBAC + PBAC boundaries",
    text: "Combine module roles, user groups, and condition policies.",
  },
  {
    icon: Users,
    title: "Seat-aware onboarding",
    text: "Invite members cleanly within active plan seat limits.",
  },
  {
    icon: Database,
    title: "Audit-ready operations",
    text: "Track sensitive administrative actions and role updates.",
  },
] as const;

const PRICING_FAQS = [
  {
    q: "Can I switch plans or upgrade later?",
    a: "Yes. Workspace administrators can upgrade, downgrade, or change billing intervals from Workspace Settings, with entitlements taking effect immediately.",
  },
  {
    q: "What happens when our workspace reaches member seat limits?",
    a: "New invitations pause safely to prevent unexpected overage charges until an administrator upgrades to a plan with higher capacity.",
  },
  {
    q: "Are invoices itemized with tax details?",
    a: "Yes. Every invoice generated in Workspace Billing includes an itemized breakdown of subscription fees, line items, and applicable taxes.",
  },
  {
    q: "How does onboarding work for enterprise teams?",
    a: "Platform operators can provision dedicated workspaces, configure custom domains and SSO, and grant tailored plan quotas.",
  },
] as const;

/** Renders the pricing page component. */
export function PricingClient({ hasSession = false }: { hasSession?: boolean }) {
  const [isAnnual, setIsAnnual] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const { data: plans = [], isLoading, isError, refetch } = usePublicPlans();
  const { data: userTenants } = useQuery({
    queryKey: ["pricing", "user-tenants"],
    queryFn: ({ signal }) => getTenants(signal),
    enabled: hasSession,
    retry: false,
    staleTime: 60_000,
    meta: { silent: true },
  });
  const activeWorkspace = userTenants?.[0];
  const selectedInterval: BillingInterval = isAnnual ? "yearly" : "monthly";

  const filteredPlans = plans?.filter((p) => p?.isPublic !== false) ?? [];
  const spotlightKey = filteredPlans.some((p) => p?.key === "PRO") ? "PRO" : "ENTERPRISE";

  useEffect(() => {
    const root = rootRef.current;
    if (!root || isLoading || isError) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches) return;

    const ctx = gsap.context(() => {
      gsap.from("[data-pricing-animate]", {
        y: 20,
        opacity: 0,
        duration: 0.55,
        stagger: 0.07,
        ease: "power2.out",
        immediateRender: false,
        clearProps: "transform,opacity",
      });
    }, root);

    return () => ctx.revert();
  }, [isLoading, isError, plans.length]);

  return (
    <div ref={rootRef} className="relative overflow-hidden">
      {/* Warm atmospheric hero backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-120 bg-[radial-gradient(var(--border)_1px,transparent_1px)] opacity-45"
        style={{ backgroundSize: "24px 24px" }}
      />
      <div
        aria-hidden="true"
        className="bg-primary/10 pointer-events-none absolute -top-24 left-1/2 -z-10 h-96 w-full max-w-4xl -translate-x-1/2 rounded-full blur-3xl"
      />

      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 md:py-20 lg:px-8">
        {/* Hero Header */}
        <div data-pricing-animate="" className="mx-auto max-w-3xl space-y-5 text-center">
          <Badge
            variant="outline"
            className="border-primary/30 bg-primary/8 text-primary rounded-full px-3.5 py-1 text-xs font-semibold"
          >
            <Sparkles aria-hidden="true" className="size-3.5" />
            Predictable Workspace Pricing
          </Badge>
          <Typography
            variant="h1"
            weight="bold"
            className="text-4xl leading-tight tracking-tight text-balance sm:text-5xl"
          >
            One clear foundation for teams of every size
          </Typography>
          <Typography
            variant="p"
            color="muted"
            className="mx-auto max-w-2xl text-base leading-relaxed text-pretty sm:text-lg"
          >
            Every plan includes isolated tenant workspaces, modular access controls, and predictable
            seat and storage quotas—with zero surprise add-ons.
          </Typography>

          {/* Segmented Billing Interval Toggle */}
          <div className="flex flex-col items-center gap-2 pt-3">
            <div
              role="group"
              aria-label="Billing interval"
              className="bg-card border-border/80 shadow-specular inline-flex w-full max-w-sm items-center gap-1 rounded-2xl border p-1.5 sm:w-auto sm:max-w-none"
            >
              <button
                type="button"
                aria-pressed={!isAnnual}
                onClick={() => setIsAnnual(false)}
                className={cn(
                  "flex-1 cursor-pointer rounded-xl px-3 py-2 text-xs font-semibold transition-all sm:flex-initial sm:px-4 sm:text-sm",
                  !isAnnual
                    ? "bg-primary text-primary-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                Monthly
              </button>
              <button
                type="button"
                aria-pressed={isAnnual}
                onClick={() => setIsAnnual(true)}
                className={cn(
                  "inline-flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold transition-all sm:flex-initial sm:px-4 sm:text-sm",
                  isAnnual
                    ? "bg-primary text-primary-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <span>Annual</span>
                <Badge
                  variant={isAnnual ? "secondary" : "success"}
                  className="rounded-full px-2 py-0 text-xs"
                >
                  Save 20%
                </Badge>
              </button>
            </div>
            <Typography variant="help" as="span">
              {isAnnual
                ? "Billed annually — 20% discount applied across tiers."
                : "Monthly billing — switch to Annual anytime to save 20%."}
            </Typography>
          </div>
        </div>

        {/* Error / Empty States */}
        {isError && (
          <div className="mt-12">
            <ErrorState
              message="Plans unavailable. Please try loading the plan catalog again."
              onRetry={() => void refetch()}
            />
          </div>
        )}
        {!isLoading && !isError && filteredPlans.length === 0 && (
          <div className="mt-12">
            <EmptyState
              title="No public plans"
              description="Public plans will appear here when available."
            />
          </div>
        )}

        {/* Pricing Cards Grid */}
        <div className="mt-14 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {isLoading
            ? Array.from({ length: 3 }).map((_, i) => (
                <Card key={i} className="flex flex-col justify-between space-y-4 rounded-3xl p-6">
                  <Skeleton className="h-6 w-24" />
                  <Skeleton className="h-10 w-36" />
                  <div className="space-y-2 py-4">
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-4/5" />
                    <Skeleton className="h-4 w-3/5" />
                  </div>
                  <Skeleton className="h-11 w-full rounded-xl" />
                </Card>
              ))
            : filteredPlans.map((plan, index) => {
                const isSpotlight = plan?.key === spotlightKey;
                const isLastOddCard =
                  filteredPlans.length % 2 === 1 && index === filteredPlans.length - 1;
                const monthlyBaseMinor =
                  plan?.priceMonthlyMinor ??
                  (plan?.billingInterval === "ANNUAL"
                    ? Math.round((plan?.priceCents ?? 0) / 12)
                    : (plan?.priceCents ?? 0));
                const effectiveMinor = isAnnual
                  ? plan?.priceYearlyMinor
                    ? Math.round(plan.priceYearlyMinor / 12)
                    : Math.round(monthlyBaseMinor * 0.8)
                  : monthlyBaseMinor;
                const formattedEffectivePrice = formatMinorCurrency(
                  effectiveMinor,
                  plan?.currency ?? "USD",
                );
                const isUnlimitedMembers = plan?.limits?.maxMembers === null;
                const isUnlimitedStorage = plan?.limits?.maxStorageBytes === null;
                const storageDisplay = formatStorageLimit(
                  plan?.entitlements?.maxStorageMb ?? 1024,
                  {
                    unlimited: isUnlimitedStorage,
                  },
                );
                const memberDisplay = isUnlimitedMembers
                  ? "Unlimited"
                  : String(plan?.entitlements?.maxMembers ?? 5);
                const auditDays = plan?.entitlements?.hasAuditRetentionDays ?? 30;

                const targetHref = activeWorkspace?.slug
                  ? appendPlanHintParams(ROUTES.tenant(activeWorkspace.slug).BILLING, {
                      planKey: plan.key,
                      interval: selectedInterval,
                    })
                  : appendPlanHintParams(AUTH_ROUTES.REGISTER, {
                      planKey: plan.key,
                      interval: selectedInterval,
                    });

                return (
                  <Card
                    key={plan?.id}
                    data-pricing-animate=""
                    className={cn(
                      "relative flex flex-col justify-between overflow-hidden rounded-3xl transition-all duration-200 hover:-translate-y-1",
                      isLastOddCard && "md:col-span-2 lg:col-span-1",
                      isSpotlight
                        ? "border-primary bg-card ring-primary/20 shadow-xl ring-2"
                        : "border-border/80 bg-card shadow-specular hover:shadow-md",
                    )}
                  >
                    {isSpotlight && (
                      <div
                        aria-hidden="true"
                        className="from-primary/14 via-primary/5 pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b to-transparent"
                      />
                    )}

                    <div className="relative z-10">
                      <CardHeader className="space-y-4 pb-5">
                        <div className="flex items-center justify-between gap-2">
                          <Badge
                            variant={isSpotlight ? "default" : "outline"}
                            className="rounded-full px-3 py-0.5 font-mono text-xs uppercase"
                          >
                            {plan?.key}
                          </Badge>
                          {isSpotlight && (
                            <Badge variant="success" className="gap-1 rounded-full px-2.5 py-0.5">
                              <Sparkles aria-hidden="true" className="size-3" />
                              Recommended
                            </Badge>
                          )}
                        </div>

                        <div>
                          <CardTitle className="text-xl font-bold tracking-tight">
                            {plan?.name}
                          </CardTitle>
                          <CardDescription className="mt-1.5 min-h-10 text-xs leading-relaxed sm:text-sm">
                            {plan?.description ??
                              "Scalable foundation for expanding teams and organizations."}
                          </CardDescription>
                        </div>

                        <div className="border-border/70 border-y py-4">
                          <div className="flex items-baseline gap-1.5">
                            <span className="text-foreground text-4xl font-extrabold tracking-tight tabular-nums">
                              {formattedEffectivePrice}
                            </span>
                            <Typography variant="help" as="span">
                              {effectiveMinor === 0
                                ? "forever"
                                : isAnnual
                                  ? "/user/mo · billed yearly"
                                  : "/user/month"}
                            </Typography>
                          </div>
                        </div>

                        {/* Quota highlight pills */}
                        <div className="grid grid-cols-3 gap-2">
                          <div className="bg-muted/60 border-border/70 rounded-xl border p-2.5 text-center">
                            <Typography variant="help" as="span" className="block">
                              Seats
                            </Typography>
                            <Typography variant="small" weight="bold" as="span" className="block">
                              {memberDisplay}
                            </Typography>
                          </div>
                          <div className="bg-muted/60 border-border/70 rounded-xl border p-2.5 text-center">
                            <Typography variant="help" as="span" className="block">
                              Storage
                            </Typography>
                            <Typography variant="small" weight="bold" as="span" className="block">
                              {storageDisplay}
                            </Typography>
                          </div>
                          <div className="bg-muted/60 border-border/70 rounded-xl border p-2.5 text-center">
                            <Typography variant="help" as="span" className="block">
                              Audit
                            </Typography>
                            <Typography variant="small" weight="bold" as="span" className="block">
                              {auditDays}d
                            </Typography>
                          </div>
                        </div>
                      </CardHeader>

                      <CardContent className="space-y-3 pt-1">
                        <Typography
                          variant="help"
                          weight="semibold"
                          as="span"
                          className="block tracking-wider uppercase"
                        >
                          Included capabilities
                        </Typography>
                        <ul className="space-y-2.5 text-xs sm:text-sm">
                          <li className="flex items-center gap-2.5">
                            <Check className="text-success size-4 shrink-0" />
                            <span>
                              <strong>{memberDisplay}</strong> Team Members
                            </span>
                          </li>
                          <li className="flex items-center gap-2.5">
                            <Check className="text-success size-4 shrink-0" />
                            <span>
                              <strong>{storageDisplay}</strong> Storage Quota
                            </span>
                          </li>
                          <li className="flex items-center gap-2.5">
                            <Check className="text-success size-4 shrink-0" />
                            <span>
                              {plan?.entitlements?.hasCustomRoles
                                ? "Custom RBAC Roles & Policies"
                                : "Standard Team Roles"}
                            </span>
                          </li>
                          <li className="flex items-center gap-2.5">
                            <Check className="text-success size-4 shrink-0" />
                            <span>
                              {plan?.entitlements?.hasAdvancedAnalytics
                                ? "Advanced Telemetry & Analytics"
                                : "Basic Usage Reporting"}
                            </span>
                          </li>
                          <li className="flex items-center gap-2.5">
                            <Check className="text-success size-4 shrink-0" />
                            <span>
                              {plan?.entitlements?.hasPrioritySupport
                                ? "Priority Support & SLAs"
                                : "Standard Email Support"}
                            </span>
                          </li>
                          <li className="flex items-center gap-2.5">
                            <Check className="text-success size-4 shrink-0" />
                            <span>
                              <strong>{auditDays} Days</strong> Audit Log Retention
                            </span>
                          </li>
                        </ul>
                      </CardContent>
                    </div>

                    <CardFooter className="border-border/70 relative z-10 border-t pt-5">
                      <Button
                        asChild
                        size="lg"
                        className="w-full"
                        variant={isSpotlight ? "default" : "outline"}
                      >
                        <Link href={targetHref}>
                          {activeWorkspace?.slug
                            ? isSpotlight
                              ? "Request Upgrade"
                              : "Manage in Billing"
                            : effectiveMinor === 0
                              ? "Start for Free"
                              : isSpotlight
                                ? "Get Started with Enterprise"
                                : "Get Started"}
                          <ArrowRight aria-hidden="true" className="size-4" />
                        </Link>
                      </Button>
                    </CardFooter>
                  </Card>
                );
              })}
        </div>

        {/* Service Buddy-inspired "Every workspace includes" Guarantee Banner */}
        <div
          data-pricing-animate=""
          className="bg-primary text-primary-foreground shadow-specular mt-16 rounded-3xl p-8 sm:p-10"
        >
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
            <div className="max-w-2xl space-y-2">
              <Typography
                variant="small"
                weight="semibold"
                color="white"
                as="span"
                className="block tracking-wide uppercase opacity-85"
              >
                Built into every workspace
              </Typography>
              <Typography variant="h2" weight="bold" color="white" className="text-2xl sm:text-3xl">
                Every account runs on the same security &amp; isolation core
              </Typography>
            </div>
            <Button asChild variant="secondary" size="sm" className="self-start lg:self-auto">
              <Link href={`${ROUTES.MARKETING.HOME}#platform`}>Explore architecture</Link>
            </Button>
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {WORKSPACE_GUARANTEES.map(({ icon: Icon, title, text }) => (
              <div
                key={title}
                className="bg-primary-foreground/10 border-primary-foreground/15 rounded-2xl border p-4"
              >
                <Icon aria-hidden="true" className="size-5 opacity-95" />
                <Typography
                  variant="small"
                  weight="semibold"
                  color="white"
                  as="span"
                  className="mt-3 block"
                >
                  {title}
                </Typography>
                <Typography
                  variant="help"
                  color="white"
                  as="span"
                  className="mt-1 block leading-relaxed opacity-85"
                >
                  {text}
                </Typography>
              </div>
            ))}
          </div>
        </div>

        {/* Feature Comparison Matrix */}
        {filteredPlans.length > 0 && (
          <div className="mt-20 space-y-8">
            <div className="space-y-2 text-center">
              <Typography
                variant="small"
                weight="semibold"
                color="primary"
                as="span"
                className="block tracking-wide uppercase"
              >
                Detailed Breakdown
              </Typography>
              <Typography
                variant="h2"
                weight="bold"
                className="text-2xl tracking-tight sm:text-3xl"
              >
                Compare plan capabilities side by side
              </Typography>
              <Typography variant="muted" as="p" className="text-sm">
                Quotas, custom roles, analytics, and audit retention across all public tiers.
              </Typography>
              <Typography variant="help" as="span" className="block md:hidden">
                Swipe horizontally to compare all plan columns
              </Typography>
            </div>

            <div
              role="region"
              aria-label="Plan feature comparison"
              tabIndex={0}
              className="focus-visible:ring-ring border-border/80 bg-card shadow-specular overflow-x-auto rounded-3xl border focus-visible:ring-2"
            >
              <table className="w-full min-w-140 text-sm">
                <caption className="sr-only">Live plan feature comparison</caption>
                <thead>
                  <tr className="bg-muted/40 border-b">
                    <th
                      scope="col"
                      className="bg-muted/95 border-border/60 sticky left-0 z-10 border-r p-4 text-left font-semibold backdrop-blur-sm"
                    >
                      Capability
                    </th>
                    {filteredPlans.map((plan) => (
                      <th
                        scope="col"
                        key={plan.id}
                        className={cn(
                          "p-4 text-center font-semibold",
                          plan.key === spotlightKey && "bg-primary/5 text-primary",
                        )}
                      >
                        {plan.name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {[
                    {
                      label: "Team members",
                      value: (plan: (typeof filteredPlans)[number]) =>
                        plan.limits?.maxMembers === null
                          ? "Unlimited"
                          : String(plan.entitlements?.maxMembers ?? plan.limits?.maxMembers ?? "—"),
                    },
                    {
                      label: "Storage (MB)",
                      value: (plan: (typeof filteredPlans)[number]) =>
                        plan.limits?.maxStorageBytes === null
                          ? "Unlimited"
                          : String(plan.entitlements?.maxStorageMb ?? "—"),
                    },
                    {
                      label: "Custom RBAC roles",
                      booleanValue: (plan: (typeof filteredPlans)[number]) =>
                        Boolean(plan.entitlements?.hasCustomRoles),
                    },
                    {
                      label: "Advanced analytics",
                      booleanValue: (plan: (typeof filteredPlans)[number]) =>
                        Boolean(plan.entitlements?.hasAdvancedAnalytics),
                    },
                    {
                      label: "Audit retention (days)",
                      value: (plan: (typeof filteredPlans)[number]) =>
                        `${plan.entitlements?.hasAuditRetentionDays ?? 30} days`,
                    },
                    {
                      label: "Priority support",
                      booleanValue: (plan: (typeof filteredPlans)[number]) =>
                        Boolean(plan.entitlements?.hasPrioritySupport),
                    },
                  ].map((row) => (
                    <tr
                      key={row.label}
                      className="hover:bg-muted/30 border-b transition-colors last:border-0"
                    >
                      <th
                        scope="row"
                        className="bg-card border-border/60 sticky left-0 z-10 border-r p-4 text-left font-medium"
                      >
                        {row.label}
                      </th>
                      {filteredPlans.map((plan) => (
                        <td
                          key={plan.id}
                          className={cn(
                            "p-4 text-center tabular-nums",
                            plan.key === spotlightKey && "bg-primary/5",
                          )}
                        >
                          {"booleanValue" in row && row.booleanValue ? (
                            row.booleanValue(plan) ? (
                              <CheckCircle2
                                aria-label="Included"
                                className="text-success mx-auto size-4"
                              />
                            ) : (
                              <Minus
                                aria-label="Not included"
                                className="text-muted-foreground/50 mx-auto size-4"
                              />
                            )
                          ) : (
                            row.value?.(plan)
                          )}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Frequently Asked Questions */}
        <div className="border-border/80 mt-20 grid gap-10 border-t pt-14 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-5">
            <Typography
              variant="small"
              weight="semibold"
              color="primary"
              as="span"
              className="block tracking-wide uppercase"
            >
              Billing &amp; Quotas
            </Typography>
            <Typography variant="h2" weight="bold" className="text-2xl tracking-tight sm:text-3xl">
              Frequently asked questions
            </Typography>
            <Typography variant="muted" as="p" className="text-sm leading-relaxed">
              Clear answers on seat quotas, plan changes, and workspace invoicing.
            </Typography>
          </div>

          <div className="space-y-3 lg:col-span-7">
            {PRICING_FAQS.map((item) => (
              <details
                key={item.q}
                className="bg-card border-border/80 group rounded-2xl border px-5 py-4 shadow-xs"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-semibold select-none">
                  <span>{item.q}</span>
                  <ChevronDown
                    aria-hidden="true"
                    className="text-muted-foreground size-4 shrink-0 transition-transform duration-200 group-open:rotate-180"
                  />
                </summary>
                <Typography variant="muted" as="p" className="mt-3 text-sm leading-relaxed">
                  {item.a}
                </Typography>
              </details>
            ))}
          </div>
        </div>

        {/* Closing Workspace Provisioning CTA */}
        <div className="bg-card border-border/80 shadow-specular mt-16 flex flex-col justify-between gap-6 rounded-3xl border p-8 sm:flex-row sm:items-center">
          <div className="max-w-xl space-y-2">
            <Typography variant="h2" weight="bold" className="text-xl sm:text-2xl">
              Ready to provision a workspace or switch tiers?
            </Typography>
            <Typography variant="muted" as="p" className="text-sm leading-relaxed">
              Sign in to manage an existing subscription or create an account to get started.
            </Typography>
          </div>
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <Button asChild variant="outline" className="w-full sm:w-auto">
              <Link href={AUTH_ROUTES.LOGIN}>Sign in</Link>
            </Button>
            <Button asChild className="w-full sm:w-auto">
              <Link href={AUTH_ROUTES.REGISTER}>
                Create account <ArrowRight aria-hidden="true" className="size-4" />
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
