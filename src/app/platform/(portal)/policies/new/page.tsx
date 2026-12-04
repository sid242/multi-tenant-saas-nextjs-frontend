"use client";

import { PLATFORM_PERMISSION_KEYS } from "@/config/permissions";
import { PlatformPermissionGate, PlatformPolicyFormPage } from "@/features/platform";

/** Renders the new platform policy route component. */
export default function NewPlatformPolicyRoute() {
  return (
    <PlatformPermissionGate permission={PLATFORM_PERMISSION_KEYS.ROLES_MANAGE}>
      <PlatformPolicyFormPage />
    </PlatformPermissionGate>
  );
}
