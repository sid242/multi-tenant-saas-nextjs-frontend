"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { ImageIcon, PaletteIcon, SparklesIcon } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { AccessRestrictedState } from "@/components/molecules/access-restricted-state";
import { ErrorState } from "@/components/molecules/error-state";
import { FormWrapper } from "@/components/molecules/forms";
import { ResourceFormLayout } from "@/components/organisms/resource-form-layout";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
  const [section, setSection] = useState<"theme" | "identity" | "assets">("theme");
  const mutation = useUpdateTenantBranding(tenantId);
  const policy = useCan("tenants", "update", tenantId);
  const permission = usePermission(TENANT_PERMISSIONS.TENANTS_UPDATE, tenantId);
  const canSave = policy && permission;
  const disabled = !canSave || mutation.isPending;
  const errors = form.formState.errors;
  const hasThemeErrors = Boolean(
    errors.primaryColor ||
    errors.accentColor ||
    errors.secondaryColor ||
    errors.primaryDarkColor ||
    errors.accentDarkColor ||
    errors.secondaryDarkColor,
  );
  const hasIdentityErrors = Boolean(
    errors.companyName ||
    errors.supportEmail ||
    errors.fontFamily ||
    errors.sidebarTheme ||
    errors.borderRadius ||
    errors.authLayout ||
    errors.authHeadline ||
    errors.authSubtitle,
  );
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
        asideSize="wide"
        footer={
          <div className="flex w-full flex-wrap items-center justify-between gap-3">
            <p role="status" className="text-muted-foreground text-xs">
              {mutation.isPending
                ? "Saving branding…"
                : form.formState.isDirty
                  ? "You have unsaved branding changes."
                  : "All branding changes saved."}
            </p>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={mutation.isPending || !form.formState.isDirty}
                onClick={() => form.reset()}
              >
                Reset changes
              </Button>
              {canSave && (
                <Button type="submit" disabled={disabled || !form.formState.isDirty}>
                  {mutation.isPending ? "Saving…" : "Save branding"}
                </Button>
              )}
            </div>
          </div>
        }
      >
        <Tabs
          value={section}
          onValueChange={(value) => setSection(value as "theme" | "identity" | "assets")}
          className="space-y-4"
        >
          <TabsList className="grid w-full grid-cols-3 rounded-xl">
            {(
              [
                {
                  value: "theme",
                  label: "Colors & Theme",
                  icon: PaletteIcon,
                  hasErrors: hasThemeErrors,
                },
                {
                  value: "identity",
                  label: "Identity & Sign-in",
                  icon: SparklesIcon,
                  hasErrors: hasIdentityErrors,
                },
                {
                  value: "assets",
                  label: "Brand Assets",
                  icon: ImageIcon,
                  hasErrors: false,
                },
              ] as const
            ).map(({ value, label, icon: Icon, hasErrors }) => (
              <TabsTrigger
                key={value}
                value={value}
                className="gap-1.5 rounded-lg text-xs sm:text-sm"
              >
                <Icon className="size-3.5 shrink-0" />
                <span>{label}</span>
                {hasErrors && <span className="bg-destructive size-1.5 rounded-full" />}
              </TabsTrigger>
            ))}
          </TabsList>
          <TabsContent value="theme" forceMount className="data-[state=inactive]:hidden">
            <BrandingPalettePanel disabled={disabled} />
          </TabsContent>
          <TabsContent
            value="identity"
            forceMount
            className="space-y-6 data-[state=inactive]:hidden"
          >
            <BrandingIdentityPanel disabled={disabled} />
          </TabsContent>
          <TabsContent value="assets" forceMount className="data-[state=inactive]:hidden">
            <BrandingAssetsPanel tenantId={tenantId} disabled={disabled} />
          </TabsContent>
          <TabsContent value="theme" forceMount>
            <BrandingPalettePanel disabled={disabled} />
          </TabsContent>
          <TabsContent value="identity" forceMount className="space-y-6">
            <BrandingIdentityPanel disabled={disabled} />
          </TabsContent>
          <TabsContent value="assets" forceMount>
            <BrandingAssetsPanel tenantId={tenantId} disabled={disabled} />
          </TabsContent>
        </Tabs>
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
