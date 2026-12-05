"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";

import { ControlledInput, ControlledTextarea, FormWrapper } from "@/components/molecules/forms";
import { SubmitButton } from "@/components/molecules/submit-button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { getErrorMessage } from "@/lib/api/errors";

import { useResetStaffPassword } from "../queries";
import { staffPasswordResetRequestSchema, type StaffPasswordResetRequest } from "../schemas";

/** Renders the reset password dialog component. */
export function ResetPasswordDialog({
  staff,
  open,
  onOpenChange,
}: {
  staff: { id: string; displayName: string } | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [feedback, setFeedback] = useState<{ error: string | null; sent: boolean }>({
    error: null,
    sent: false,
  });
  const methods = useForm<StaffPasswordResetRequest>({
    resolver: zodResolver(staffPasswordResetRequestSchema),
    defaultValues: { reason: "", code: "" },
  });
  const { mutateAsync, isPending } = useResetStaffPassword();
  const close = () => {
    methods.reset();
    setFeedback({ error: null, sent: false });
    onOpenChange(false);
  };
  const submit = async (input: StaffPasswordResetRequest) => {
    if (!staff) return;
    setFeedback({ error: null, sent: false });
    try {
      await mutateAsync({ id: staff.id, ...input });
      setFeedback({ error: null, sent: true });
      methods.reset();
    } catch (error) {
      setFeedback({ error: getErrorMessage(error), sent: false });
    }
  };
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next && !isPending) close();
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Reset Staff Password</DialogTitle>
          <DialogDescription>
            A single-use email link lets {staff?.displayName ?? "the staff member"} choose their own
            password. Existing sessions will end. Your authenticator code is required.
          </DialogDescription>
        </DialogHeader>
        {feedback.error ? (
          <Alert variant="destructive">
            <AlertDescription>{feedback.error}</AlertDescription>
          </Alert>
        ) : null}
        {feedback.sent ? (
          <>
            <p role="status">
              Reset link sent. It expires in 15 minutes. No password is shared with administrators.
            </p>
            <Button onClick={close}>Done</Button>
          </>
        ) : (
          <FormWrapper methods={methods} onSubmit={submit} className="space-y-4">
            <ControlledTextarea
              control={methods.control}
              name="reason"
              label="Reason for reset"
              disabled={isPending}
              required
            />
            <ControlledInput
              control={methods.control}
              name="code"
              label="Your authenticator code"
              autoComplete="one-time-code"
              disabled={isPending}
              required
            />
            <DialogFooter>
              <Button type="button" variant="outline" disabled={isPending} onClick={close}>
                Cancel
              </Button>
              <SubmitButton pending={isPending}>Send reset link</SubmitButton>
            </DialogFooter>
          </FormWrapper>
        )}
      </DialogContent>
    </Dialog>
  );
}
