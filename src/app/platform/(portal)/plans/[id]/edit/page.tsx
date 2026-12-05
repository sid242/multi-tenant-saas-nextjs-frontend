import type { Metadata } from "next";

import { PLATFORM_PERMISSION_KEYS } from "@/config/permissions";
import { PlanFormPage } from "@/features/plans";
import { PlatformPermissionGate } from "@/features/platform";

export const metadata: Metadata = {
  title: "Edit Commercial Plan | SaaS Operator Portal",
  description:
    "Update pricing, seat capacity, cloud quotas, and feature entitlements for this plan.",
};

/** Renders the edit platform plan page component. */
export default function EditPlatformPlanPage() {
  return (
    <PlatformPermissionGate permission={PLATFORM_PERMISSION_KEYS.BILLING_MANAGE}>
      <PlanFormPage />
    </PlatformPermissionGate>
  );
}
