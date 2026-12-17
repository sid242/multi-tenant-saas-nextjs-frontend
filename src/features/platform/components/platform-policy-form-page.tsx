"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, Code2, Shield } from "lucide-react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";

import {
  ControlledInput,
  ControlledSelect,
  ControlledSwitch,
  ControlledTextarea,
  FormWrapper,
} from "@/components/molecules/forms";
import { SubmitButton } from "@/components/molecules/submit-button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { PLATFORM_ROUTES } from "@/config/routes";
import { createPolicySchema, type CreatePolicyFormValues } from "@/features/access/policies";
import { getErrorMessage } from "@/lib/api/errors";

import {
  useCreatePlatformPolicy,
  usePlatformPolicy,
  usePlatformPolicyRegistry,
  useUpdatePlatformPolicy,
} from "../queries";
import { PlatformPolicyDryRunCard } from "./platform-policy-dry-run-card";

const EFFECT_OPTIONS = [
  { label: "ALLOW — Permit Operation when conditions match", value: "allow" },
  { label: "DENY — Explicitly Forbid (Overrides all ALLOW policies)", value: "deny" },
];

const PLATFORM_PRESETS = [
  { label: "Unconditional policy", value: JSON.stringify({ always: true }, null, 2) },
  {
    label: "Active records",
    value: JSON.stringify(
      { attribute: "resource.status", operator: "$eq", value: "ACTIVE" },
      null,
      2,
    ),
  },
];

interface PlatformPolicyFormPageProps {
  policyId?: string;
}

