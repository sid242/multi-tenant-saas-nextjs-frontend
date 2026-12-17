"use client";

import { useMemo, useState } from "react";
import { useFormContext, useWatch } from "react-hook-form";

import { ControlledSelect, ControlledTextarea } from "@/components/molecules/forms";
import { usePlatformTenantMemberOptions, usePlatformTenantOptions } from "@/features/platform";
import { useDebouncedValue } from "@/lib/hooks";

import type { SupportRequest } from "../schemas";

/** Render support boundaries using the page's shared form context and caller permissions. */
export function SupportAccessFields({
  canWrite,
  canImpersonate,
}: {
  canWrite: boolean;
  canImpersonate: boolean;
}) {
  const { control, setValue } = useFormContext<SupportRequest>();
  const scope = useWatch({ control, name: "scope" });
  const tenantId = useWatch({ control, name: "tenantId" });
  const [tenantSearch, setTenantSearch] = useState("");
  const [memberSearch, setMemberSearch] = useState("");
  const debouncedTenantSearch = useDebouncedValue(tenantSearch, 250);
  const debouncedMemberSearch = useDebouncedValue(memberSearch, 250);

  const { data: tenantsData, isLoading: tenantsLoading } = usePlatformTenantOptions({
    limit: 50,
    search: debouncedTenantSearch || undefined,
  });
  const { data: membersData = [], isLoading: membersLoading } = usePlatformTenantMemberOptions(
    canImpersonate ? tenantId : "",
    debouncedMemberSearch || undefined,
  );

  const tenantOptions = useMemo(
    () =>
      (tenantsData?.items ?? []).map((tenant) => ({
        value: tenant.id,
        label: `${tenant.name} (${tenant.slug})`,
        description: `${tenant.plan} · ${tenant.status}`,
      })),
    [tenantsData?.items],
  );

  const memberOptions = useMemo(
    () => [
      { value: "", label: "Workspace-level access (no specific member)" },
      ...membersData.map((member) => {
        const fullName =
          member.name || [member.firstName, member.lastName].filter(Boolean).join(" ").trim();
        return {
          value: member.userId,
          label: fullName ? `${fullName} (${member.email})` : member.email,
          description: member.roleName,
        };
      }),
    ],
    [membersData],
  );

  return (
    <>
      <ControlledSelect
        name="tenantId"
        label="Workspace"
        required
        placeholder="Select a workspace…"
        searchPlaceholder="Search workspace by name or slug…"
        options={tenantOptions}
        loading={tenantsLoading}
        onSearchChange={setTenantSearch}
        returnPrimitiveValue
        isClearable={false}
        handleChange={() => {
          setValue("targetUserId", "");
          setMemberSearch("");
        }}
      />
      {canImpersonate ? (
        <ControlledSelect
          name="targetUserId"
          label="Target member (optional)"
          placeholder={
            tenantId ? "Workspace-level access (no specific member)" : "Select a workspace first"
          }
          searchPlaceholder="Search member by name or email…"
          description="Leave empty for workspace-level access."
          options={memberOptions}
          loading={membersLoading}
          disabled={!tenantId}
          onSearchChange={setMemberSearch}
          returnPrimitiveValue
        />
      ) : null}
      <ControlledSelect
        name="scope"
        label="Access scope"
        options={[
          { label: "Read only", value: "READ_ONLY" },
          ...(canWrite
            ? [
                { label: "Assistance with limited writes", value: "ASSIST" },
                { label: "Full support administration", value: "FULL_ADMIN" },
              ]
            : []),
        ]}
        returnPrimitiveValue
      />
      {scope !== "READ_ONLY" ? (
        <ControlledSelect
          name="kind"
          label="Approval authority for write access"
          options={[
            { label: "Another authorized platform operator", value: "STAFF" },
            { label: "A workspace owner", value: "TENANT_CONSENT" },
          ]}
          returnPrimitiveValue
        />
      ) : null}
      <ControlledTextarea name="reason" label="Reason and ticket reference" required />
      <ControlledSelect
        name="durationMinutes"
        label="Duration"
        options={[15, 30, 60, 120].map((value) => ({ label: `${value} minutes`, value }))}
        returnPrimitiveValue
      />
    </>
  );
}
