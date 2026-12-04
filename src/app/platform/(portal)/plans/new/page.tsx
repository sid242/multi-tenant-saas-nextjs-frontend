import type { Metadata } from "next";

import { PLATFORM_PERMISSION_KEYS } from "@/config/permissions";
import { PlanFormPage } from "@/features/plans";
import { PlatformPermissionGate } from "@/features/platform";

export const metadata: Metadata = {
  title: "Provision Commercial Plan | SaaS Operator Portal",
  description:
    "Define a new monetization tier, seat quota, storage limits, and feature access flags.",
};

/** Renders the new platform plan page component. */
export default function NewPlatformPlanPage() {
  return (
    <PlatformPermissionGate permission={PLATFORM_PERMISSION_KEYS.BILLING_MANAGE}>
      <PlanFormPage />
    </PlatformPermissionGate>
  );
}
