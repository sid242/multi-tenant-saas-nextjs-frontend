"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";

import { PageHeader } from "@/components/molecules/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { TENANT_PERMISSIONS } from "@/config/permissions";
import { LeadsTable } from "@/features/leads";
import { TenantPermissionGate } from "@/features/tenants";

function LeadsPageContent() {
  const search = useSearchParams()?.get("search")?.slice(0, 100) ?? "";
  return (
    <TenantPermissionGate module="leads" permission={TENANT_PERMISSIONS.LEADS_READ}>
      <div className="space-y-6">
        <PageHeader title="CRM Leads" description="View and manage prospective deals." />
        <LeadsTable key={search} initialSearch={search} />
      </div>
    </TenantPermissionGate>
  );
}

/** Renders the leads page component. */
export default function LeadsPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
      <LeadsPageContent />
    </Suspense>
  );
}
