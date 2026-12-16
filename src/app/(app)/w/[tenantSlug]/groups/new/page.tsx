import type { Metadata } from "next";

import { TENANT_PERMISSIONS } from "@/config/permissions";
import { GroupFormPage } from "@/features/access/user-groups";
import { TenantPermissionGate } from "@/features/tenants";

export const metadata: Metadata = {
  title: "Create User Group | Workspace Console",
  description: "Define a new user group for organizing members, bulk assignment, and workflows.",
};

/** Renders the new tenant group page component. */
export default function NewTenantGroupPage() {
  return (
    <TenantPermissionGate permission={TENANT_PERMISSIONS.GROUPS_CREATE}>
      <GroupFormPage scope="TENANT" />
    </TenantPermissionGate>
  );
}
