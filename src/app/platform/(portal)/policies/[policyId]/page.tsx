"use client";

import { useParams } from "next/navigation";

import { PLATFORM_PERMISSION_KEYS } from "@/config/permissions";
import { PlatformPermissionGate, PlatformPolicyDetailPage } from "@/features/platform";

/** Renders the platform policy detail route component. */
export default function PlatformPolicyDetailRoute() {
  const params = useParams<{ policyId: string }>();
  return (
    <PlatformPermissionGate permission={PLATFORM_PERMISSION_KEYS.ROLES_READ}>
      <PlatformPolicyDetailPage policyId={params?.policyId ?? ""} />
    </PlatformPermissionGate>
  );
}
