"use client";

import { useMemo } from "react";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, ArrowUpRight, CheckCircle2, Loader2, Users } from "lucide-react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";

import { ControlledInput, ControlledSelect, FormWrapper } from "@/components/molecules/forms";
import { SubmitButton } from "@/components/molecules/submit-button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { TENANT_PERMISSIONS } from "@/config/permissions";
import { useDepartments, useShifts } from "@/features/org/queries";
import { usePermission } from "@/lib/auth/capabilities";
import { useDebouncedValue } from "@/lib/hooks";
import { useTenantHref } from "@/lib/tenancy";

import { ROLE_OPTIONS } from "../constants";
import { useActiveTenant, useCheckMemberEmail } from "../queries";

const inviteMemberFormSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address"),
  role: z.string().min(1, "Please select a role"),
  firstName: z.string().trim().optional(),
  lastName: z.string().trim().optional(),
  department: z.string().trim().optional(),
  primaryDepartmentId: z.string().optional(),
  shiftId: z.string().optional(),
  jobTitle: z.string().trim().optional(),
  memberCode: z.string().trim().optional(),
});

type InviteMemberFormValues = z.infer<typeof inviteMemberFormSchema>;

interface InviteMemberDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  activeTenantName?: string;
  onInvite: (
    email: string,
    role: string,
    extra?: {
      firstName?: string;
      lastName?: string;
      department?: string;
      primaryDepartmentId?: string | null;
      shiftId?: string | null;
      jobTitle?: string;
      memberCode?: string;
    },
  ) => Promise<void>;
  isInviting?: boolean;
  remainingSeats?: number;
  maxMembers?: number;
  activeMembers?: number;
  planName?: string;
  roles?: Array<{ id?: string; name: string; description?: string | null }>;
}

