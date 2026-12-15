"use client";

import { useMemo, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertTriangle,
  CheckCircle2,
  HelpCircle,
  Lock,
  Shield,
  ShieldCheck,
  Users,
  XCircle,
} from "lucide-react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";

import { ControlledSelect, FormWrapper } from "@/components/molecules/forms";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { TENANT_PERMISSIONS } from "@/config/permissions";
import { useAssignmentRecords } from "@/features/assignments/queries";
import { useShifts } from "@/features/org/queries";
import { usePermission } from "@/lib/auth/capabilities";
import { useDebouncedValue } from "@/lib/hooks";

import { useExplainMemberAccess, usePermissions } from "../queries";

interface MemberAccessExplainerProps {
  tenantId: string;
  memberId: string;
}

const COMMON_PERMISSIONS = [
  { key: "files:read", name: "Read Files", module: "File Storage" },
  { key: "files:upload", name: "Upload Files", module: "File Storage" },
  { key: "members:read", name: "View Members", module: "Team & Members" },
  { key: "members:invite", name: "Invite Members", module: "Team & Members" },
  { key: "members:delete", name: "Remove Members", module: "Team & Members" },
  { key: "roles:read", name: "View Roles", module: "Access Control & Roles" },
  { key: "roles:create", name: "Create Roles", module: "Access Control & Roles" },
  { key: "roles:assign", name: "Assign Roles", module: "Access Control & Roles" },
  { key: "audit:read", name: "Read Audit Trail", module: "Security & Audit" },
  { key: "tenants:update", name: "Update Workspace", module: "Workspace" },
];

const explainFormSchema = z.object({
  permission: z.string().min(1),
  operation: z.string(),
  recordId: z.union([z.string().uuid(), z.literal("")]),
  targetType: z.string().max(80),
});
type ExplainFormValues = z.infer<typeof explainFormSchema>;

const TARGET_TYPE_OPTIONS = [
  { value: "", label: "Default for permission" },
  { value: "FileFolder", label: "FileFolder (Folders)" },
  { value: "Shift", label: "Shift (Work Shifts)" },
  { value: "Payment", label: "Payment (Billing Payments)" },
  { value: "Subscription", label: "Subscription (Workspace Subscriptions)" },
];

function resolveAssignmentEntityType(permission: string, targetType: string): string | null {
  if (targetType === "FileFolder") return "file-folders";
  if (targetType === "Shift") return null;
  const domain = permission.split(":")[0];
  if (permission.startsWith("whatsapp:account") || permission.startsWith("whatsapp:phone-number"))
    return "whatsapp-accounts";
  if (permission.startsWith("whatsapp:contact")) return "whatsapp-contacts";
  if (permission.startsWith("whatsapp:template")) return "whatsapp-templates";
  if (permission.startsWith("whatsapp:campaign")) return "whatsapp-campaigns";
  if (permission.startsWith("whatsapp:conversation") || permission.startsWith("whatsapp:message"))
    return "whatsapp-conversations";
  const map: Record<string, string> = {
    leads: "Lead",
    files: "files",
    groups: "groups",
    addresses: "addresses",
    reports: "reports",
    "email-templates": "email-templates",
    support: "support-tickets",
    chat: "chat",
    api_keys: "api-keys",
    webhooks: "webhooks",
  };
  return map[domain ?? ""] ?? null;
}

