"use client";

import { useFormContext, useWatch } from "react-hook-form";

import {
  ControlledInput,
  ControlledSelect,
  ControlledTextarea,
} from "@/components/molecules/forms";

import type { SupportRequest } from "../schemas";

/** Render support boundaries using the page's shared form context and caller permissions. */
export function SupportAccessFields({
  canWrite,
  canImpersonate,
}: {
  canWrite: boolean;
  canImpersonate: boolean;
}) {
  const { control } = useFormContext<SupportRequest>();
  const scope = useWatch({ control, name: "scope" });
  return (
    <>
      <ControlledInput name="tenantId" label="Workspace ID" required />
      {canImpersonate ? (
        <ControlledInput
          name="targetUserId"
          label="Target user ID (optional)"
          description="Leave empty for workspace-level access."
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
