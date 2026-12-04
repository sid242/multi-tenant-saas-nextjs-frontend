"use client";

import { TENANT_PERMISSIONS } from "@/config/permissions";
import { hasTenantPermission, useActiveTenant, useTenantContext } from "@/features/tenants";
import { useCan } from "@/lib/auth/capabilities";

import { AddressBook } from "./address-book";

/** Renders the workspace address book component. */
export function WorkspaceAddressBook() {
  const policyCreate = useCan("addresses", "create");
  const policyUpdate = useCan("addresses", "update");
  const policyDelete = useCan("addresses", "delete");
  const { activeTenantId } = useActiveTenant();
  const { data: context } = useTenantContext(activeTenantId);
  return (
    <AddressBook
      scope={{ kind: "workspace" }}
      title="Workspace Addresses"
      description="Physical office locations, branches, and registered business addresses."
      canCreate={
        policyCreate &&
        hasTenantPermission(context?.permissions, TENANT_PERMISSIONS.ADDRESSES_WRITE)
      }
      canUpdate={
        policyUpdate &&
        hasTenantPermission(context?.permissions, TENANT_PERMISSIONS.ADDRESSES_WRITE)
      }
      canDelete={
        policyDelete &&
        hasTenantPermission(context?.permissions, TENANT_PERMISSIONS.ADDRESSES_DELETE)
      }
    />
  );
}
