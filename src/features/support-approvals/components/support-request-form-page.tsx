"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft } from "lucide-react";
import { useForm } from "react-hook-form";

import { FormWrapper } from "@/components/molecules/forms";
import { SubmitButton } from "@/components/molecules/submit-button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PLATFORM_PERMISSION_KEYS } from "@/config/permissions";
import { PLATFORM_ROUTES } from "@/config/routes";
import { hasPlatformPermission, usePlatformMe, useStartSupportSession } from "@/features/platform";
import { getErrorMessage } from "@/lib/api/errors";

import { useRequestSupportApproval } from "../queries";
import { supportRequestSchema, type SupportRequest } from "../schemas";
import { SupportAccessFields } from "./support-access-fields";

/** Renders the support request form page component. */
export function SupportRequestFormPage() {
  const router = useRouter();
  const request = useRequestSupportApproval();
  const start = useStartSupportSession();
  const { data: staff } = usePlatformMe();
  const canWrite = hasPlatformPermission(staff, PLATFORM_PERMISSION_KEYS.SUPPORT_WRITE);
  const canImpersonate = hasPlatformPermission(staff, PLATFORM_PERMISSION_KEYS.SUPPORT_IMPERSONATE);
  const methods = useForm<SupportRequest>({
    resolver: zodResolver(supportRequestSchema),
    defaultValues: {
      tenantId: "",
      targetUserId: "",
      kind: "STAFF",
      scope: "READ_ONLY",
      reason: "",
      durationMinutes: 30,
    },
  });
  const submit = async (values: SupportRequest) => {
    try {
      if (values.scope === "READ_ONLY") {
        await start.mutateAsync({ ...values, targetUserId: values.targetUserId || undefined });
      } else {
        await request.mutateAsync(values);
      }
      router.push(PLATFORM_ROUTES.SUPPORT_SESSIONS);
    } catch (error) {
      methods.setError("root", {
        message: getErrorMessage(error, "Unable to request support access"),
      });
    }
  };
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Button asChild variant="ghost">
        <Link href={PLATFORM_ROUTES.SUPPORT_SESSIONS}>
          <ArrowLeft className="size-4" />
          Back to support sessions
        </Link>
      </Button>
      <div>
        <h1 className="text-2xl font-semibold text-balance">Request support access</h1>
        <p className="text-muted-foreground">
          Read-only access starts immediately. Write access requires a separate person’s approval,
          valid for 15 minutes.
        </p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Access boundaries</CardTitle>
          <CardDescription>
            Confirm the workspace, purpose and duration. An approval applies only to these exact
            boundaries.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <FormWrapper methods={methods} onSubmit={submit} className="space-y-5">
            {methods.formState.errors?.root?.message ? (
              <Alert variant="destructive">
                <AlertDescription>{methods.formState.errors.root.message}</AlertDescription>
              </Alert>
            ) : null}
            <SupportAccessFields canWrite={canWrite} canImpersonate={canImpersonate} />
            <div className="flex justify-end gap-3">
              <Button variant="outline" asChild>
                <Link href={PLATFORM_ROUTES.SUPPORT_SESSIONS}>Cancel</Link>
              </Button>
              <SubmitButton pending={request.isPending || start.isPending}>
                Request access
              </SubmitButton>
            </div>
          </FormWrapper>
        </CardContent>
      </Card>
    </div>
  );
}
