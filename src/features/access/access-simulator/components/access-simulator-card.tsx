"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { PlayIcon, SparklesIcon, TerminalIcon } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { ControlledInput, ControlledSelect, FormWrapper } from "@/components/molecules/forms";
import { StatusBadge } from "@/components/molecules/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getErrorMessage } from "@/lib/api/errors";

import { useSimulateAccess } from "../queries";
import { simulateAccessSchema, type SimulateAccessFormInput } from "../schemas";
import type { SimulationResult } from "../types";

interface AccessSimulatorCardProps {
  tenantId: string;
  defaultUserId?: string;
  members?: Array<{ id: string; userId: string; name: string | null; email: string }>;
}

const COMMON_PERMISSIONS = [
  { key: "files:read", label: "View Workspace Files (files:read)" },
  { key: "files:write", label: "Upload & Edit Files (files:write)" },
  { key: "members:invite", label: "Invite Members (members:invite)" },
  { key: "roles:assign", label: "Assign Member Roles (roles:assign)" },
  { key: "audit:read", label: "View Audit Logs (audit:read)" },
  { key: "audit:export", label: "Export Audit Logs (audit:export)" },
  { key: "tenants:update", label: "Update Workspace Settings (tenants:update)" },
  { key: "tenants:delete", label: "Delete Workspace (tenants:delete)" },
];

/** Renders the access simulator card component. */
export function AccessSimulatorCard({
  tenantId,
  defaultUserId = "",
  members = [],
}: AccessSimulatorCardProps) {
  const [useCustomPerm, setUseCustomPerm] = useState(false);
  const [result, setResult] = useState<SimulationResult | null>(null);
  const methods = useForm<SimulateAccessFormInput>({
    resolver: zodResolver(simulateAccessSchema),
    defaultValues: { userId: defaultUserId, permission: "files:read" },
  });
  const simulateMutation = useSimulateAccess(tenantId);

  const handleSimulate = async (input: SimulateAccessFormInput) => {
    setResult(null);
    try {
      setResult(await simulateMutation.mutateAsync(input));
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  return (
    <Card className="shadow-xs">
      <CardHeader>
        <div className="flex items-center gap-2">
          <SparklesIcon className="text-primary h-5 w-5" />
          <CardTitle className="text-lg">Zero-Mutation Access Simulator</CardTitle>
        </div>
        <CardDescription>
          Simulate authorization checks for any member and permission without altering database
          state or triggering side effects.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-6">
        <FormWrapper methods={methods} onSubmit={handleSimulate}>
          <div className="grid gap-4 sm:grid-cols-2">
            {members.length ? (
              <ControlledSelect
                name="userId"
                label="Target member"
                returnPrimitiveValue
                isClearable={false}
                options={members.map((member) => ({
                  value: member.userId,
                  label: member.name ? member.name + " (" + member.email + ")" : member.email,
                }))}
              />
            ) : (
              <ControlledInput name="userId" label="Target user ID" />
            )}

            <div className="space-y-2">
              {useCustomPerm ? (
                <ControlledInput
                  name="permission"
                  label="Permission key"
                  placeholder="e.g. files:read"
                />
              ) : (
                <ControlledSelect
                  name="permission"
                  label="Target permission"
                  returnPrimitiveValue
                  isClearable={false}
                  options={COMMON_PERMISSIONS.map(({ key, label }) => ({ value: key, label }))}
                />
              )}
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  if (useCustomPerm)
                    methods.setValue("permission", "files:read", { shouldValidate: true });
                  setUseCustomPerm(!useCustomPerm);
                }}
              >
                {useCustomPerm ? "Select from list" : "Enter custom key"}
              </Button>
            </div>
          </div>
          <div className="flex justify-end">
            <Button type="submit" loading={simulateMutation.isPending}>
              {!simulateMutation.isPending && <PlayIcon aria-hidden="true" />} Simulate Access Rule
            </Button>
          </div>
        </FormWrapper>
        {/* Simulation Output */}
        {result && (
          <div className="bg-muted/20 space-y-4 rounded-lg border p-4">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2">
                <StatusBadge
                  tone={result.allowed ? "success" : "destructive"}
                  label={result.allowed ? "Allowed" : "Denied"}
                />
                <span className="text-muted-foreground font-mono text-xs">
                  Read-only simulation
                </span>
              </div>

              {(result.matchedRoles?.length ?? 0) > 0 && (
                <div className="flex flex-wrap gap-1">
                  {result.matchedRoles.map((r) => (
                    <Badge key={r} variant="secondary" className="text-xs">
                      Role: {r}
                    </Badge>
                  ))}
                  {result.matchedGroups.map((g) => (
                    <Badge key={g} variant="outline" className="border-info/30 text-info text-xs">
                      Group: {g}
                    </Badge>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-background rounded-md border p-3 text-xs">
              <span className="text-muted-foreground font-semibold">
                {result.allowed ? "Why access was granted" : "Why access was denied"}{" "}
              </span>
              <span
                className={
                  result.allowed ? "text-success font-medium" : "text-destructive font-medium"
                }
              >
                {result.reason}
              </span>
            </div>

            {/* Step-by-Step Evaluation Trace */}
            <div className="space-y-2">
              <div className="text-muted-foreground flex items-center gap-1.5 text-xs font-semibold">
                <TerminalIcon className="h-4 w-4" />
                Step-by-Step Evaluation Trace ({result.evaluationTrace?.length ?? 0} steps)
              </div>
              <div className="bg-muted text-foreground max-h-56 overflow-x-auto rounded-md p-3 font-mono text-xs">
                {result.evaluationTrace?.map((step, idx) => (
                  <div
                    key={idx}
                    className={`py-0.5 ${
                      step.includes("[DECISION: ALLOW]") ||
                      step.includes("[PASS]") ||
                      step.includes("[MATCH]")
                        ? "text-success"
                        : step.includes("[DENY]") || step.includes("[FAIL]")
                          ? "text-destructive font-semibold"
                          : "text-muted-foreground"
                    }`}
                  >
                    {step}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
