"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Typography } from "@/components/ui/typography";
import { TENANT_PERMISSIONS } from "@/config/permissions";
import { TENANT_PATHS } from "@/config/routes";
import { AddressBook } from "@/features/addresses";
import {
  hasTenantPermission,
  TenantPermissionGate,
  useActiveTenant,
  useTenantContext,
} from "@/features/tenants";
import { useCan } from "@/lib/auth/capabilities";
import { useTenantHref } from "@/lib/tenancy";

/** Renders the member addresses page component. */
export default function MemberAddressesPage() {
  const policyCreate = useCan("addresses", "create");
  const policyUpdate = useCan("addresses", "update");
  const policyDelete = useCan("addresses", "delete");
  const params = useParams<{ memberId: string }>();
  const href = useTenantHref();
  const { activeTenantId } = useActiveTenant();
  const { data: context } = useTenantContext(activeTenantId);
  const canWrite = hasTenantPermission(
    context?.permissions,
    TENANT_PERMISSIONS.MEMBER_ADDRESSES_UPDATE,
  );
  return (
    <TenantPermissionGate permission={TENANT_PERMISSIONS.MEMBER_ADDRESSES_READ}>
      <div className="space-y-6">
        <Button asChild variant="outline">
          <Link href={href(TENANT_PATHS.TEAM)}>
            <ArrowLeft className="size-4" />
            Back to team
          </Link>
        </Button>
        <Typography variant="h1" className="text-2xl font-semibold text-balance lg:text-2xl">
          Member addresses
        </Typography>
        {params?.memberId && (
          <AddressBook
            scope={{ kind: "member", memberId: params.memberId }}
            canCreate={canWrite && policyCreate}
            canUpdate={canWrite && policyUpdate}
            canDelete={canWrite && policyDelete}
          />
        )}
      </div>
    </TenantPermissionGate>
  );
}
