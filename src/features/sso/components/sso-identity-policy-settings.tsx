"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { ControlledCheckbox, ControlledInput, FormWrapper } from "@/components/molecules/forms";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { TENANT_PERMISSIONS } from "@/config/permissions";
import { TenantPermissionGate } from "@/features/tenants";
import { getErrorMessage } from "@/lib/api/errors";

import { useUpdateTenantSsoConfig } from "../queries";
import { updateTenantSsoConfigSchema } from "../schemas";
import type { TenantSsoConfig } from "../types";

const identityPolicySchema = z.object({
  issuer: z.union([z.literal(""), z.string().url("Enter the exact issuer URL from your provider")]),
  trustUnverifiedEmail: z.boolean(),
});

/** Renders the sso identity policy settings component. */
export function SsoIdentityPolicySettings({ config }: { config: TenantSsoConfig }) {
  return (
    <TenantPermissionGate permission={TENANT_PERMISSIONS.TENANTS_UPDATE} hideInsteadOfBanner>
      <IdentityPolicyForm key={config.tenantId} config={config} />
    </TenantPermissionGate>
  );
}

function IdentityPolicyForm({ config }: { config: TenantSsoConfig }) {
  const mutation = useUpdateTenantSsoConfig(config.tenantId);
  const methods = useForm<z.infer<typeof identityPolicySchema>>({
    resolver: zodResolver(identityPolicySchema),
    values: {
      issuer: config.idpEntityId ?? "",
      trustUnverifiedEmail: config.trustUnverifiedEmail === true,
    },
  });
  return (
    <Card className="border-border/80 shadow-xs">
      <CardHeader>
        <CardTitle className="text-balance">OIDC identity verification</CardTitle>
        <CardDescription>
          Issuer values must match exactly, including a trailing slash. Leave the issuer empty to
          derive it from the discovery URL.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <FormWrapper
          methods={methods}
          onSubmit={async (values) => {
            try {
              await mutation.mutateAsync(
                updateTenantSsoConfigSchema.parse({
                  ...config,
                  idpEntityId: values.issuer || null,
                  trustUnverifiedEmail: values.trustUnverifiedEmail,
                }),
              );
            } catch (error: unknown) {
              methods.setError("root", { message: getErrorMessage(error) });
            }
          }}
        >
          <ControlledInput
            name="issuer"
            label="Exact OIDC issuer (optional)"
            placeholder="https://identity.example.org/"
            disabled={mutation.isPending}
          />
          <ControlledCheckbox
            name="trustUnverifiedEmail"
            label="Trust email claims without the verified-email flag"
            disabled={mutation.isPending}
          />
          <p className="text-muted-foreground text-sm">
            Enable this exception only when your identity provider guarantees email ownership.
            Changes are audited; verified workspace domain ownership is always required.
          </p>
          {methods.formState.errors.root?.message && (
            <p role="alert" className="text-destructive">
              {methods.formState.errors.root.message}
            </p>
          )}
          {mutation.isSuccess && !methods.formState.isDirty && (
            <p role="status">Identity verification policy saved.</p>
          )}
          <Button type="submit" disabled={mutation.isPending}>
            Save identity policy
          </Button>
        </FormWrapper>
      </CardContent>
    </Card>
  );
}
