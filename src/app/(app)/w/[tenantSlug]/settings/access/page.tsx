import type { Metadata } from "next";

import { AccessSimulatorContainer } from "@/features/access/access-simulator";
import { TENANT_PERMISSIONS, TenantPermissionGate } from "@/features/tenants";

export const metadata: Metadata = {
  title: "Effective Access & Permissions Simulator",
};

/** Renders the tenant access simulator settings page component. */
export default function TenantAccessSimulatorSettingsPage() {
  return (
    <TenantPermissionGate
      permission={[TENANT_PERMISSIONS.ROLES_READ, TENANT_PERMISSIONS.ACCESS_READ]}
    >
      <AccessSimulatorContainer />
    </TenantPermissionGate>
  );
}
