"use client";

import { TENANT_PERMISSIONS } from "@/config/permissions";
import { hasTenantPermission, useActiveTenant, useTenantContext } from "@/features/tenants";

import { AddressBook } from "./address-book";

export function WorkspaceAddressBook() {
  const { activeTenantId } = useActiveTenant();
  const { data: context } = useTenantContext(activeTenantId);
  return (
    <AddressBook
      scope={{ kind: "workspace" }}
      title="Workspace Addresses"
      description="Physical office locations, branches, and registered business addresses."
      canWrite={hasTenantPermission(context?.permissions, TENANT_PERMISSIONS.ADDRESSES_WRITE)}
      canDelete={hasTenantPermission(context?.permissions, TENANT_PERMISSIONS.ADDRESSES_DELETE)}
    />
  );
}
