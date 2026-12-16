"use client";

import { TENANT_PERMISSIONS } from "@/config/permissions";
import { PolicyFormPage } from "@/features/access/policies";
import { TenantPermissionGate } from "@/features/tenants";

/** Renders the new policy route component. */
export default function NewPolicyRoute() {
  return (
    <TenantPermissionGate permission={TENANT_PERMISSIONS.POLICIES_UPDATE}>
      <PolicyFormPage />
    </TenantPermissionGate>
  );
}
