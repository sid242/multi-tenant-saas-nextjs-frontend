"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { Can } from "@/components/auth/can";
import { ControlledInput, ControlledSelect, FormWrapper } from "@/components/molecules/forms";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { TENANT_PERMISSIONS } from "@/config/permissions";
import { useHierarchyTree } from "@/features/hierarchy";
import { hasPermissionKey, useCapabilities } from "@/lib/auth/capabilities";

import { useAssignmentAccess } from "../queries";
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
  entityType: z.string().min(1),
  entityId: z.string().uuid("Enter a record UUID"),
});
type TargetValues = z.infer<typeof targetSchema>;

/** A workspace surface for all supported assignment targets, with authoritative record controls. */
export function RecordAssignmentsPanel() {
  const { data: capabilities } = useCapabilities();
  const [target, setTarget] = useState<TargetValues | null>(null);
  const methods = useForm<TargetValues>({
    resolver: zodResolver(targetSchema),
    defaultValues: { entityType: "", entityId: "" },
  });
  const options = assignmentTargets.filter((item) =>
    hasPermissionKey(capabilities?.permissions, item.permission),
  );
  return (
    <Can do={TENANT_PERMISSIONS.HIERARCHY_READ}>
      <Card>
        <CardHeader>
          <CardTitle>Record assignments</CardTitle>
          <CardDescription>
            Find a record by its ID to manage assignees. Assignment policies can grant access to
            that record.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <FormWrapper methods={methods} onSubmit={setTarget} className="space-y-3">
            <ControlledSelect
              control={methods.control}
              name="entityType"
              label="Record type"
              options={options}
            />
            <ControlledInput
              control={methods.control}
              name="entityId"
              label="Record ID"
              placeholder="Workspace record UUID"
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
