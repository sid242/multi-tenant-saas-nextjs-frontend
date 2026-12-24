"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import gsap from "gsap";
import { Check, HelpCircle, Shield, Sparkles, Zap } from "lucide-react";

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
import { AUTH_ROUTES, ROUTES } from "@/config/routes";
import { appendPlanHintParams, usePublicPlans, type BillingInterval } from "@/features/plans";
import { getTenants } from "@/features/tenants/api";
import { formatMinorCurrency, formatStorageLimit } from "@/lib/format";

/** Renders the pricing page component. */
export function PricingClient({ hasSession = false }: { hasSession?: boolean }) {
  const [isAnnual, setIsAnnual] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const { data: plans = [], isLoading, isError, refetch } = usePublicPlans();

  useEffect(() => {
    const root = rootRef.current;
    if (!root || isLoading || isError) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches) return;

    const ctx = gsap.context(() => {
      gsap.from("[data-pricing-animate]", {
        y: 18,
        opacity: 0,
        duration: 0.55,
        stagger: 0.06,
        ease: "power2.out",
        immediateRender: false,
        clearProps: "transform,opacity",
      });
    }, root);

    return () => ctx.revert();
  }, [isLoading, isError, plans.length]);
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

  return (
    <div ref={rootRef} className="relative mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
      {/* Hero Header */}
      <div data-pricing-animate="" className="mx-auto max-w-2xl space-y-4 text-center">
        <Badge variant="outline" className="border-primary/30 text-primary px-3 py-1 text-xs">
          Predictable Pricing
        </Badge>
        <h1 className="text-3xl font-extrabold tracking-tight text-balance sm:text-4xl">
          Simple, transparent pricing for modern engineering teams
        </h1>
        <p className="text-muted-foreground text-base text-pretty">
          Choose the tier that matches your team capacity. Scale seamlessly with full role-based
          access control, dedicated quotas, and isolated environments.
        </p>

        {/* Monthly / Annual Toggle */}
        <div className="flex items-center justify-center gap-3 pt-4">
          <button
            type="button"
            className={`cursor-pointer text-xs font-semibold ${
              !isAnnual ? "text-foreground" : "text-muted-foreground"
            }`}
            onClick={() => setIsAnnual(false)}
          >
            Monthly Billing
          </button>
          <button
            type="button"
            role="switch"
            aria-label="Annual billing"
            aria-checked={isAnnual}
            onClick={() => setIsAnnual(!isAnnual)}
            className={`focus-visible:ring-ring relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus-visible:ring-2 ${
              isAnnual ? "bg-primary" : "bg-muted"
            }`}
          >
            <span
              className={`bg-background pointer-events-none inline-block h-5 w-5 transform rounded-full shadow-lg ring-0 transition duration-200 ease-in-out ${
                isAnnual ? "translate-x-5" : "translate-x-0"
              }`}
            />
          </button>
          <button
            type="button"
            className={`flex cursor-pointer items-center gap-1.5 text-xs font-semibold ${
              isAnnual ? "text-foreground" : "text-muted-foreground"
            }`}
            onClick={() => setIsAnnual(true)}
          >
            Annual Billing
          </button>
        </div>
      </div>

      {isError && (
        <ErrorState
          message="Plans unavailable. Please try loading the plan catalog again."
          onRetry={() => void refetch()}
        />
      )}
      {!isLoading && !isError && filteredPlans.length === 0 && (
        <EmptyState
          title="No public plans"
          description="Public plans will appear here when available."
        />
      )}
      {/* Pricing Cards Grid */}
      <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {isLoading ? (
          Array.from({ length: 3 }).map((_, i) => (
            <Card key={i} className="flex flex-col justify-between space-y-4 p-6">
              <Skeleton className="h-6 w-24" />
              <Skeleton className="h-10 w-36" />
              <div className="space-y-2 py-4">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-4/5" />
                <Skeleton className="h-4 w-3/5" />
              </div>
              <Skeleton className="h-10 w-full rounded-md" />
            </Card>
          ))
        ) : filteredPlans.length === 0 ? (
          <div className="text-muted-foreground col-span-full py-12 text-center text-sm">
            No public plans currently available. Please contact sales.
          </div>
        ) : (
          filteredPlans.map((plan) => {
            const isEnterprise = plan?.key === "ENTERPRISE";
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
            const storageDisplay = formatStorageLimit(plan?.entitlements?.maxStorageMb ?? 1024, {
              unlimited: isUnlimitedStorage,
            });

            return (
              <Card
                key={plan?.id}
                data-pricing-animate=""
                className={`relative flex flex-col justify-between transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md ${
                  isEnterprise
                    ? "border-primary/60 ring-primary/20 bg-card shadow-lg ring-1"
                    : "border-border hover:border-border/80 bg-card/60"
                }`}
              >
                {isEnterprise ? (
                  <div className="absolute -top-3 right-4">
                    <Badge className="bg-primary text-primary-foreground text-xs font-semibold uppercase">
                      <Sparkles className="mr-1 inline h-3 w-3" /> Most Popular
                    </Badge>
                  </div>
                ) : null}

                <div>
                  <CardHeader className="pb-4">
                    <div className="flex items-center justify-between">
                      <Badge variant="outline" className="font-mono text-xs uppercase">
                        {plan?.key}
                      </Badge>
                    </div>
                    <CardTitle className="pt-2 text-xl font-bold">{plan?.name}</CardTitle>
                    <CardDescription className="min-h-8 text-xs">
                      {plan?.description ??
                        "Scalable foundation for expanding teams and organizations."}
                    </CardDescription>

                    <div className="flex items-baseline gap-1 pt-4">
                      <span className="text-3xl font-extrabold tracking-tight">
                        {formattedEffectivePrice}
                      </span>
                      <span className="text-muted-foreground text-xs">
                        {effectiveMinor === 0
                          ? "forever"
                          : isAnnual
                            ? "/user/mo (billed annually)"
                            : "/user/month"}
                      </span>
                    </div>
                  </CardHeader>

                  <CardContent className="space-y-3 pt-2">
                    <div className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
                      Included Capabilities:
                    </div>
                    <ul className="space-y-2 text-xs">
                      <li className="flex items-center gap-2">
                        <Check className="text-success h-4 w-4 shrink-0" />
                        <span>
                          {isUnlimitedMembers ? (
                            <strong>Unlimited</strong>
                          ) : (
                            <strong>{plan?.entitlements?.maxMembers ?? 5}</strong>
                          )}{" "}
                          Team Members
                        </span>
                      </li>
                      <li className="flex items-center gap-2">
                        <Check className="text-success h-4 w-4 shrink-0" />
                        <span>
                          <strong>{storageDisplay}</strong> Storage Quota
                        </span>
                      </li>
                      <li className="flex items-center gap-2">
                        <Check className="text-success h-4 w-4 shrink-0" />
                        <span>
                          {plan?.entitlements?.hasCustomRoles
                            ? "Custom RBAC Roles & Permissions"
                            : "Standard Team Roles"}
                        </span>
                      </li>
                      <li className="flex items-center gap-2">
                        <Check className="text-success h-4 w-4 shrink-0" />
                        <span>
                          {plan?.entitlements?.hasAdvancedAnalytics
                            ? "Advanced Telemetry & Analytics"
                            : "Basic Usage Reporting"}
                        </span>
                      </li>
                      <li className="flex items-center gap-2">
                        <Check className="text-success h-4 w-4 shrink-0" />
                        <span>
                          {plan?.entitlements?.hasPrioritySupport
                            ? "24/7 Priority Support & SLAs"
                            : "Standard Email Support"}
                        </span>
                      </li>
                      <li className="flex items-center gap-2">
                        <Check className="text-success h-4 w-4 shrink-0" />
                        <span>
                          <strong>{plan?.entitlements?.hasAuditRetentionDays ?? 30} Days</strong>{" "}
                          Audit Log Retention
                        </span>
                      </li>
                    </ul>
                  </CardContent>
                </div>

                <CardFooter className="border-border/50 border-t pt-4">
                  {isEnterprise ? (
                    <Button asChild className="w-full text-xs font-medium" variant="default">
                      <Link
                        href={
                          activeWorkspace?.slug
                            ? appendPlanHintParams(ROUTES.tenant(activeWorkspace.slug).BILLING, {
                                planKey: plan.key,
                                interval: selectedInterval,
                              })
                            : appendPlanHintParams(AUTH_ROUTES.REGISTER, {
                                planKey: plan.key,
                                interval: selectedInterval,
                              })
                        }
                      >
                        {activeWorkspace?.slug ? "Request Upgrade" : "Get Started with Enterprise"}
                      </Link>
                    </Button>
                  ) : (
                    <Button asChild className="w-full text-xs font-medium" variant="outline">
                      <Link
                        href={
                          activeWorkspace?.slug
                            ? appendPlanHintParams(ROUTES.tenant(activeWorkspace.slug).BILLING, {
                                planKey: plan.key,
                                interval: selectedInterval,
                              })
                            : appendPlanHintParams(AUTH_ROUTES.REGISTER, {
                                planKey: plan.key,
                                interval: selectedInterval,
                              })
                        }
                      >
                        {activeWorkspace?.slug
                          ? "Manage in Billing"
                          : effectiveMinor === 0
                            ? "Start for Free"
                            : "Get Started"}
                      </Link>
                    </Button>
                  )}
                </CardFooter>
              </Card>
            );
          })
        )}
      </div>

      {/* Feature Comparison Matrix */}
      <div className="mt-20">
        <div className="mb-8 space-y-2 text-center">
          <h2 className="text-2xl font-bold tracking-tight">Compare Plan Features</h2>
          <p className="text-muted-foreground text-xs">
            Detailed breakdown of quotas, permissions, and security standards.
          </p>
        </div>

        <div
          role="region"
          aria-label="Plan feature comparison"
          tabIndex={0}
          className="focus-visible:ring-ring border-border/80 bg-card overflow-x-auto rounded-2xl border shadow-xs focus-visible:ring-2"
        >
          <table className="w-full min-w-150 text-sm">
            <caption className="sr-only">Live plan feature comparison</caption>
            <thead>
              <tr className="border-b">
                <th scope="col" className="p-4 text-left">
                  Feature
                </th>
                {filteredPlans.map((plan) => (
                  <th scope="col" key={plan.id} className="p-4 text-center">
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
                      : (plan.entitlements?.maxMembers ?? plan.limits?.maxMembers ?? "—"),
                },
                {
                  label: "Storage (MB)",
                  value: (plan: (typeof filteredPlans)[number]) =>
                    plan.entitlements?.maxStorageMb ?? "—",
                },
                {
                  label: "Custom roles",
                  value: (plan: (typeof filteredPlans)[number]) =>
                    plan.entitlements?.hasCustomRoles ? "Included" : "—",
                },
                {
                  label: "Audit retention (days)",
                  value: (plan: (typeof filteredPlans)[number]) =>
                    plan.entitlements?.hasAuditRetentionDays ?? "—",
                },
                {
                  label: "Priority support",
                  value: (plan: (typeof filteredPlans)[number]) =>
                    plan.entitlements?.hasPrioritySupport ? "Included" : "—",
                },
              ].map((row) => (
                <tr key={row.label} className="border-b last:border-0">
                  <th scope="row" className="p-4 text-left font-medium">
                    {row.label}
                  </th>
                  {filteredPlans.map((plan) => (
                    <td key={plan.id} className="p-4 text-center tabular-nums">
                      {row.value(plan)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Frequently Asked Questions */}
      <div className="border-border mt-20 border-t pt-12">
        <div className="mb-10 space-y-2 text-center">
          <h2 className="text-2xl font-bold tracking-tight">Frequently Asked Questions</h2>
          <p className="text-muted-foreground text-xs">
            Everything you need to know about plans and billing.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 text-xs md:grid-cols-2">
          <Card className="border-border">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                <HelpCircle className="text-primary h-4 w-4" />
                Can I switch plans or upgrade later?
              </CardTitle>
            </CardHeader>
            <CardContent className="text-muted-foreground">
              Yes, you can upgrade, downgrade, or switch between billing intervals at any time
              directly from your Workspace Settings. Upgrades take effect immediately.
            </CardContent>
          </Card>

          <Card className="border-border">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                <Shield className="text-primary h-4 w-4" />
                What happens when our workspace reaches member seat limits?
              </CardTitle>
            </CardHeader>
            <CardContent className="text-muted-foreground">
              Invitations will be safely paused to prevent accidental overage charges until a
              workspace administrator upgrades to a higher plan tier with more seats.
            </CardContent>
          </Card>

          <Card className="border-border">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                <Zap className="text-primary h-4 w-4" />
                Are invoices itemized with tax numbers?
              </CardTitle>
            </CardHeader>
            <CardContent className="text-muted-foreground">
              Yes, every invoice statement generated in your Workspace Settings includes an itemized
              breakdown of subscription fees, line items, and applicable taxes.
            </CardContent>
          </Card>

          <Card className="border-border">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                <HelpCircle className="text-primary h-4 w-4" />
                What payment methods are supported?
              </CardTitle>
            </CardHeader>
            <CardContent className="text-muted-foreground">
              We support all major credit cards (Visa, Mastercard, American Express), bank transfers
              for annual contracts, and localized payment rails.
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
