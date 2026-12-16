"use client";

import { useParams } from "next/navigation";

import { TENANT_PERMISSIONS } from "@/config/permissions";
import { GroupFormPage } from "@/features/access/user-groups";
import { TenantPermissionGate } from "@/features/tenants";

/** Renders the edit tenant group page component. */
export default function EditTenantGroupPage() {
  const params = useParams<{ id: string }>();
  const groupId = params?.id ?? "";

  return (
    <TenantPermissionGate permission={TENANT_PERMISSIONS.GROUPS_UPDATE}>
      <GroupFormPage scope="TENANT" groupId={groupId} />
    </TenantPermissionGate>
  );
}
