"use client";

import { useMemo, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";

import { Can } from "@/components/auth/can";
import { ControlledSelect, FormWrapper } from "@/components/molecules/forms";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { TENANT_PERMISSIONS } from "@/config/permissions";
import { useHierarchyTree } from "@/features/hierarchy";
import { hasPermissionKey, useCapabilities } from "@/lib/auth/capabilities";
import { useDebouncedValue } from "@/lib/hooks";

import { useAssignmentAccess, useAssignmentRecords } from "../queries";
import { EntityAssignmentsControl } from "./entity-assignments-control";

const assignmentTargets = [
  { value: "Lead", label: "Lead", permission: "leads:read" },
  { value: "files", label: "File", permission: "files:read" },
  { value: "file-folders", label: "Folder", permission: "files:read" },
  { value: "groups", label: "Group", permission: "groups:read" },
  { value: "addresses", label: "Address", permission: "addresses:read" },
  { value: "reports", label: "Report", permission: "reports:read" },
  { value: "email-templates", label: "Email template", permission: "email-templates:read" },
  { value: "support-tickets", label: "Support ticket", permission: "support:read" },
  { value: "chat", label: "Chat channel", permission: "chat:read" },
  { value: "api-keys", label: "API key", permission: "api_keys:read" },
  { value: "webhooks", label: "Webhook", permission: "webhooks:read" },
  { value: "whatsapp-accounts", label: "WhatsApp account", permission: "whatsapp:account:read" },
  { value: "whatsapp-contacts", label: "WhatsApp contact", permission: "whatsapp:contact:read" },
  { value: "whatsapp-templates", label: "WhatsApp template", permission: "whatsapp:template:read" },
  { value: "whatsapp-campaigns", label: "WhatsApp campaign", permission: "whatsapp:campaign:read" },
  {
    value: "whatsapp-conversations",
    label: "WhatsApp conversation",
    permission: "whatsapp:conversation:read",
  },
];
const targetSchema = z.object({
  entityType: z.string().min(1, "Select a record type"),
  entityId: z.string().uuid("Select a record"),
});
type TargetValues = z.infer<typeof targetSchema>;

/** A workspace surface for all supported assignment targets, with authoritative record controls. */
export function RecordAssignmentsPanel() {
  const { data: capabilities } = useCapabilities();
  const [target, setTarget] = useState<TargetValues | null>(null);
  const [recordSearch, setRecordSearch] = useState("");
  const debouncedRecordSearch = useDebouncedValue(recordSearch, 250);
  const methods = useForm<TargetValues>({
    resolver: zodResolver(targetSchema),
    defaultValues: { entityType: "", entityId: "" },
  });
  const selectedEntityType = useWatch({ control: methods.control, name: "entityType" });
  const options = assignmentTargets.filter((item) =>
    hasPermissionKey(capabilities?.permissions, item.permission),
  );
  const { data: recordOptions = [], isLoading: recordsLoading } = useAssignmentRecords(
    selectedEntityType,
    debouncedRecordSearch || undefined,
    { enabled: Boolean(selectedEntityType) },
  );
  const selectRecordOptions = useMemo(
    () =>
      recordOptions.map((item) => ({
        value: item.id,
        label: item.label,
        description: item.subtitle ?? undefined,
      })),
    [recordOptions],
  );
  return (
    <Can do={TENANT_PERMISSIONS.HIERARCHY_READ}>
      <Card>
        <CardHeader>
          <CardTitle>Record assignments</CardTitle>
          <CardDescription>
            Choose a record type and record to manage assignees. Assignment policies can grant
            access to that record.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <FormWrapper methods={methods} onSubmit={setTarget} className="space-y-3">
            <ControlledSelect
              control={methods.control}
              name="entityType"
              label="Record type"
              returnPrimitiveValue
              isClearable={false}
              options={options}
              handleChange={() => {
                methods.setValue("entityId", "");
                setRecordSearch("");
                setTarget(null);
              }}
            />
            <ControlledSelect
              control={methods.control}
              name="entityId"
              label="Record"
              placeholder={selectedEntityType ? "Select a record…" : "Select a record type first"}
              searchPlaceholder="Search records…"
              returnPrimitiveValue
              loading={recordsLoading}
              disabled={!selectedEntityType}
              onSearchChange={setRecordSearch}
              options={selectRecordOptions}
            />
            <Button type="submit">Load assignments</Button>
          </FormWrapper>
          {target && (
            <RecordAssignmentTarget
              key={`${target.entityType}:${target.entityId}`}
              target={target}
            />
          )}
        </CardContent>
      </Card>
    </Can>
  );
}

function RecordAssignmentTarget({ target }: { target: TargetValues }) {
  const {
    data: access,
    isError,
    isLoading,
  } = useAssignmentAccess(target.entityType, target.entityId);
  const { data: members = [] } = useHierarchyTree();
  if (isLoading) return <p className="text-muted-foreground text-sm">Checking record access...</p>;
  if (isError)
    return (
      <p role="alert" className="text-destructive text-sm">
        This record could not be loaded. Check its ID and your access.
      </p>
    );
  return (
    <EntityAssignmentsControl
      entityType={target.entityType}
      entityId={target.entityId}
      canManage={access?.canManage === true}
      members={members
        .filter((member) => member.status === "ACTIVE")
        .map((member) => ({
          id: member.id,
          label:
            member.displayName ?? (`${member.firstName} ${member.lastName}`.trim() || member.email),
        }))}
    />
  );
}
