"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRightIcon, SparklesIcon, XIcon } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { TENANT_PATHS } from "@/config/routes";
import { useHydrated } from "@/lib/hooks/use-hydrated";
import { useTenantHref } from "@/lib/tenancy/context";

import { appendPlanHintParams, clearSessionPlanHint, readSessionPlanHint } from "../plan-hint";
import { usePublicPlans, useTenantSubscription } from "../queries";

/**
 * Shows an upgrade banner on the workspace dashboard when a user created a FREE
 * workspace after selecting a paid plan (e.g. if they cancelled Razorpay checkout).
 */
export function PendingUpgradeBanner() {
  const hydrated = useHydrated();
  const tenantHref = useTenantHref();
  const billingHref = tenantHref(TENANT_PATHS.BILLING);
  const { data: subscription } = useTenantSubscription();
  const { data: publicPlans } = usePublicPlans();
  const [dismissed, setDismissed] = useState(false);

  const stored = hydrated && !dismissed ? readSessionPlanHint(publicPlans) : null;
  const hint =
    stored && stored.planKey !== "FREE" && stored.planKey !== "ENTERPRISE" ? stored : null;

  const currentKey = subscription?.plan?.key?.toUpperCase();
  if (!hint || !currentKey || currentKey !== "FREE") {
    return null;
  }

  const targetPlan = publicPlans?.find((p) => p.key.toUpperCase() === hint.planKey.toUpperCase());
  const upgradeHref = appendPlanHintParams(billingHref, hint, { checkout: "1" });

  return (
    <Alert className="border-primary/30 bg-primary/5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
      <div className="flex items-start gap-3">
        <SparklesIcon className="text-primary mt-0.5 size-4 shrink-0" />
        <div>
          <AlertTitle className="text-sm font-semibold">
            Upgrade to {targetPlan?.name ?? hint.planKey} ({hint.interval})
          </AlertTitle>
          <AlertDescription className="text-xs">
            Your workspace is currently on the Free plan. Complete checkout anytime to unlock{" "}
            {targetPlan?.name ?? hint.planKey} features.
          </AlertDescription>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <Button asChild size="sm" className="gap-1.5">
          <Link href={upgradeHref}>
            Upgrade to {targetPlan?.name ?? hint.planKey}
            <ArrowRightIcon className="size-3.5" />
          </Link>
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label="Dismiss upgrade reminder"
          onClick={() => {
            clearSessionPlanHint();
            setDismissed(true);
          }}
        >
          <XIcon className="size-4" />
        </Button>
      </div>
    </Alert>
  );
}
