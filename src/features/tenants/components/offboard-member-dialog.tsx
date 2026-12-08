"use client";

import { useMemo } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertTriangle, UserMinus } from "lucide-react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { ControlledSelect, ControlledTextarea, FormWrapper } from "@/components/molecules/forms";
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

import type { TenantMember } from "../schemas";

const offboardMemberSchema = z.object({
  reassignToMemberId: z.string(),
  reason: z.string().max(500, "Reason must be at most 500 characters"),
});

type OffboardMemberValues = z.infer<typeof offboardMemberSchema>;

interface OffboardMemberDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  member: TenantMember | null;
  activeMembers: TenantMember[];
  onOffboard: (memberId: string, reassignToMemberId?: string, reason?: string) => Promise<void>;
  isPending?: boolean;
}

/** Renders the offboard member dialog component. */
export function OffboardMemberDialog({
  open,
  onOpenChange,
  member,
  activeMembers = [],
  onOffboard,
  isPending = false,
}: OffboardMemberDialogProps) {
  const methods = useForm<OffboardMemberValues>({
    resolver: zodResolver(offboardMemberSchema),
    defaultValues: {
      reassignToMemberId: "none",
      reason: "",
    },
  });

  const eligibleSuccessors = useMemo(() => {
    return (activeMembers ?? []).filter((m) => m?.id !== member?.id && m?.status === "ACTIVE");
  }, [activeMembers, member?.id]);

  const reassignmentOptions = useMemo(
    () => [
      { value: "none", label: "Do not reassign (keep unassigned)" },
      ...eligibleSuccessors.map((candidate) => ({
        value: candidate.id,
        label: `${candidate.name} (${candidate.email}) - ${candidate.role}`,
      })),
    ],
    [eligibleSuccessors],
  );

  const handleSubmit = async (values: OffboardMemberValues) => {
    if (!member) return;

    const targetId = values.reassignToMemberId === "none" ? undefined : values.reassignToMemberId;
    await onOffboard(member.id, targetId, values.reason.trim() || undefined);
    methods.reset();
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) methods.reset();
        onOpenChange(nextOpen);
      }}
    >
      <DialogContent className="max-w-md">
        <DialogHeader>
          <div className="text-destructive flex items-center gap-2">
            <UserMinus className="size-5" />
            <DialogTitle>Offboard Team Member</DialogTitle>
          </div>
          <DialogDescription>
            Begin the offboarding lifecycle for{" "}
            <span className="text-foreground font-semibold">{member?.name ?? "this member"}</span>.
          </DialogDescription>
        </DialogHeader>

        <FormWrapper methods={methods} onSubmit={handleSubmit} className="space-y-4 py-2">
          <Alert
            variant="destructive"
            className="border-destructive/40 bg-destructive/10 text-destructive text-xs"
          >
            <AlertTriangle className="size-4" />
            <AlertTitle className="text-xs font-semibold">Security &amp; Access Impact</AlertTitle>
            <AlertDescription className="text-xs leading-relaxed">
              All active sessions will be terminated immediately. The member will lose access to
              this organization and their status will become Suspended.
            </AlertDescription>
          </Alert>

          <ControlledSelect
            id="reassign-select"
            name="reassignToMemberId"
            label="Reassign Owned Resources (Files & Workflows)"
            placeholder="Select team member to take ownership"
            options={reassignmentOptions}
            returnPrimitiveValue
            isClearable={false}
            disabled={isPending}
            hint="Files and resources owned by this user will be transferred to the chosen member."
          />

          <ControlledTextarea
            id="offboard-reason"
            name="reason"
            label="Reason / Departure Notes (Optional)"
            placeholder="e.g. Contract completed, department transfer, or resignation..."
            className="min-h-20 resize-none text-xs"
            disabled={isPending}
            maxLength={500}
            hint="Recorded in the immutable compliance audit log."
          />

          <DialogFooter className="gap-2 pt-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              disabled={isPending}
            >
              Cancel
            </Button>
            <SubmitButton
              variant="destructive"
              size="sm"
              pending={isPending}
              pendingText="Offboarding…"
              disabled={isPending}
              className="gap-2"
            >
              <UserMinus className="size-3.5" /> Confirm Offboard
            </SubmitButton>
          </DialogFooter>
        </FormWrapper>
      </DialogContent>
    </Dialog>
  );
}