/** Renders the platform policy form page component. */
export function PlatformPolicyFormPage({ policyId }: PlatformPolicyFormPageProps) {
  const router = useRouter();
  const { data: registry } = usePlatformPolicyRegistry();
  const isEditing = Boolean(policyId);

  const [formError, setFormError] = useState<string | null>(null);

  const { data: policy, isLoading: policyLoading } = usePlatformPolicy(policyId ?? "");
  const createMutation = useCreatePlatformPolicy();
  const updateMutation = useUpdatePlatformPolicy();

  const methods = useForm<CreatePolicyFormValues>({
    resolver: zodResolver(createPolicySchema),
    defaultValues: {
      name: "",
      description: "",
      resource: "tenants",
      action: "read",
      effect: "allow",
      conditionsJson: JSON.stringify({ always: true }, null, 2),
      priority: 0,
      isActive: true,
    },
  });

  useEffect(() => {
    if (isEditing && policy) {
      methods.reset({
        name: policy.name ?? "",
        description: policy.description ?? "",
        resource: policy.resource ?? "tenants",
        action: policy.action ?? "read",
        effect: policy.effect ?? "allow",
        conditionsJson: JSON.stringify(policy.conditions ?? {}, null, 2),
        priority: policy.priority ?? 0,
        isActive: policy.isActive ?? true,
      });
    }
  }, [isEditing, policy, methods]);

  const onSubmit = async (values: CreatePolicyFormValues) => {
    setFormError(null);
    let parsedConditions: Record<string, unknown> = {};
    try {
      parsedConditions = JSON.parse(values.conditionsJson);
    } catch {
      setFormError("Conditions must be valid JSON");
      return;
    }

    try {
      if (isEditing && policyId) {
        await updateMutation.mutateAsync({
          policyId,
          input: {
            name: values.name.trim(),
            description: values.description?.trim() || undefined,
            resource: values.resource.trim(),
            action: values.action.trim(),
            effect: values.effect,
            conditions: parsedConditions,
            priority: Number(values.priority ?? 0),
            isActive: Boolean(values.isActive),
          },
        });
        toast.success(`Platform policy "${values.name}" updated successfully!`);
      } else {
        await createMutation.mutateAsync({
          name: values.name.trim(),
          description: values.description?.trim() || undefined,
          resource: values.resource.trim(),
          action: values.action.trim(),
          effect: values.effect,
          conditions: parsedConditions,
          priority: Number(values.priority ?? 0),
          isActive: Boolean(values.isActive),
        });
        toast.success(`Platform policy "${values.name}" created successfully!`);
      }
      router.push(PLATFORM_ROUTES.POLICIES);
    } catch (err: unknown) {
      setFormError(
        getErrorMessage(
          err,
          isEditing ? "Failed to update platform policy" : "Failed to create platform policy",
        ),
      );
    }
  };

  const selectedResource = useWatch({ control: methods.control, name: "resource" });
  const selectedAction = useWatch({ control: methods.control, name: "action" });
  const selectedEffect = useWatch({ control: methods.control, name: "effect" });
  const conditionsJson = useWatch({ control: methods.control, name: "conditionsJson" });
  const attributes =
    registry?.resources.find((resource) => resource.resource === selectedResource)?.attributes ??
    [];
  const isPending = createMutation.isPending || updateMutation.isPending;

  if (isEditing && policyLoading) {
    return (
      <div className="mx-auto max-w-4xl space-y-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-64 w-full rounded-2xl" />
        <Skeleton className="h-48 w-full rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-12">
      {/* Header & Breadcrumb */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <Button
            variant="ghost"
            size="sm"
            asChild
            className="text-muted-foreground hover:text-foreground -ml-2 gap-1.5"
          >
            <Link href={PLATFORM_ROUTES.POLICIES}>
              <ArrowLeft className="h-4 w-4" />
              Back to Platform Policies
            </Link>
          </Button>
          <h1 className="text-foreground text-2xl font-bold tracking-tight">
            {isEditing
              ? `Edit Platform Policy: ${policy?.name ?? "Details"}`
              : "Create Platform Policy"}
          </h1>
          <p className="text-muted-foreground text-sm">
            {isEditing
              ? "Modify dynamic evaluation conditions, effect, and internal resource targets."
              : "Define a policy for internal platform operations."}
          </p>
        </div>
      </div>

      {formError && (
        <Alert variant="destructive">
          <AlertDescription>{formError}</AlertDescription>
        </Alert>
      )}

      {/* FormWrapper with Controlled Components */}
      <FormWrapper methods={methods} onSubmit={onSubmit} className="space-y-6">
        {/* Card 1: Identification & Target */}
        <Card className="border-border/80 shadow-xs">
          <CardHeader className="pb-4">
            <div className="flex items-center gap-2">
              <div className="bg-primary/10 text-primary dark:text-primary flex h-8 w-8 items-center justify-center rounded-lg">
                <Shield className="h-4 w-4" />
              </div>
              <div>
                <CardTitle className="text-base font-semibold">Policy Target & Action</CardTitle>
                <CardDescription className="text-xs">
                  Platform resource domain, operation verb, and effect.
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <ControlledInput
              control={methods.control}
              name="name"
              label="Platform Policy Name"
              placeholder="e.g. Support Staff Active Tenants Scoping"
              required
            />

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <ControlledInput
                control={methods.control}
                name="resource"
                label="Resource Target"
                placeholder="e.g. tenants, billing, or platform_staff"
                description="Internal operational resource."
                required
              />
              <ControlledInput
                control={methods.control}
                name="action"
                label="Action Verb"
                placeholder="e.g. read, manage, or *"
                description="Operation or capability (* for wildcard)."
                required
              />
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <ControlledSelect
                control={methods.control}
                name="effect"
                label="Policy Effect"
                options={EFFECT_OPTIONS}
                returnPrimitiveValue
                required
              />
              <ControlledInput
                control={methods.control}
                name="priority"
                type="number"
                label="Evaluation Priority"
                placeholder="0"
                description="Platform deny policies are enforced at every priority and cannot be overridden by tenant allow policies."
              />
            </div>

            <ControlledTextarea
              control={methods.control}
              name="description"
              label="Policy Description"
              placeholder="Explain the security purpose of this internal platform policy..."
              rows={2}
            />
          </CardContent>
        </Card>

        {/* Card 2: Conditions (JSON Tree) */}
        <Card className="border-border/80 shadow-xs">
          <CardHeader className="pb-4">
            <div className="flex items-center gap-2">
              <div className="bg-success/10 text-success dark:text-success flex h-8 w-8 items-center justify-center rounded-lg">
                <Code2 className="h-4 w-4" />
              </div>
              <div>
                <CardTitle className="text-base font-semibold">
                  Attribute Condition Tree (JSON)
                </CardTitle>
                <CardDescription className="text-xs">
                  Record policies evaluate stored targets and filter lists before pagination. Record
                  conditions are supported for the resources listed below; other operations require
                  an unconditional policy.
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <div>
              <p className="text-muted-foreground pb-1.5 text-xs font-medium">
                Load Platform Preset:
              </p>
              <div className="flex flex-wrap gap-2">
                {PLATFORM_PRESETS.map((preset) => (
                  <Button
                    key={preset.label}
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-7 text-xs"
                    onClick={() =>
                      methods.setValue("conditionsJson", preset.value, { shouldValidate: true })
                    }
                  >
                    {preset.label}
                  </Button>
                ))}
              </div>
            </div>

            <p className="text-muted-foreground text-xs">
              Record resources:{" "}
              {registry?.resources.map((resource) => resource.resource).join(", ") ??
                "Loading registry..."}
            </p>
            {attributes.length > 0 && (
              <p className="text-muted-foreground text-xs">
                Fields:{" "}
                {attributes.map((attribute) => `${attribute.path} (${attribute.type})`).join(", ")}
              </p>
            )}
            <ControlledTextarea
              control={methods.control}
              name="conditionsJson"
              label="Conditions Expression (JSON)"
              placeholder='{ "always": true }'
              rows={8}
              className="font-mono text-xs"
              required
            />
          </CardContent>
        </Card>

        {/* Card 3: Status */}
        <Card className="border-border/80 shadow-xs">
          <CardContent className="pt-6">
            <ControlledSwitch
              control={methods.control}
              name="isActive"
              label="Enforce Active Policy"
              description="When disabled, this policy is skipped during platform PBAC authorization."
            />
          </CardContent>
        </Card>

        {/* Actions Footer */}
        <div className="flex items-center justify-end gap-3 pt-2">
          <Button variant="outline" asChild disabled={isPending}>
            <Link href={PLATFORM_ROUTES.POLICIES}>Cancel</Link>
          </Button>
          <SubmitButton
            pending={isPending}
            pendingText={isEditing ? "Updating Policy..." : "Creating Policy..."}
          >
            {isEditing ? "Update Platform Policy" : "Create Platform Policy"}
          </SubmitButton>
        </div>
      </FormWrapper>

      <PlatformPolicyDryRunCard
        resource={selectedResource || "tenants"}
        action={selectedAction || "read"}
        effect={selectedEffect === "deny" ? "deny" : "allow"}
        conditionsJson={conditionsJson}
        policyId={policyId}
      />
    </div>
  );
}
