"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { MailCheckIcon } from "lucide-react";
import { useForm, useWatch } from "react-hook-form";

import { ControlledInput, FormWrapper } from "@/components/molecules/forms";
import { SubmitButton } from "@/components/molecules/submit-button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { AUTH_ROUTES, ROUTES } from "@/config/routes";
import {
  appendPlanHintParams,
  readPlanHintFromSearchParams,
  readSessionPlanHint,
  writeSessionPlanHint,
  type PlanHint,
} from "@/features/plans/plan-hint";
import { getErrorMessage } from "@/lib/api/errors";
import { useHydrated } from "@/lib/hooks/use-hydrated";
import { resetAllStores } from "@/lib/stores/reset";

import { register } from "../api";
import { registerSchema, type RegisterValues } from "../schemas";

/** Renders the register form component. */
export function RegisterForm({
  targetTenant,
  initialPlanHint,
}: {
  targetTenant?: { id: string; name: string; slug: string };
  initialPlanHint?: PlanHint | null;
} = {}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [registeredEmail, setRegisteredEmail] = useState<string | null>(null);
  const hydrated = useHydrated();
  const planHint = useMemo<PlanHint | null>(() => {
    if (initialPlanHint) return initialPlanHint;
    if (!hydrated) return null;
    const params = new URLSearchParams(window.location.search);
    return readPlanHintFromSearchParams(params) ?? readSessionPlanHint();
  }, [hydrated, initialPlanHint]);

  useEffect(() => {
    if (planHint) {
      writeSessionPlanHint(planHint);
    }
  }, [planHint]);
  const methods = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { firstName: "", lastName: "", email: "", password: "" },
  });
  const password = useWatch({ control: methods.control, name: "password" });

  const mutation = useMutation({
    mutationFn: register,
    meta: { silent: true },
    onSuccess: (data, variables) => {
      queryClient?.clear?.();
      resetAllStores();
      if (data?.emailVerificationRequired) {
        setRegisteredEmail(data?.user?.email || variables.email);
        return;
      }
      const targetPath = targetTenant?.slug
        ? `/w/${targetTenant.slug}/dashboard`
        : "/select-workspace";
      router?.replace?.(targetPath);
      router?.refresh?.();
    },
  });

  if (registeredEmail) {
    return (
      <div className="grid gap-4 py-2 text-center">
        <div className="bg-success/10 text-success mx-auto flex size-12 items-center justify-center rounded-full">
          <MailCheckIcon className="size-6" />
        </div>
        <div className="grid gap-1">
          <h3 className="text-base font-semibold">Check your email</h3>
          <p className="text-muted-foreground text-xs leading-relaxed">
            We sent a verification link to <span className="font-medium">{registeredEmail}</span>.
            Verify your email before signing in.
          </p>
        </div>
        <div className="grid gap-2 pt-2">
          <Button asChild className="w-full">
            <Link
              href={appendPlanHintParams(
                targetTenant?.slug
                  ? `/w/${encodeURIComponent(targetTenant.slug)}${AUTH_ROUTES.VERIFY_EMAIL}`
                  : AUTH_ROUTES.VERIFY_EMAIL,
                planHint,
                targetTenant?.slug ? { tenant: targetTenant.slug } : undefined,
              )}
            >
              Enter verification token
            </Link>
          </Button>
          <Button asChild variant="outline" className="w-full">
            <Link
              href={appendPlanHintParams(
                targetTenant?.slug ? ROUTES.tenant(targetTenant.slug).LOGIN : AUTH_ROUTES.LOGIN,
                planHint,
              )}
            >
              Back to Sign In
            </Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <FormWrapper
      methods={methods}
      onSubmit={(values) =>
        mutation?.mutate(
          planHint
            ? {
                ...values,
                planKey: planHint.planKey,
                billingInterval: planHint.interval,
                couponCode: planHint.couponCode,
              }
            : values,
        )
      }
      className="grid gap-4"
    >
      {mutation?.isError ? (
        <Alert variant="destructive">
          <AlertDescription>{getErrorMessage(mutation?.error)}</AlertDescription>
        </Alert>
      ) : null}
      <div className="grid grid-cols-2 gap-3">
        <ControlledInput
          name="firstName"
          label="First name"
          autoComplete="given-name"
          placeholder="Jane"
          required
        />
        <ControlledInput
          name="lastName"
          label="Last name"
          autoComplete="family-name"
          placeholder="Doe"
          required
        />
      </div>
      <ControlledInput
        name="email"
        label="Email"
        type="email"
        autoComplete="email"
        placeholder="name@example.com"
        required
      />
      <ControlledInput
        name="password"
        label="Password"
        type="password"
        autoComplete="new-password"
        placeholder="••••••••"
        hint={
          password?.length
            ? `${password.length} characters. ${password.length < 8 ? "Use at least 8 characters." : "A longer, unique passphrase is harder to guess."}`
            : "Use a unique password or passphrase with at least 8 characters."
        }
        required
      />
      <SubmitButton pending={mutation?.isPending} pendingText="Creating account…">
        Create account
      </SubmitButton>
      <p className="text-muted-foreground text-center text-sm">
        Already registered?{" "}
        <Link
          href={targetTenant?.slug ? ROUTES.tenant(targetTenant.slug).LOGIN : AUTH_ROUTES.LOGIN}
          className="text-foreground font-medium underline-offset-4 hover:underline"
        >
          Sign in
        </Link>
      </p>
    </FormWrapper>
  );
}
