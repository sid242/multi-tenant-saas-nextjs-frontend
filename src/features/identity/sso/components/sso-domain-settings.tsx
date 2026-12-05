"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { ControlledInput, FormWrapper } from "@/components/molecules/forms";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { TENANT_PERMISSIONS } from "@/config/permissions";
import { TenantPermissionGate } from "@/features/tenants";
import { getErrorMessage } from "@/lib/api/errors";

import { useSsoDomainMutation, useSsoDomains } from "../domain-queries";
import { ssoDomainInputSchema } from "../schemas";

/** Renders the sso domain settings component. */
export function SsoDomainSettings({ tenantId }: { tenantId: string }) {
  return (
    <TenantPermissionGate permission={TENANT_PERMISSIONS.TENANTS_UPDATE} hideInsteadOfBanner>
      <SsoDomainSettingsContent tenantId={tenantId} />
    </TenantPermissionGate>
  );
}

function SsoDomainSettingsContent({ tenantId }: { tenantId: string }) {
  const domains = useSsoDomains(tenantId);
  const mutation = useSsoDomainMutation(tenantId);
  const methods = useForm<z.infer<typeof ssoDomainInputSchema>>({
    resolver: zodResolver(ssoDomainInputSchema),
    defaultValues: { domain: "" },
  });
  const run = async (operation: Parameters<typeof mutation.mutateAsync>[0]) => {
    try {
      await mutation.mutateAsync(operation);
      if (operation.action === "claim") methods.reset();
    } catch (error: unknown) {
      methods.setError("root", { message: getErrorMessage(error) });
    }
  };
  return (
    <Card className="border-border/80 shadow-xs">
      <CardHeader>
        <CardTitle className="text-balance">Verify your SSO email domains</CardTitle>
        <CardDescription>
          Only verified organisation domains can activate SSO. Existing users must accept a
          workspace invitation before their first SSO sign-in.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <FormWrapper
          methods={methods}
          onSubmit={async ({ domain }) => run({ action: "claim", domain })}
        >
          <ControlledInput
            name="domain"
            label="Organisation domain"
            placeholder="example.com"
            disabled={mutation.isPending}
          />
          <Button type="submit" disabled={mutation.isPending}>
            Add domain
          </Button>
        </FormWrapper>
        {domains.isPending && <p role="status">Loading domain verification…</p>}
        {domains.isError && (
          <div role="alert">
            <p>{getErrorMessage(domains.error)}</p>
            <Button variant="outline" onClick={() => void domains.refetch()}>
              Retry
            </Button>
          </div>
        )}
        {mutation.isError && (
          <p role="alert" className="text-destructive">
            {getErrorMessage(mutation.error)}
          </p>
        )}
        {domains.data?.length === 0 && (
          <p className="text-muted-foreground">No domains added yet.</p>
        )}
        {domains.data?.map((domain) => (
          <section
            key={domain.id}
            className="border-border/80 space-y-3 rounded-xl border p-4"
            aria-label={`${domain.domain} verification`}
          >
            <p className="font-medium">
              {domain.domain} — {domain.verifiedAt ? "Verified" : "Awaiting DNS verification"}
            </p>
            {!domain.verifiedAt && (
              <>
                <p className="text-muted-foreground text-sm">
                  Add this TXT record with your DNS provider, then verify. DNS changes may take time
                  to appear.
                </p>
                <dl className="space-y-2 text-sm break-all">
                  <dt className="font-medium">Name</dt>
                  <dd>
                    <code>_foundation-sso.{domain.domain}</code>
                  </dd>
                  <dt className="font-medium">Value</dt>
                  <dd>
                    <code>{domain.verificationToken}</code>
                  </dd>
                </dl>
                <Button
                  variant="outline"
                  disabled={mutation.isPending}
                  onClick={() => void run({ action: "verify", id: domain.id })}
                >
                  Verify {domain.domain}
                </Button>
              </>
            )}
            <Button
              variant="ghost"
              disabled={mutation.isPending}
              onClick={() => void run({ action: "remove", id: domain.id })}
            >
              Remove {domain.domain}
            </Button>
          </section>
        ))}
      </CardContent>
    </Card>
  );
}
