"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { AccessRestrictedState } from "@/components/molecules/access-restricted-state";
import { ErrorState } from "@/components/molecules/error-state";
import { FormWrapper } from "@/components/molecules/forms";
import { ResourceFormLayout } from "@/components/organisms/resource-form-layout";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { TENANT_PERMISSIONS } from "@/config/permissions";
import { getErrorMessage, isApiError } from "@/lib/api/errors";
import { useCan, usePermission } from "@/lib/auth/capabilities";

import { useActiveTenant, useTenantBranding, useUpdateTenantBranding } from "../queries";
import type { TenantBranding } from "../schemas";
import { BrandingAssetsPanel } from "./branding/branding-assets-panel";
import { brandingFormSchema, type BrandingFormValues } from "./branding/branding-form.schema";
import { brandingFormDefaults } from "./branding/branding-form.utils";
import { BrandingIdentityPanel } from "./branding/branding-identity-panel";
import { BrandingPalettePanel } from "./branding/branding-palette-panel";
import { BrandingPreview } from "./branding/branding-preview";

function BrandingStudio({
  tenantId,
  branding,
  name,
}: {
  tenantId: string;
  branding?: TenantBranding | null;
  name: string;
}) {
  const form = useForm<BrandingFormValues>({
    resolver: zodResolver(brandingFormSchema),
    defaultValues: brandingFormDefaults(branding, name),
  });
  const mutation = useUpdateTenantBranding(tenantId);
  const policy = useCan("tenants", "update", tenantId);
  const permission = usePermission(TENANT_PERMISSIONS.TENANTS_UPDATE, tenantId);
  const canSave = policy && permission;
  const disabled = !canSave || mutation.isPending;
  async function save(values: BrandingFormValues) {
    if (!canSave || mutation.isPending) return;
    try {
      const updated = await mutation.mutateAsync({
        ...values,
        secondaryColor: values.secondaryColor || null,
        primaryDarkColor: values.primaryDarkColor || null,
        secondaryDarkColor: values.secondaryDarkColor || null,
        accentDarkColor: values.accentDarkColor || null,
      });
      form.reset(brandingFormDefaults(updated, name));
      toast.success("Workspace branding saved.");
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  }
  return (
    <FormWrapper methods={form} onSubmit={save} className="space-y-6">
      <ResourceFormLayout
        aside={<BrandingPreview />}
        footer={
          <>
            <Button
              type="button"
              variant="outline"
              disabled={mutation.isPending}
              onClick={() => form.reset()}
            >
              Reset changes
            </Button>
            {canSave && (
              <Button type="submit" disabled={disabled || !form.formState.isDirty}>
                {mutation.isPending ? "Saving…" : "Save branding"}
              </Button>
            )}
          </>
        }
      >
        <BrandingPalettePanel disabled={disabled} />
        <BrandingIdentityPanel disabled={disabled} />
        <BrandingAssetsPanel tenantId={tenantId} disabled={disabled} />
      </ResourceFormLayout>
    </FormWrapper>
  );
}

export function TenantBrandingCard() {
  const { activeTenant, activeTenantId } = useActiveTenant();
  const query = useTenantBranding(activeTenantId);
  if (isApiError(query.error, 403))
    return <AccessRestrictedState description="Your role cannot view workspace branding." />;
  if (query.isError)
    return (
      <ErrorState
        message="Could not load workspace branding."
        onRetry={() => void query.refetch()}
      />
    );
  if (query.isLoading || !activeTenantId) return <Skeleton className="h-100 w-full" />;
  return (
    <BrandingStudio
      key={activeTenantId}
      tenantId={activeTenantId}
      branding={query.data}
      name={activeTenant?.name ?? "Workspace"}
    />
  );
}
