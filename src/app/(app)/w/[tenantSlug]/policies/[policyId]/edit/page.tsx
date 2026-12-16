"use client";

import { useParams } from "next/navigation";

import { TENANT_PERMISSIONS } from "@/config/permissions";
import { PolicyFormPage } from "@/features/access/policies";
import { TenantPermissionGate } from "@/features/tenants";

/** Renders the edit policy route component. */
export default function EditPolicyRoute() {
  const params = useParams<{ policyId: string }>();
  return (
    <TenantPermissionGate permission={TENANT_PERMISSIONS.POLICIES_UPDATE}>
      <PolicyFormPage policyId={params?.policyId} />
    </TenantPermissionGate>
  );
}
