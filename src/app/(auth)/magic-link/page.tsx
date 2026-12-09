"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { CheckCircle2Icon, Loader2Icon, SparklesIcon, XCircleIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { TwoFactorChallengeForm, useVerifyMagicLink } from "@/features/identity/auth";
import { readPlanHintFromSearchParams, readSessionPlanHint } from "@/features/plans/plan-hint";
import { getTenants } from "@/features/tenants/api";
import { getErrorMessage } from "@/lib/api/errors";
import { resetAllStores } from "@/lib/stores/reset";
import {
  executePostLoginRouting,
  routeAfterLogin,
  type UserMembershipSummary,
} from "@/lib/tenancy/after-login";

function MagicLinkVerifyContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const token = searchParams.get("token");

  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [challengeToken, setChallengeToken] = useState<string | null>(null);
  const verifyMutation = useVerifyMagicLink();
  const verifyMutateAsync = verifyMutation.mutateAsync;
  const attemptedTokenRef = useRef<string | null>(null);
  // Track true component lifetime across React Strict Mode remounts so the single-use
  // verification effect neither fires twice nor drops its async result/redirect.
  const mountedRef = useRef(true);
  const redirectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const nextParam = searchParams?.get?.("next");
  const planHintParam = readPlanHintFromSearchParams(searchParams);

  const missingTokenError = !token
    ? "No magic link token found. Please request a new sign-in link."
    : null;
  const mutationError = verifyMutation.isError
    ? getErrorMessage(verifyMutation.error) || "Failed to verify magic link. It may have expired."
    : null;
  const activeError = errorMessage || missingTokenError || mutationError;

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (redirectTimerRef.current) {
        clearTimeout(redirectTimerRef.current);
        redirectTimerRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (!token) return;
    if (attemptedTokenRef.current === token) return;
    attemptedTokenRef.current = token;

    async function executeVerification() {
      try {
        const res = await verifyMutateAsync({ token: token! });
        if (!mountedRef.current) return;

        if (res?.twoFactorRequired && res?.challengeToken) {
          setChallengeToken(res.challengeToken);
          return;
        }

        resetAllStores();

        let memberships: UserMembershipSummary[] = Array.isArray(res?.memberships)
          ? res.memberships
          : [];
        if (!Array.isArray(res?.memberships)) {
          try {
            const tenants = await getTenants();
            memberships = tenants.map((t) => ({
              tenantId: t.id,
              slug: t.slug,
              name: t.name,
              canonicalBase: t.canonicalBase ?? "",
              status: "ACTIVE",
            }));
          } catch {
            memberships = [];
          }
        }
        if (!mountedRef.current) return;

        const currentHost = typeof window !== "undefined" ? window.location.host : "";
        const planHint = planHintParam ?? readSessionPlanHint();
        const result = routeAfterLogin(memberships, currentHost, nextParam, undefined, {
          isPlatformStaff: Boolean(res?.user?.isPlatformStaff),
          planHint,
        });

        redirectTimerRef.current = setTimeout(() => {
          if (!mountedRef.current) return;
          void executePostLoginRouting(result, router).catch((err: unknown) => {
            if (!mountedRef.current) return;
            setErrorMessage(
              getErrorMessage(err) || "Signed in, but failed to navigate to your workspace.",
            );
          });
        }, 800);
      } catch (err: unknown) {
        if (!mountedRef.current) return;
        setErrorMessage(
          getErrorMessage(err) || "Failed to verify magic link. It may have expired.",
        );
      }
    }

    void executeVerification();
  }, [token, verifyMutateAsync, router, nextParam, planHintParam]);

  if (challengeToken) {
    return (
      <Card className="border-border/60 mx-auto w-full max-w-md shadow-lg transition-all">
        <CardHeader className="text-center">
          <CardTitle className="text-xl font-bold">Two-Factor Verification</CardTitle>
          <CardDescription>Complete your second factor to finish signing in.</CardDescription>
        </CardHeader>
        <CardContent>
          <TwoFactorChallengeForm
            challengeToken={challengeToken}
            next={nextParam ?? undefined}
            onCancel={() => router.replace("/login")}
          />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-border/60 mx-auto w-full max-w-md shadow-lg transition-all">
      <CardHeader className="text-center">
        <div className="bg-primary/10 text-primary mx-auto mb-2 flex size-12 items-center justify-center rounded-xl">
          <SparklesIcon className="size-6 animate-pulse" />
        </div>
        <CardTitle className="text-xl font-bold">Passwordless Sign-In</CardTitle>
        <CardDescription>
          {activeError
            ? "Authentication verification failed"
            : verifyMutation.isSuccess
              ? "Authentication successful! Redirecting…"
              : "Verifying your secure magic sign-in link…"}
        </CardDescription>
      </CardHeader>

      <CardContent className="grid gap-6 text-center">
        {activeError ? (
          <div className="grid gap-4">
            <div className="text-destructive flex items-center justify-center gap-2 text-sm">
              <XCircleIcon className="size-5 shrink-0" />
              <span>{activeError}</span>
            </div>
            <Button asChild className="w-full">
              <Link href="/login">Return to Sign In</Link>
            </Button>
          </div>
        ) : verifyMutation.isSuccess ? (
          <div className="grid gap-4">
            <div className="text-success dark:text-success flex items-center justify-center gap-2 text-sm">
              <CheckCircle2Icon className="size-5 shrink-0" />
              <span className="font-medium">Welcome back! Preparing your workspace…</span>
            </div>
            <div className="bg-muted/40 h-1.5 w-full overflow-hidden rounded-full">
              <div className="bg-primary h-full w-full animate-pulse transition-all" />
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center gap-3 py-4">
            <Loader2Icon className="text-primary size-8 animate-spin" />
            <p className="text-muted-foreground text-xs">
              Validating cryptographic token and establishing session…
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

/** Renders the magic link page component. */
export default function MagicLinkPage() {
  return (
    <div className="flex min-h-[70vh] items-center justify-center p-4">
      <Suspense
        fallback={
          <div className="text-muted-foreground p-8 text-center text-sm">
            Loading authentication handler…
          </div>
        }
      >
        <MagicLinkVerifyContent />
      </Suspense>
    </div>
  );
}