/** Explain a permission or a stored workspace record without trusting supplied attributes. */
export function MemberAccessExplainer({ tenantId, memberId }: MemberAccessExplainerProps) {
  const { data: platformPermissions = [] } = usePermissions();
  const canReadHierarchy = usePermission(TENANT_PERMISSIONS.HIERARCHY_READ, tenantId);
  const canReadShifts = usePermission(TENANT_PERMISSIONS.SHIFTS_READ, tenantId);
  const [recordSearch, setRecordSearch] = useState("");
  const debouncedRecordSearch = useDebouncedValue(recordSearch, 250);
  const methods = useForm<ExplainFormValues>({
    resolver: zodResolver(explainFormSchema),
    defaultValues: { permission: "files:read", operation: "", recordId: "", targetType: "" },
  });
  const watchedPermission = useWatch({ control: methods.control, name: "permission" });
  const watchedTargetType = useWatch({ control: methods.control, name: "targetType" });
  const assignmentEntityType = resolveAssignmentEntityType(
    watchedPermission ?? "",
    watchedTargetType ?? "",
  );
  const { data: assignmentRecords = [], isLoading: recordsLoading } = useAssignmentRecords(
    assignmentEntityType ?? "",
    debouncedRecordSearch || undefined,
    { enabled: Boolean(assignmentEntityType) && canReadHierarchy },
  );
  const { data: shiftRecords = [], isLoading: shiftsLoading } = useShifts({
    enabled: watchedTargetType === "Shift" && canReadShifts,
  });
  const recordOptions = useMemo(() => {
    if (watchedTargetType === "Shift") {
      return [
        { value: "", label: "No specific record" },
        ...shiftRecords.map((shift) => ({
          value: shift.id,
          label: `${shift.name} (${shift.startTime}–${shift.endTime})`,
        })),
      ];
    }
    return [
      { value: "", label: "No specific record" },
      ...assignmentRecords.map((item) => ({
        value: item.id,
        label: item.label,
        description: item.subtitle ?? undefined,
      })),
    ];
  }, [watchedTargetType, shiftRecords, assignmentRecords]);
  const [selection, setSelection] = useState<{
    permission: string;
    recordId?: string;
    targetType?: string;
    policyResource?: string;
    policyAction?: string;
  }>({ permission: "files:read" });
  const { permission: selectedPermission, ...target } = selection;
  const {
    data: explanation,
    isLoading,
    isError,
  } = useExplainMemberAccess(tenantId, memberId, selectedPermission, target);
  const inspect = (values: ExplainFormValues) => {
    if (values.permission !== selectedPermission) methods.setValue("operation", "");
    const [policyResource, policyAction] =
      values.permission === selectedPermission ? values.operation.split(":") : [];
    setSelection({
      permission: values.permission,
      recordId: values.recordId || undefined,
      targetType: values.targetType || undefined,
      policyResource: policyResource || undefined,
      policyAction: policyAction || undefined,
    });
  };

  const permissionOptions =
    platformPermissions.length > 0
      ? platformPermissions.map((p) => ({
          key: p.key,
          name: p.name,
          module: p.category ?? "General",
        }))
      : COMMON_PERMISSIONS;

  return (
    <div className="border-border/70 bg-accent/10 space-y-3 rounded-xl border p-3">
      <div>
        <h4 className="text-foreground flex items-center gap-1.5 text-xs font-semibold">
          <HelpCircle className="text-primary size-3.5" /> Permission Access Explainer
        </h4>
        <p className="text-muted-foreground text-xs">
          Inspect RBAC grants and policy decisions. Record checks load attributes from the workspace
          database; other business guards still apply.
        </p>
      </div>

      <FormWrapper methods={methods} onSubmit={inspect} className="space-y-3">
        <ControlledSelect
          control={methods.control}
          name="permission"
          label="Inspect permission"
          returnPrimitiveValue
          isClearable={false}
          handleChange={() => {
            methods.setValue("recordId", "");
            setRecordSearch("");
          }}
          options={permissionOptions.map((option) => ({
            value: option.key,
            label: `${option.key} - ${option.name}`,
          }))}
        />
        {(explanation?.policyTargets?.length ?? 0) > 1 && (
          <ControlledSelect
            control={methods.control}
            name="operation"
            label="Policy operation"
            placeholder="Choose an operation"
            returnPrimitiveValue
            options={(explanation?.policyTargets ?? []).map((operation) => ({
              value: `${operation.resource}:${operation.action}`,
              label: `${operation.resource}:${operation.action}`,
            }))}
          />
        )}
        <ControlledSelect
          control={methods.control}
          name="targetType"
          label="Target type (optional)"
          placeholder="Default for permission"
          returnPrimitiveValue
          handleChange={() => {
            methods.setValue("recordId", "");
            setRecordSearch("");
          }}
          options={TARGET_TYPE_OPTIONS}
          description="Use FileFolder for folders, Shift for shifts, Payment or Subscription for billing variants."
        />
        <ControlledSelect
          control={methods.control}
          name="recordId"
          label="Record (optional)"
          placeholder={
            assignmentEntityType || watchedTargetType === "Shift"
              ? "Select a record (optional)…"
              : "No record selection for this permission"
          }
          searchPlaceholder="Search records…"
          returnPrimitiveValue
          loading={recordsLoading || shiftsLoading}
          disabled={!assignmentEntityType && watchedTargetType !== "Shift"}
          onSearchChange={setRecordSearch}
          options={recordOptions}
        />
        <Button type="submit" size="sm" disabled={isLoading}>
          Explain access
        </Button>
      </FormWrapper>

      {isLoading ? (
        <div className="space-y-2 pt-1">
          <Skeleton className="h-7 w-full rounded-lg" />
          <Skeleton className="h-14 w-full rounded-lg" />
        </div>
      ) : isError ? (
        <div className="border-destructive/20 bg-destructive/5 text-destructive flex items-center gap-2 rounded-lg border p-2.5 text-xs">
          <AlertTriangle className="size-4 shrink-0" />
          <span>Unable to trace access rules for this permission.</span>
        </div>
      ) : explanation ? (
        <div className="space-y-2.5 pt-1">
          <div className="border-border/60 bg-background/80 flex items-center justify-between rounded-lg border px-2.5 py-1.5">
            <span className="text-muted-foreground text-xs font-medium">Effective Decision:</span>
            {explanation.requiresRecord || explanation.requiresOperation ? (
              <Badge variant="outline" className="gap-1 text-xs">
                NEEDS TARGET OR OPERATION
              </Badge>
            ) : explanation.allowed ? (
              <Badge className="bg-success text-primary-foreground hover:bg-success gap-1 text-xs">
                <CheckCircle2 className="size-3" /> ALLOWED
              </Badge>
            ) : (
              <Badge variant="destructive" className="gap-1 text-xs">
                <XCircle className="size-3" /> DENIED
              </Badge>
            )}
          </div>

          <div className="space-y-1.5">
            <span className="text-muted-foreground text-xs font-bold tracking-wider uppercase">
              Provenance & Reasoning Trail
            </span>
            <div className="space-y-1.5">
              {explanation.reasons?.map((reason, idx) => (
                <div
                  key={idx}
                  className="border-border/50 bg-background/60 space-y-1 rounded-lg border p-2 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-foreground flex items-center gap-1.5 text-xs font-semibold">
                      {reason.source === "OWNER" && (
                        <Shield className="text-primary dark:text-primary size-3" />
                      )}
                      {reason.source === "DIRECT_ROLE" && (
                        <ShieldCheck className="text-info dark:text-info size-3" />
                      )}
                      {reason.source === "GROUP_ROLE" && (
                        <Users className="text-info dark:text-info size-3" />
                      )}
                      {reason.source === "MODULE_DISABLED" && (
                        <Lock className="text-warning dark:text-warning size-3" />
                      )}
                      {reason.name}
                    </span>
                    <Badge
                      variant="outline"
                      className={`h-4 px-1 py-0 font-mono text-xs ${
                        reason.granted
                          ? "border-success/30 text-success dark:text-success"
                          : "border-muted text-muted-foreground"
                      }`}
                    >
                      {reason.source}
                    </Badge>
                  </div>
                  <p className="text-muted-foreground text-xs leading-relaxed">{reason.detail}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
