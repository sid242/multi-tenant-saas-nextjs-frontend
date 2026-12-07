"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { ControlledInput, FormWrapper } from "@/components/molecules/forms";
import { SubmitButton } from "@/components/molecules/submit-button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ROUTES } from "@/config/routes";
import { getErrorMessage } from "@/lib/api/errors";

import { useEnableStaffEnrollment, useSetupStaffEnrollment } from "../queries";

const codeSchema = z.object({ code: z.string().regex(/^\d{6}$/, "Enter a six-digit code") });

/** Renders the staff enrollment form component. */
export function StaffEnrollmentForm() {
  const [state, setState] = useState<{
    secret: string;
    qr: string;
    recoveryCodes: string[];
    error: string | null;
  }>({ secret: "", qr: "", recoveryCodes: [], error: null });
  const setup = useSetupStaffEnrollment();
  const enable = useEnableStaffEnrollment();
  const methods = useForm<z.infer<typeof codeSchema>>({
    resolver: zodResolver(codeSchema),
    defaultValues: { code: "" },
  });
  const pending = setup.isPending || enable.isPending || methods.formState.isSubmitting;
  const startAuthenticatorSetup = async () => {
    try {
      const enrollmentDetails = await setup.mutateAsync();
      const QRCode = await import("qrcode");
      const qr = await QRCode.toDataURL(enrollmentDetails.otpauthUri, { width: 192, margin: 2 });
      setState({ secret: enrollmentDetails.secret, qr, recoveryCodes: [], error: null });
    } catch (error) {
      setState((previous) => ({ ...previous, error: getErrorMessage(error) }));
    }
  };
  const submit = async (input: z.infer<typeof codeSchema>) => {
    try {
      const enrollmentDetails = await enable.mutateAsync(input);
      methods.reset();
      setState({ secret: "", qr: "", recoveryCodes: enrollmentDetails.recoveryCodes, error: null });
    } catch (error) {
      setState((previous) => ({ ...previous, error: getErrorMessage(error) }));
    }
  };
  return (
    <Card className="border-border/80 mx-auto w-full max-w-md shadow-xs">
      <CardHeader>
        <CardTitle>Secure your platform account</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {state.error ? (
          <Alert variant="destructive">
            <AlertDescription>{state.error}</AlertDescription>
          </Alert>
        ) : null}
        {state.recoveryCodes.length > 0 ? (
          <>
            <p role="status">
              Two-factor authentication enabled. Save these single-use recovery codes securely
              before leaving.
            </p>
            <ul aria-label="Recovery codes" className="grid grid-cols-2 gap-2 font-mono text-sm">
              {state.recoveryCodes.map((code) => (
                <li key={code}>{code}</li>
              ))}
            </ul>
            <p className="text-muted-foreground text-sm">
              Sign in again with your password and a fresh authenticator code, or one recovery code.
            </p>
          </>
        ) : state.secret ? (
          <>
            <p>Scan this QR code in your authenticator app, or enter the setup key manually.</p>
            {state.qr ? (
              <Image
                src={state.qr}
                alt="Authenticator setup QR code"
                width={192}
                height={192}
                unoptimized
              />
            ) : null}
            <p className="text-sm">
              Setup key: <code className="break-all select-all">{state.secret}</code>
            </p>
            <FormWrapper methods={methods} onSubmit={submit} className="space-y-4">
              <ControlledInput
                control={methods.control}
                name="code"
                label="Authenticator code"
                autoComplete="one-time-code"
                inputMode="numeric"
                maxLength={6}
                className="font-mono tracking-widest"
                disabled={pending}
                required
              />
              <SubmitButton pending={pending}>Enable two-factor authentication</SubmitButton>
            </FormWrapper>
          </>
        ) : (
          <>
            <p>
              Platform staff must use an authenticator app. This enrollment session expires after
              five minutes and provides no platform administration access.
            </p>
            <Button onClick={startAuthenticatorSetup} disabled={pending}>
              {pending ? "Preparing setup…" : "Set up authenticator"}
            </Button>
          </>
        )}
        <Link href={ROUTES.PLATFORM.LOGIN} className="text-primary block underline">
          Return to platform sign in
        </Link>
      </CardContent>
    </Card>
  );
}
