"use client";

import { useParams } from "next/navigation";

import { TENANT_PERMISSIONS } from "@/config/permissions";
import { GroupDetailsPage } from "@/features/access/user-groups";
import { TenantPermissionGate } from "@/features/tenants";

/** Renders the tenant group details route component. */
export default function TenantGroupDetailsRoute() {
  const params = useParams<{ id: string }>();
  const groupId = params?.id ?? "";

  return (
    <TenantPermissionGate permission={TENANT_PERMISSIONS.GROUPS_READ}>
      <GroupDetailsPage scope="TENANT" groupId={groupId} />
    </TenantPermissionGate>
  );
}
