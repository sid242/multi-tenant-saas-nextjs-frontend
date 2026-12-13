"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowLeft,
  ArrowRight,
  KeyRound,
  Lock,
  Mail,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { ControlledInput, FormOtpInput, FormWrapper } from "@/components/molecules/forms";
import { SubmitButton } from "@/components/molecules/submit-button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PLATFORM_ROUTES } from "@/config/routes";
import { getErrorMessage, isApiError } from "@/lib/api/errors";
import { isPlatformLogin, isPlatformPath, safeNextPath } from "@/lib/auth/paths";
import { useHydrated } from "@/lib/hooks/use-hydrated";

import { usePlatformLogin, useVerifyPlatformTwoFactor } from "../queries";
import { platformLoginSchema, type PlatformLoginInput } from "../schemas";

const challengeSchema = z.object({
  code: z
    .string()
    .trim()
    .regex(
      /^(?:[0-9]{6}|[A-Za-z0-9]{10})$/,
      "Enter a six-digit authenticator code or ten-character recovery code",
    ),
});

/** Renders the platform login form component. */
export function PlatformLoginForm({ next, unboxed = false }: { next?: string; unboxed?: boolean }) {
  const hydrated = useHydrated();
  const [{ errorMsg, challengeToken, useRecoveryCode, redirecting }, setAuthState] = useState<{
    errorMsg: string | null;
    challengeToken: string | null;
    useRecoveryCode: boolean;
    redirecting: boolean;
  }>({ errorMsg: null, challengeToken: null, useRecoveryCode: false, redirecting: false });
  const challengeMethods = useForm<z.infer<typeof challengeSchema>>({
    resolver: zodResolver(challengeSchema),
    defaultValues: { code: "" },
  });
  const setErrorMsg = (errorMsg: string | null) =>
    setAuthState((previous) => ({ ...previous, errorMsg }));
  const setChallengeToken = (challengeToken: string | null) =>
    setAuthState((previous) => ({ ...previous, challengeToken }));
  const setUseRecoveryCode = (useRecoveryCode: boolean) =>
    setAuthState((previous) => ({ ...previous, useRecoveryCode }));
  const setCode = (code: string) => challengeMethods.setValue("code", code);

  const { mutateAsync: login, isPending: isLoggingIn } = usePlatformLogin();
  const { mutateAsync: verifyTwoFactor, isPending: isVerifying } = useVerifyPlatformTwoFactor();

  const methods = useForm<PlatformLoginInput>({
    resolver: zodResolver(platformLoginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  function finishSignIn() {
    setAuthState((previous) => ({ ...previous, redirecting: true }));
    const target = safeNextPath(next, PLATFORM_ROUTES.DASHBOARD);
    const { origin, pathname, search, hash } = new URL(target, window.location.origin);
    const destination =
      origin === window.location.origin &&
      isPlatformPath(pathname) &&
      !isPlatformLogin(pathname.replace(/\/+$/, ""))
        ? pathname + search + hash
        : PLATFORM_ROUTES.DASHBOARD;
    window.location.replace(destination);
  }

  const onSubmit = async (values: PlatformLoginInput) => {
    if (isLoggingIn || redirecting) return;
    setErrorMsg(null);
    try {
      const result = await login({
        email: values?.email?.trim?.() ?? "",
        password: values?.password ?? "",
      });

      if (result?.twoFactorRequired && result?.challengeToken) {
        setChallengeToken(result.challengeToken);
        setCode("");
        return;
      }

      if ("enrollmentRequired" in result && result.enrollmentRequired) {
        setAuthState((previous) => ({ ...previous, redirecting: true }));
        window.location.replace(PLATFORM_ROUTES.ENROLL_TWO_FACTOR);
        return;
      }

      finishSignIn();
    } catch (err: unknown) {
      setErrorMsg(
        getErrorMessage(
          err,
          isApiError(err) && err.status >= 500
            ? "The sign-in service is temporarily unavailable. Please try again."
            : "Invalid platform credentials or account suspended",
        ),
      );
    }
  };

  const onVerifyChallenge = async ({ code }: z.infer<typeof challengeSchema>) => {
    if (!challengeToken || !code.trim() || isVerifying || redirecting) return;

    setErrorMsg(null);
    try {
      await verifyTwoFactor({
        challengeToken,
        code: code.trim(),
      });
      finishSignIn();
    } catch (err: unknown) {
      setErrorMsg(
        getErrorMessage(
          err,
          isApiError(err) && err.status >= 500
            ? "The verification service is temporarily unavailable. Please try again."
            : "Invalid verification code or expired challenge",
        ),
      );
    }
  };

  if (challengeToken) {
    const challengeBody = (
      <>
        <FormWrapper methods={challengeMethods} onSubmit={onVerifyChallenge} className="space-y-4">
          {errorMsg ? (
            <Alert variant="destructive">
              <AlertDescription>{errorMsg}</AlertDescription>
            </Alert>
          ) : null}
          {useRecoveryCode ? (
            <ControlledInput
              control={challengeMethods.control}
              name="code"
              label={useRecoveryCode ? "Emergency Recovery Code" : "6-Digit Authenticator Code"}
              autoComplete="one-time-code"
              inputMode={useRecoveryCode ? "text" : "numeric"}
              maxLength={useRecoveryCode ? undefined : 6}
              className="font-mono tracking-widest"
              disabled={isVerifying || redirecting}
              required
            />
          ) : (
            <FormOtpInput
              name="code"
              label="6-Digit Authenticator Code"
              control={challengeMethods.control}
              disabled={isVerifying || redirecting}
              autoFocus
            />
          )}
          <SubmitButton
            pending={isVerifying || redirecting}
            disabled={isVerifying || redirecting}
            pendingText={redirecting ? "Redirecting…" : "Verifying…"}
            className="w-full"
          >
            Verify and Access Console
          </SubmitButton>
        </FormWrapper>

        <div className="mt-4 flex flex-col gap-2 text-center">
          <button
            type="button"
            onClick={() => {
              setUseRecoveryCode(!useRecoveryCode);
              setCode("");
              setErrorMsg(null);
            }}
            className="text-primary cursor-pointer text-xs font-medium hover:underline"
          >
            {useRecoveryCode
              ? "Use 6-digit Authenticator app code"
              : "Lost device? Use emergency recovery code"}
          </button>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              setChallengeToken(null);
              setCode("");
              setErrorMsg(null);
            }}
            className="text-muted-foreground hover:text-foreground text-xs"
          >
            <ArrowLeft className="mr-1 size-3.5" />
            Return to operator login
          </Button>
        </div>
      </>
    );

    if (unboxed) {
      return (
        <div className="w-full space-y-6">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight">Two-Factor Authentication</h1>
              <Badge
                variant="outline"
                className="border-primary/30 bg-primary/10 text-primary font-mono text-xs"
              >
                REQUIRED
              </Badge>
            </div>
            <p className="text-muted-foreground text-sm">
              {useRecoveryCode
                ? "Enter one of your 10-character emergency recovery codes."
                : "Enter the 6-digit code from your authenticator app to access the Platform Console."}
            </p>
          </div>
          {challengeBody}
        </div>
      );
    }

    return (
      <div className="mx-auto w-full max-w-md space-y-6">
        {/* Brand Header */}
        <div className="space-y-2 text-center">
          <div className="from-primary via-primary to-primary text-primary-foreground shadow-primary/25 mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br shadow-lg">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <div className="flex items-center justify-center gap-1.5 pt-1">
            <h1 className="text-xl font-bold tracking-tight">Two-Factor Authentication</h1>
            <Badge
              variant="outline"
              className="border-primary/30 bg-primary/10 text-primary dark:text-primary font-mono text-xs"
            >
              REQUIRED
            </Badge>
          </div>
          <p className="text-muted-foreground text-xs">
            {useRecoveryCode
              ? "Enter one of your 10-character emergency recovery codes."
              : "Enter the 6-digit code from your authenticator app to access the Platform Console."}
          </p>
        </div>

        <Card className="border-border/80 bg-card/60 shadow-xl backdrop-blur">
          <CardHeader className="pb-4">
            <CardTitle className="flex items-center gap-2 text-sm font-semibold">
              <KeyRound className="text-primary dark:text-primary h-4 w-4" />
              {useRecoveryCode ? "Recovery Code Verification" : "Authenticator Verification"}
            </CardTitle>
            <CardDescription className="text-xs">
              Confirm your operator identity to initialize an administrative session.
            </CardDescription>
          </CardHeader>

          <CardContent>{challengeBody}</CardContent>
        </Card>
      </div>
    );
  }

  const loginBody = (
    <FormWrapper methods={methods} onSubmit={onSubmit} className="space-y-4">
      {errorMsg ? (
        <Alert variant="destructive">
          <AlertDescription>{errorMsg}</AlertDescription>
        </Alert>
      ) : null}

      <ControlledInput
        name="email"
        label="Email"
        type="email"
        autoComplete="email"
        placeholder="operator@platform.com"
        prefix={<Mail className="h-4 w-4" />}
        disabled={!hydrated || isLoggingIn || redirecting}
        required
        className="h-10 font-mono text-xs"
      />

      <ControlledInput
        name="password"
        label="Password"
        type="password"
        autoComplete="current-password"
        placeholder="••••••••••••"
        prefix={<KeyRound className="h-4 w-4" />}
        disabled={!hydrated || isLoggingIn || redirecting}
        required
        className="h-10 text-xs"
      />

      <SubmitButton
        pending={isLoggingIn || redirecting}
        pendingText={redirecting ? "Redirecting…" : "Verifying Credentials..."}
        disabled={!hydrated || isLoggingIn || redirecting}
        className="bg-primary text-primary-foreground h-10 w-full gap-2 text-sm shadow-sm"
      >
        Authenticate Platform Session
        <ArrowRight className="h-4 w-4" />
      </SubmitButton>
    </FormWrapper>
  );

  if (unboxed) {
    return (
      <div className="w-full space-y-6">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight">SaaS Platform Console</h1>
            <Badge
              variant="outline"
              className="border-primary/30 bg-primary/10 text-primary font-mono text-xs"
            >
              SECURE
            </Badge>
          </div>
          <p className="text-muted-foreground text-sm">
            Authenticate using your provisioned internal SaaS platform credentials.
          </p>
        </div>
        {loginBody}
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-md space-y-6">
      {/* Brand Header */}
      <div className="space-y-2 text-center">
        <div className="from-primary via-primary to-primary text-primary-foreground shadow-primary/25 mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br shadow-lg">
          <ShieldAlert className="h-6 w-6" />
        </div>
        <div className="flex items-center justify-center gap-1.5 pt-1">
          <h1 className="text-xl font-bold tracking-tight">SaaS Platform Console</h1>
          <Badge
            variant="outline"
            className="border-primary/30 bg-primary/10 text-primary dark:text-primary font-mono text-xs"
          >
            SECURE
          </Badge>
        </div>
        <p className="text-muted-foreground text-xs">
          Internal operator portal &bull; Zero-standing privileges to customer tenants
        </p>
      </div>

      <Card className="border-border/80 bg-card/60 shadow-xl backdrop-blur">
        <CardHeader className="pb-4">
          <CardTitle className="flex items-center gap-2 text-sm font-semibold">
            <Lock className="text-primary dark:text-primary h-4 w-4" />
            Operator Authentication
          </CardTitle>
          <CardDescription className="text-xs">
            Authenticate using your provisioned internal SaaS platform credentials.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <FormWrapper methods={methods} onSubmit={onSubmit} className="space-y-4">
            {errorMsg ? (
              <Alert variant="destructive">
                <AlertDescription>{errorMsg}</AlertDescription>
              </Alert>
            ) : null}

            <ControlledInput
              name="email"
              label="Email"
              type="email"
              autoComplete="email"
              placeholder="operator@platform.com"
              prefix={<Mail className="h-4 w-4" />}
              disabled={!hydrated || isLoggingIn}
              required
              className="h-9 font-mono text-xs"
            />

            <ControlledInput
              name="password"
              label="Password"
              type="password"
              autoComplete="current-password"
              placeholder="••••••••••••"
              prefix={<KeyRound className="h-4 w-4" />}
              disabled={!hydrated || isLoggingIn}
              required
              className="h-9 text-xs"
            />

            <SubmitButton
              pending={isLoggingIn}
              pendingText="Verifying Credentials..."
              disabled={!hydrated}
              className="from-primary via-primary to-primary text-primary-foreground shadow-primary/20 hover:from-primary hover:to-primary h-9 w-full gap-2 bg-gradient-to-r text-xs shadow-md"
            >
              Authenticate Platform Session
              <ArrowRight className="h-4 w-4" />
            </SubmitButton>
          </FormWrapper>
        </CardContent>
      </Card>
    </div>
  );
}
