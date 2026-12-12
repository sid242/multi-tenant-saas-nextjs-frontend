"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowUpRight,
  CheckCircle2,
  CreditCard,
  HardDrive,
  Sparkles,
  Users,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { AUTH_ROUTES, TENANT_PATHS } from "@/config/routes";
import { useBillingConfig } from "@/features/billing";
import { hasTenantPermission, useTenantContext } from "@/features/tenants";
import { formatMinorCurrency } from "@/lib/format";
import { useSearchQueryParams } from "@/lib/hooks";
import { useTranslation } from "@/lib/i18n";
import { useTenantHref } from "@/lib/tenancy/context";

import { readPlanHintFromSearchParams, toApiBillingInterval } from "../plan-hint";
import { useTenantSubscription } from "../queries";
import { CancelSubscriptionDialog } from "./cancel-subscription-dialog";
import { ChangePlanDialog } from "./change-plan-dialog";

/** Renders the tenant billing card component. */
export function TenantBillingCard() {
  const { t } = useTranslation();
  const router = useRouter();
  const tenantHref = useTenantHref();
  const dashboardHref = tenantHref(TENANT_PATHS.DASHBOARD);
  const { get, searchParams } = useSearchQueryParams();
  const [changeDialogOpen, setChangeDialogOpen] = useState(false);
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const autoOpenedRef = useRef(false);
  const { data: subscription, isLoading, error } = useTenantSubscription();
  const { data: billingConfig } = useBillingConfig();
  const { data: tenantContext } = useTenantContext();
  const canManageBilling = hasTenantPermission(tenantContext?.permissions, "billing:manage");

  const urlPlanHint = readPlanHintFromSearchParams(searchParams);
  const isCheckoutRequested = get("checkout") === "1";
  const isOnboardingFlow = get("onboarding") === "1";

  useEffect(() => {
    if (
      !autoOpenedRef.current &&
      canManageBilling &&
      urlPlanHint &&
      urlPlanHint.planKey !== "FREE" &&
      urlPlanHint.planKey !== "ENTERPRISE" &&
      (isCheckoutRequested || urlPlanHint.planKey !== subscription?.plan?.key)
    ) {
      autoOpenedRef.current = true;
      setChangeDialogOpen(true);
    }
  }, [canManageBilling, urlPlanHint, isCheckoutRequested, subscription?.plan?.key]);

  if (isLoading) {
    return (
      <Card className="border-border/80">
        <CardHeader>
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-4 w-72" />
        </CardHeader>
        <CardContent className="space-y-4">
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-20 w-full" />
        </CardContent>
      </Card>
    );
  }

  if (error || !subscription) {
    return (
      <Card className="border-destructive/30">
        <CardHeader>
          <CardTitle className="text-destructive text-base">Subscription Unavailable</CardTitle>
          <CardDescription className="text-xs">
            Unable to load organization billing details. Ensure your tenant organization context is
            active.
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  const plan = subscription?.plan;
  const usage = subscription?.usage;
  const activeMembers = usage?.activeMembers ?? 1;
  const maxMembers = usage?.maxMembers ?? 5;
  const seatPercentage = Math.min(100, Math.round((activeMembers / maxMembers) * 100));
  const isNearLimit = activeMembers >= maxMembers - 1;
  const isAtLimit = activeMembers >= maxMembers;

  const isPaidPlan = plan?.key && plan.key !== "FREE" && (plan?.priceCents ?? 0) > 0;
  const isCancelling = subscription?.cancelAtPeriodEnd;

  const intervalLabel =
    plan?.billingInterval === "ANNUAL"
      ? " / year"
      : plan?.billingInterval === "LIFETIME"
        ? " one-time"
        : " / month";
  const formattedPrice =
    (plan?.priceCents ?? 0) === 0
      ? "Free"
      : `${formatMinorCurrency(plan?.priceCents ?? 0, plan?.currency ?? "INR")}${intervalLabel}`;
  const isUnlimitedStorage = plan?.limits?.maxStorageBytes === null;
  const storageMb = plan?.entitlements?.maxStorageMb ?? 1024;
  const storageDisplay = isUnlimitedStorage
    ? "Unlimited"
    : storageMb >= 1024
      ? `${(storageMb / 1024).toFixed(0)} GB`
      : `${storageMb} MB`;

  return (
    <>
      <Card className="border-border/80 bg-card/50 rounded-2xl shadow-xs">
        <CardHeader className="pb-4">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <div className="flex items-center gap-2">
                <CardTitle className="text-base font-semibold">
                  Workspace Subscription & Plan
                </CardTitle>
                <Badge
                  variant="outline"
                  className="border-success/40 text-success font-mono text-xs uppercase"
                >
                  {subscription?.status ?? "ACTIVE"}
                </Badge>
                {isCancelling ? (
                  <Badge variant="destructive" className="font-mono text-xs uppercase">
                    Cancels at period end
                  </Badge>
                ) : null}
                {billingConfig?.mode === "test" ? (
                  <Badge
                    variant="outline"
                    className="border-warning/40 bg-warning/10 text-warning dark:text-warning font-mono text-xs uppercase"
                  >
                    Test Mode
                  </Badge>
                ) : null}
              </div>
              <CardDescription className="text-xs">
                Manage your organization&apos;s tier, team seat allocation, and feature
                entitlements.
              </CardDescription>
            </div>

            {canManageBilling ? (
              <div className="flex items-center gap-2">
                {isPaidPlan && !isCancelling ? (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setCancelDialogOpen(true)}
                    className="text-muted-foreground hover:text-destructive h-10 text-xs"
                  >
                    Cancel Plan
                  </Button>
                ) : null}

                <Button
                  size="sm"
                  onClick={() => setChangeDialogOpen(true)}
                  className="h-10 gap-1.5 rounded-xl text-xs shadow-xs"
                >
                  <Sparkles className="text-warning h-3.5 w-3.5" />
                  Upgrade / Switch Plan
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Button>
              </div>
            ) : null}
          </div>
        </CardHeader>

        <CardContent className="space-y-6">
          {subscription?.isComplimentary ? (
            <p className="text-primary text-sm">
              {t("billingGrants.until", {
                date: subscription?.currentPeriodEnd
                  ? new Date(subscription.currentPeriodEnd).toLocaleDateString()
                  : t("billingGrants.PERMANENT"),
              })}
              <Button variant="link" onClick={() => router.push(AUTH_ROUTES.PRICING)}>
                {t("billingGrants.contactSales")}
              </Button>
            </p>
          ) : null}
          {/* Plan Highlight Banner */}
          <div className="border-border/80 bg-muted/30 flex flex-col justify-between gap-4 rounded-xl border p-4 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3">
              <div className="bg-primary/10 text-primary flex size-10 items-center justify-center rounded-xl">
                <CreditCard className="size-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h4 className="text-sm font-bold tracking-tight">{plan?.name ?? "Free Tier"}</h4>
                  <Badge variant="outline" className="font-mono text-xs uppercase">
                    {plan?.key ?? "FREE"}
                  </Badge>
                </div>
                <p className="text-muted-foreground text-xs">
                  {plan?.description ?? "Core collaborative features for early teams."}
                </p>
              </div>
            </div>

            <div className="sm:border-border/60 text-right sm:border-l sm:pl-4">
              <span className="font-mono text-xl font-bold tracking-tight">{formattedPrice}</span>
              <p className="text-muted-foreground text-xs">
                Billed {plan?.billingInterval?.toLowerCase() ?? "monthly"}
              </p>
            </div>
          </div>

          {/* Seat Capacity & Limits Meter */}
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground flex items-center gap-1.5 font-medium">
                <Users className="text-foreground h-3.5 w-3.5" />
                Team Seat Utilization
              </span>
              <span className="font-mono font-semibold">
                {activeMembers} / {maxMembers} seats occupied ({seatPercentage}%)
              </span>
            </div>

            <Progress
              value={seatPercentage}
              className={`h-2 ${
                isAtLimit
                  ? "[&>div]:bg-destructive"
                  : isNearLimit
                    ? "[&>div]:bg-warning"
                    : "[&>div]:bg-primary"
              }`}
            />

            {isAtLimit ? (
              <div className="border-destructive/20 bg-destructive/10 text-destructive flex items-center gap-2 rounded-lg border p-2.5 text-xs">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>
                  Maximum seat limit reached. New member invitations are paused until you upgrade
                  your plan.
                </span>
              </div>
            ) : isNearLimit ? (
              <div className="border-warning/20 bg-warning/10 text-warning flex items-center gap-2 rounded-lg border p-2.5 text-xs">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>
                  Only {maxMembers - activeMembers} seat remaining before plan limit is reached.
                </span>
              </div>
            ) : (
              <div className="text-muted-foreground flex items-center gap-1.5 text-xs">
                <CheckCircle2 className="text-success h-3.5 w-3.5" />
                <span>{usage?.remainingSeats ?? 0} seats available for new team members.</span>
              </div>
            )}
          </div>

          {/* Entitlements Grid */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="border-border/50 bg-background/50 rounded-lg border p-3">
              <div className="text-muted-foreground mb-1 flex items-center gap-1.5 text-xs">
                <HardDrive className="text-primary h-3.5 w-3.5" />
                Cloud Storage Quota
              </div>
              <div className="font-mono text-base font-bold">{storageDisplay}</div>
              <p className="text-muted-foreground text-xs">Encrypted S3 bucket storage</p>
            </div>

            <div className="border-border/50 bg-background/50 rounded-lg border p-3">
              <div className="text-muted-foreground mb-1 flex items-center gap-1.5 text-xs">
                <CheckCircle2 className="text-primary h-3.5 w-3.5" />
                RBAC Permissions
              </div>
              <div className="text-sm font-semibold">
                {plan?.entitlements?.hasCustomRoles ? "Custom Roles Enabled" : "Standard Roles"}
              </div>
              <p className="text-muted-foreground text-xs">Fine-grained action authorization</p>
            </div>

            <div className="border-border/50 bg-background/50 rounded-lg border p-3">
              <div className="text-muted-foreground mb-1 flex items-center gap-1.5 text-xs">
                <Sparkles className="text-primary h-3.5 w-3.5" />
                Audited SLA & Support
              </div>
              <div className="text-sm font-semibold">
                {plan?.entitlements?.hasPrioritySupport
                  ? "Priority SLA (24/7)"
                  : "Standard Community"}
              </div>
              <p className="text-muted-foreground text-xs">
                {plan?.entitlements?.hasAuditRetentionDays ?? 7}-day audit retention
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <ChangePlanDialog
        initialCouponCode={urlPlanHint?.couponCode}
        open={changeDialogOpen}
        onOpenChange={(open) => {
          setChangeDialogOpen(open);
          if (!open && isOnboardingFlow) {
            router.replace(dashboardHref);
          }
        }}
        currentPlanKey={plan?.key}
        initialPlanKey={urlPlanHint?.planKey}
        initialBillingInterval={
          urlPlanHint ? toApiBillingInterval(urlPlanHint.interval) : undefined
        }
        autoTriggerCheckout={isCheckoutRequested}
        onVerified={
          isOnboardingFlow
            ? () => {
                router.replace(dashboardHref);
                router.refresh();
              }
            : undefined
        }
        onDismissed={
          isOnboardingFlow
            ? () => {
                router.replace(dashboardHref);
              }
            : undefined
        }
      />

      <CancelSubscriptionDialog
        open={cancelDialogOpen}
        onOpenChange={setCancelDialogOpen}
        currentPeriodEnd={subscription?.currentPeriodEnd}
      />
    </>
  );
}
