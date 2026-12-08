"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2Icon, ClockIcon, ShieldCheckIcon } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { ControlledInput, ControlledSelect, FormWrapper } from "@/components/molecules/forms";
import { SubmitButton } from "@/components/molecules/submit-button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDateTime } from "@/lib/format";

import { useTenantAuditPolicy, useUpdateTenantAuditPolicy } from "../queries";
import { updateTenantAuditPolicySchema, type UpdateTenantAuditPolicyInput } from "../schemas";
import type { TenantAuditPolicy } from "../types";

const COMPLIANCE_STANDARDS = [
  { value: "SOC2", label: "SOC2 Type II" },
  { value: "HIPAA", label: "HIPAA (Healthcare)" },
  { value: "GDPR", label: "GDPR (EU Privacy)" },
  { value: "ISO27001", label: "ISO 27001" },
  { value: "CUSTOM", label: "Custom Enterprise" },
];

interface AuditRetentionCardProps {
  tenantId: string;
  isPolicyManageAllowed?: boolean;
}

/** Renders the audit retention card component. */
export function AuditRetentionCard({
  tenantId,
  isPolicyManageAllowed = true,
}: AuditRetentionCardProps) {
  const { data: policy, isLoading } = useTenantAuditPolicy(tenantId);

  return (
    <Card className="shadow-xs">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ClockIcon className="text-primary h-5 w-5" />
            <CardTitle className="text-lg">Audit Log Retention &amp; Compliance</CardTitle>
          </div>
          <Badge variant="outline" className="border-primary/40 text-primary">
            <ShieldCheckIcon className="mr-1 h-3.5 w-3.5" />
            {policy?.complianceFramework || "SOC2"}
          </Badge>
        </div>
        <CardDescription>
          Configure how long security audit events are retained and queryable before automatic
          archival.
        </CardDescription>
      </CardHeader>

      <CardContent>
        <AuditRetentionFormInner
          key={policy?.id ?? "default"}
          tenantId={tenantId}
          policy={policy}
          isLoading={isLoading}
          isPolicyManageAllowed={isPolicyManageAllowed}
        />
      </CardContent>
    </Card>
  );
}

interface AuditRetentionFormInnerProps {
  tenantId: string;
  policy?: TenantAuditPolicy;
  isLoading: boolean;
  isPolicyManageAllowed: boolean;
}

function AuditRetentionFormInner({
  tenantId,
  policy,
  isLoading,
  isPolicyManageAllowed,
}: AuditRetentionFormInnerProps) {
  const updatePolicyMutation = useUpdateTenantAuditPolicy(tenantId);

  const methods = useForm<UpdateTenantAuditPolicyInput>({
    resolver: zodResolver(updateTenantAuditPolicySchema),
    defaultValues: {
      retentionDays: policy?.retentionDays ?? 90,
      complianceFramework: policy?.complianceFramework ?? "SOC2",
    },
  });

  const handleSave = async (values: UpdateTenantAuditPolicyInput) => {
    if (!isPolicyManageAllowed) {
      toast.error("You lack permission to update audit retention policies.");
      return;
    }

    try {
      await updatePolicyMutation.mutateAsync({
        retentionDays: Number(values.retentionDays),
        complianceFramework: values.complianceFramework,
      });
      toast.success("Retention policy updated successfully");
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to update retention policy";
      toast.error(message);
    }
  };

  return (
    <FormWrapper methods={methods} onSubmit={handleSave} className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <ControlledInput
          name="retentionDays"
          label="Retention Window (Days)"
          type="number"
          min={7}
          max={3650}
          disabled={isLoading || !isPolicyManageAllowed}
          hint="Standard plans allow up to 90 days. Enterprise plans allow up to 3650 days (10 years)."
          handleChange={(e) => {
            const parsed = Number(e?.target?.value);
            methods.setValue("retentionDays", Number.isFinite(parsed) ? parsed : 0, {
              shouldValidate: true,
              shouldDirty: true,
            });
          }}
        />

        <ControlledSelect
          name="complianceFramework"
          label="Compliance Standard"
          placeholder="Select standard"
          options={COMPLIANCE_STANDARDS}
          returnPrimitiveValue
          isClearable={false}
          disabled={isLoading || !isPolicyManageAllowed}
          hint="Framework used to format metadata hashes in automated compliance exports."
        />
      </div>

      <div className="flex items-center justify-between pt-2">
        <div className="text-muted-foreground text-xs">
          {policy?.lastArchivedAt ? (
            <>Last automatic archival run: {formatDateTime(policy.lastArchivedAt)}</>
          ) : (
            <>Logs are actively maintained according to policy schedule.</>
          )}
        </div>

        <SubmitButton
          pending={updatePolicyMutation.isPending}
          pendingText="Saving..."
          disabled={isLoading || updatePolicyMutation.isPending || !isPolicyManageAllowed}
        >
          <CheckCircle2Icon className="mr-2 h-4 w-4" />
          Save Policy
        </SubmitButton>
      </div>
    </FormWrapper>
  );
}
