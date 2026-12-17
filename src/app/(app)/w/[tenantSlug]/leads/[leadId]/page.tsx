"use client";

import { useParams } from "next/navigation";

import { TENANT_PERMISSIONS } from "@/config/permissions";
import { LeadDetailPage } from "@/features/leads";
import { TenantPermissionGate } from "@/features/tenants";

/** Renders the CRM lead detail route component. */
export default function LeadDetailRoute() {
  const params = useParams<{ leadId: string }>();
  return (
    <TenantPermissionGate module="leads" permission={TENANT_PERMISSIONS.LEADS_READ}>
      <LeadDetailPage leadId={params?.leadId ?? ""} />
    </TenantPermissionGate>
  );
}
