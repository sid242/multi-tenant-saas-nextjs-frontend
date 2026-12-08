"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2Icon, ShieldAlertIcon } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { ControlledInput, FormOtpInput, FormWrapper } from "@/components/molecules/forms";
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

import { useDisableTwoFactor } from "../queries";

interface TwoFactorDisableDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

const schema = z.object({
  password: z.string().min(1, "Password is required"),
  code: z.string().regex(/^\d{6}$/, "Enter six digits"),
});

/** Renders the two factor disable dialog component. */
export function TwoFactorDisableDialog({
  open,
  onOpenChange,
  onSuccess,
}: TwoFactorDisableDialogProps) {
  const methods = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { password: "", code: "" },
  });

  const disableMutation = useDisableTwoFactor();

  const handleDisable = async (values: z.infer<typeof schema>) => {
    try {
      await disableMutation.mutateAsync(values);

      toast.success("Two-factor authentication disabled successfully");
      methods.reset();
      onSuccess();
      onOpenChange(false);
    } catch (err) {
      const message = getErrorMessage(err);
      methods.setError("root", { message });
      toast.error(message);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) {
          methods.reset();
        }
        onOpenChange(nextOpen);
      }}
    >
      <DialogContent className="border-border/80 rounded-2xl shadow-xl sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-destructive flex items-center gap-2 text-base font-semibold">
            <ShieldAlertIcon className="size-5" />
            Disable Two-Factor Authentication
          </DialogTitle>
          <DialogDescription className="text-xs">
            Disabling two-factor authentication makes your account less secure. To confirm this
            action, enter your account password and the 6-digit code from your authenticator app.
          </DialogDescription>
        </DialogHeader>

        {methods.formState.errors.root?.message ? (
          <Alert variant="destructive" className="rounded-xl">
            <AlertDescription className="text-xs">
              {methods.formState.errors.root?.message}
            </AlertDescription>
          </Alert>
        ) : null}

        <FormWrapper methods={methods} onSubmit={handleDisable} className="space-y-4 py-2">
          <ControlledInput
            name="password"
            label="Current Account Password"
            type="password"
            autoComplete="current-password"
            disabled={disableMutation.isPending}
            required
          />
          <FormOtpInput
            name="code"
            label="6-Digit Authenticator Code"
            disabled={disableMutation.isPending}
          />
          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={disableMutation.isPending}
              className="border-border/80 h-10 rounded-xl text-xs"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="destructive"
              disabled={disableMutation.isPending}
              className="h-10 rounded-xl text-xs"
            >
              {disableMutation.isPending ? (
                <>
                  <Loader2Icon className="mr-2 size-4 animate-spin" />
                  Disabling…
                </>
              ) : (
                "Disable 2FA"
              )}
            </Button>
          </DialogFooter>
        </FormWrapper>
      </DialogContent>
    </Dialog>
  );
}
