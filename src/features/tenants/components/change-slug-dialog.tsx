"use client";

import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, CheckCircle2, Globe, Loader2, Sparkles } from "lucide-react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { ControlledInput, FormWrapper } from "@/components/molecules/forms";
import { SubmitButton } from "@/components/molecules/submit-button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ROUTES } from "@/config/routes";
import { useDebouncedValue } from "@/lib/hooks";

import { useChangeTenantSlug, useCheckTenantSlug } from "../queries";

const changeSlugSchema = z.object({
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(
      /^[a-z0-9](?:[a-z0-9-]{1,61}[a-z0-9])$/,
      "Must be 3-63 characters, lowercase letters, numbers, and hyphens (cannot start or end with hyphen).",
    ),
});

type ChangeSlugValues = z.infer<typeof changeSlugSchema>;

interface ChangeSlugDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tenantId: string;
  currentSlug: string;
}

/** Renders the change slug dialog component. */
export function ChangeSlugDialog({
  open,
  onOpenChange,
  tenantId,
  currentSlug,
}: ChangeSlugDialogProps) {
  const router = useRouter();
  const methods = useForm<ChangeSlugValues>({
    resolver: zodResolver(changeSlugSchema),
    defaultValues: { slug: "" },
  });
  const watchedSlug = useWatch({ control: methods.control, name: "slug" }) ?? "";
  const debouncedSlug = useDebouncedValue(watchedSlug.trim().toLowerCase(), 300);

  const changeSlugMutation = useChangeTenantSlug(tenantId);
  const { data: availability, isLoading: isChecking } = useCheckTenantSlug(
    debouncedSlug !== currentSlug.toLowerCase() ? debouncedSlug : undefined,
  );

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      methods.reset();
    }
    onOpenChange(nextOpen);
  };

  const isSameAsCurrent = debouncedSlug === currentSlug.toLowerCase();
  const isDnsValid = /^[a-z0-9](?:[a-z0-9-]{1,61}[a-z0-9])$/.test(debouncedSlug);
  const isAvailable = availability?.available ?? false;
  const canSubmit = isDnsValid && !isSameAsCurrent && isAvailable && !changeSlugMutation.isPending;

  const handleSubmit = async () => {
    if (!canSubmit) return;

    try {
      await changeSlugMutation.mutateAsync({ slug: debouncedSlug });
      toast.success(`Workspace slug changed to "${debouncedSlug}"`, {
        description: "Old links will automatically redirect for 90 days.",
      });
      methods.reset();
      onOpenChange(false);
      router.push(ROUTES.tenant(debouncedSlug).SETTINGS.WORKSPACE);
    } catch {
      toast.error("Failed to update workspace slug.");
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <div className="text-primary flex items-center gap-2">
            <Globe className="size-5" />
            <DialogTitle>Change Workspace Slug</DialogTitle>
          </div>
          <DialogDescription>Update the URL identifier for this organization.</DialogDescription>
        </DialogHeader>

        <FormWrapper methods={methods} onSubmit={handleSubmit} className="space-y-4 py-2">
          <Alert className="border-border/80 bg-accent/30 text-xs">
            <Sparkles className="text-primary size-4" />
            <AlertTitle className="text-xs font-semibold">Automatic 90-Day Redirection</AlertTitle>
            <AlertDescription className="text-muted-foreground text-xs leading-relaxed">
              Your previous slug (
              <span className="text-foreground font-mono font-semibold">{currentSlug}</span>) will
              be reserved and automatically redirected to your new slug for 90 days so no links
              break.
            </AlertDescription>
          </Alert>

          <div className="space-y-1.5">
            <ControlledInput
              id="new-slug-input"
              name="slug"
              label="New Workspace Slug"
              placeholder="e.g. acme-corp"
              className="pr-8 font-mono text-xs"
              maxLength={63}
              disabled={changeSlugMutation.isPending}
              autoFocus
              handleChange={(e) => {
                const sanitized = (e?.target?.value ?? "").toLowerCase().replace(/[^a-z0-9-]/g, "");
                methods.setValue("slug", sanitized, { shouldDirty: true, shouldValidate: false });
              }}
              suffix={
                isChecking ? (
                  <Loader2 className="text-muted-foreground size-4 animate-spin" />
                ) : debouncedSlug && !isSameAsCurrent && isDnsValid ? (
                  isAvailable ? (
                    <CheckCircle2 className="text-success size-4" />
                  ) : (
                    <AlertCircle className="text-destructive size-4" />
                  )
                ) : undefined
              }
            />

            {debouncedSlug && !isSameAsCurrent && (
              <p className="text-xs">
                {!isDnsValid ? (
                  <span className="text-destructive">
                    Must be 3-63 characters, lowercase letters, numbers, and hyphens (cannot start
                    or end with hyphen).
                  </span>
                ) : isChecking ? (
                  <span className="text-muted-foreground">Checking availability…</span>
                ) : isAvailable ? (
                  <span className="text-success dark:text-success font-medium">
                    ✓ &quot;{debouncedSlug}&quot; is available!
                  </span>
                ) : (
                  <span className="text-destructive">
                    &quot;{debouncedSlug}&quot; is already in use or reserved.
                  </span>
                )}
              </p>
            )}
          </div>

          <DialogFooter className="gap-2 pt-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              disabled={changeSlugMutation.isPending}
            >
              Cancel
            </Button>
            <SubmitButton
              size="sm"
              pending={changeSlugMutation.isPending}
              pendingText="Updating…"
              disabled={!canSubmit}
            >
              Update Slug
            </SubmitButton>
          </DialogFooter>
        </FormWrapper>
      </DialogContent>
    </Dialog>
  );
}
