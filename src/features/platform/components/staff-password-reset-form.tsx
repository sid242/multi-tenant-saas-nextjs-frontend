"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { ControlledInput, FormWrapper } from "@/components/molecules/forms";
import { SubmitButton } from "@/components/molecules/submit-button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ROUTES } from "@/config/routes";
import { getErrorMessage } from "@/lib/api/errors";

import { completeStaffPasswordReset } from "../api";
import { completeStaffPasswordResetSchema } from "../schemas";

const formSchema = completeStaffPasswordResetSchema
  .extend({ confirmPassword: z.string() })
  .refine((input) => input.password === input.confirmPassword, {
    message: "Passwords must match",
    path: ["confirmPassword"],
  });
type FormValues = z.infer<typeof formSchema>;

/** Renders the staff password reset form component. */
export function StaffPasswordResetForm() {
  const [feedback, setFeedback] = useState<{ error: string | null; complete: boolean }>({
    error: null,
    complete: false,
  });
  const methods = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: { token: "", password: "", confirmPassword: "" },
  });
  const { setValue } = methods;
  useEffect(() => {
    const token = new URLSearchParams(window.location.hash.slice(1)).get("token");
    if (token) {
      setValue("token", token);
      window.history.replaceState(window.history.state, "", ROUTES.PLATFORM.RESET_PASSWORD);
    }
  }, [setValue]);
  const submit = async ({ token, password }: FormValues) => {
    setFeedback({ error: null, complete: false });
    try {
      await completeStaffPasswordReset({ token, password });
      methods.reset();
      setFeedback({ error: null, complete: true });
    } catch (error) {
      setFeedback({ error: getErrorMessage(error), complete: false });
    }
  };
  return (
    <Card className="border-border/80 mx-auto w-full max-w-md shadow-xs">
      <CardHeader>
        <CardTitle>Reset platform password</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {feedback.error ? (
          <Alert variant="destructive">
            <AlertDescription>{feedback.error}</AlertDescription>
          </Alert>
        ) : null}
        {feedback.complete ? (
          <p role="status">Password updated. Sign in with your new password.</p>
        ) : (
          <FormWrapper methods={methods} onSubmit={submit} className="space-y-4">
            <ControlledInput
              control={methods.control}
              name="token"
              label="Reset token"
              autoComplete="off"
              description="Filled from your email link. You can also paste the reset token from the email."
              disabled={methods.formState.isSubmitting}
              required
            />
            <ControlledInput
              control={methods.control}
              name="password"
              type="password"
              label="New password"
              autoComplete="new-password"
              description="Use at least 12 characters with uppercase, lowercase, a number and a symbol."
              disabled={methods.formState.isSubmitting}
              required
            />
            <ControlledInput
              control={methods.control}
              name="confirmPassword"
              type="password"
              label="Confirm password"
              autoComplete="new-password"
              disabled={methods.formState.isSubmitting}
              required
            />
            <SubmitButton pending={methods.formState.isSubmitting}>Update password</SubmitButton>
          </FormWrapper>
        )}
        <Link href={ROUTES.PLATFORM.LOGIN} className="text-primary underline">
          Return to platform sign in
        </Link>
      </CardContent>
    </Card>
  );
}