/** Renders the invite member dialog component. */
export function InviteMemberDialog({
  open,
  onOpenChange,
  activeTenantName,
  onInvite,
  isInviting = false,
  remainingSeats,
  maxMembers,
  activeMembers,
  planName,
  roles,
}: InviteMemberDialogProps) {
  const tenantHref = useTenantHref();
  const { activeTenant, activeTenantId } = useActiveTenant();
  const canReadDepartments = usePermission(TENANT_PERMISSIONS.DEPARTMENTS_READ, activeTenantId);
  const canReadShifts = usePermission(TENANT_PERMISSIONS.SHIFTS_READ, activeTenantId);
  const { data: orgDepartments = [] } = useDepartments({
    enabled: open && Boolean(activeTenantId) && canReadDepartments,
  });
  const { data: orgShifts = [] } = useShifts({
    enabled: open && Boolean(activeTenantId) && canReadShifts,
  });
  const methods = useForm<InviteMemberFormValues>({
    resolver: zodResolver(inviteMemberFormSchema),
    defaultValues: {
      email: "",
      role: "MEMBER",
      primaryDepartmentId: "",
      shiftId: "",
    },
  });

  const emailValue = useWatch({ control: methods.control, name: "email" });
  const debouncedEmail = useDebouncedValue(emailValue, 350);
  const { data: memberCheck, isFetching: isCheckingMember } = useCheckMemberEmail(
    activeTenant?.id,
    debouncedEmail,
  );

  const isSeatLimitReached = remainingSeats !== undefined && remainingSeats <= 0;

  const roleOptions = useMemo(() => {
    if (roles && roles.length > 0) {
      return roles.map((r) => {
        const matchingSystem = ROLE_OPTIONS.find(
          (opt) => opt.value.toUpperCase() === r.name.toUpperCase(),
        );
        return {
          value: r.name,
          label: matchingSystem?.label ?? `${r.name}${r.description ? ` (${r.description})` : ""}`,
        };
      });
    }
    return ROLE_OPTIONS?.map((opt) => ({ label: opt?.label, value: opt?.value })) ?? [];
  }, [roles]);

  const onSubmit = async (values: InviteMemberFormValues) => {
    if (isSeatLimitReached) return;
    const selectedDept = orgDepartments.find((d) => d.id === values.primaryDepartmentId);
    await onInvite(values.email.trim(), values.role, {
      firstName: values.firstName?.trim() || undefined,
      lastName: values.lastName?.trim() || undefined,
      department: selectedDept?.name ?? (values.department?.trim() || undefined),
      primaryDepartmentId: values.primaryDepartmentId || undefined,
      shiftId: values.shiftId || undefined,
      jobTitle: values.jobTitle?.trim() || undefined,
      memberCode: values.memberCode?.trim() || undefined,
    });
    methods.reset();
  };

  const handleOpenChange = (isOpen: boolean) => {
    if (!isOpen) {
      methods.reset();
    }
    onOpenChange(isOpen);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="flex items-center justify-between pr-4">
            <DialogTitle>Invite Team Member</DialogTitle>
            {maxMembers !== undefined && (
              <Badge
                variant={isSeatLimitReached ? "destructive" : "secondary"}
                className="gap-1 font-mono text-xs"
              >
                <Users className="h-3 w-3" />
                {activeMembers ?? 0} / {maxMembers} Seats
              </Badge>
            )}
          </div>
          <DialogDescription>
            Send an email invitation to join {activeTenantName ?? "this workspace"}.
          </DialogDescription>
        </DialogHeader>

        {isSeatLimitReached ? (
          <div className="space-y-4 py-2">
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle className="text-xs font-semibold">Seat Limit Reached</AlertTitle>
              <AlertDescription className="text-xs">
                Your workspace has utilized all {maxMembers} available seat
                {maxMembers === 1 ? "" : "s"} on the {planName ?? "current"} plan. Upgrade your plan
                to invite additional members.
              </AlertDescription>
            </Alert>

            <div className="border-border/80 bg-muted/30 flex items-center justify-between rounded-lg border p-3">
              <div>
                <div className="text-xs font-medium">Need more team seats?</div>
                <div className="text-muted-foreground text-xs">
                  View plans and upgrade in workspace settings.
                </div>
              </div>
              <Button asChild size="sm" variant="default" className="gap-1 text-xs">
                <Link href={tenantHref("/settings/billing")} onClick={() => onOpenChange(false)}>
                  Upgrade Plan <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </Button>
            </div>

            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => handleOpenChange(false)}>
                Close
              </Button>
            </DialogFooter>
          </div>
        ) : (
          <FormWrapper methods={methods} onSubmit={onSubmit} className="grid gap-4 py-3">
            {remainingSeats !== undefined && remainingSeats <= 2 && remainingSeats > 0 ? (
              <div className="border-warning/30 bg-warning/10 text-warning dark:text-warning rounded-md border px-3 py-2 text-xs">
                ⚠️ Only <strong>{remainingSeats}</strong> seat
                {remainingSeats === 1 ? "" : "s"} remaining on your plan.
              </div>
            ) : null}

            <div className="space-y-1">
              <ControlledInput
                name="email"
                label="Email Address"
                type="email"
                required
                placeholder="colleague@company.com"
              />
              <div className="min-h-4 text-xs">
                {isCheckingMember ? (
                  <span className="text-muted-foreground flex items-center gap-1">
                    <Loader2 className="h-3 w-3 animate-spin" />
                    Checking membership...
                  </span>
                ) : memberCheck && debouncedEmail ? (
                  memberCheck.existsInWorkspace ? (
                    <span className="text-destructive flex items-center gap-1 font-medium">
                      <AlertCircle className="h-3 w-3" />
                      User is already a member of this workspace
                    </span>
                  ) : memberCheck.available ? (
                    <span className="text-success dark:text-success flex items-center gap-1 font-medium">
                      <CheckCircle2 className="h-3 w-3" />
                      Email is available for invitation
                    </span>
                  ) : null
                ) : null}
              </div>
            </div>

            <ControlledSelect
              name="role"
              label="Assign Role"
              options={roleOptions}
              returnPrimitiveValue
              required
            />

            <div className="grid grid-cols-2 gap-3">
              <ControlledInput name="firstName" label="First Name" placeholder="Jane" />
              <ControlledInput name="lastName" label="Last Name" placeholder="Doe" />
            </div>

            <div className="grid grid-cols-2 gap-3">
              {orgDepartments.length > 0 ? (
                <ControlledSelect
                  name="primaryDepartmentId"
                  label="Department"
                  placeholder="Select department…"
                  returnPrimitiveValue
                  options={orgDepartments.map((d) => ({
                    value: d.id,
                    label: d.code ? `${d.name} (${d.code})` : d.name,
                  }))}
                />
              ) : (
                <ControlledInput name="department" label="Department" placeholder="Engineering" />
              )}
              <ControlledInput name="jobTitle" label="Job Title" placeholder="Senior Architect" />
            </div>

            {orgShifts.length > 0 ? (
              <ControlledSelect
                name="shiftId"
                label="Shift (Optional)"
                placeholder="Select shift…"
                returnPrimitiveValue
                options={orgShifts.map((s) => ({
                  value: s.id,
                  label: `${s.name} (${s.startTime}–${s.endTime})`,
                }))}
              />
            ) : null}

            <ControlledInput
              name="memberCode"
              label="Member Code (Optional)"
              placeholder="MEM-001"
            />

            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => handleOpenChange(false)}>
                Cancel
              </Button>
              <SubmitButton pending={isInviting} pendingText="Inviting…">
                Send Invite
              </SubmitButton>
            </DialogFooter>
          </FormWrapper>
        )}
      </DialogContent>
    </Dialog>
  );
}
