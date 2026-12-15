"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { ErrorState } from "@/components/molecules/error-state";
import { ControlledCheckbox, FormWrapper } from "@/components/molecules/forms";
import { SubmitButton } from "@/components/molecules/submit-button";
import { TemporalGrantBadge } from "@/components/molecules/temporal-grant-badge";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { PLATFORM_PERMISSION_KEYS } from "@/config/permissions";
import { hasPlatformPermission, usePlatformMe, useStartSupportSession } from "@/features/platform";
import { useTenantContext } from "@/features/tenants";
import { getErrorMessage } from "@/lib/api/errors";
import { formatDate } from "@/lib/format";

import { useApproveSupportAccess, useSupportApprovals } from "../queries";
import { approvalConfirmationSchema, type SupportApproval } from "../schemas";

function ApprovalAction({
  approval,
  tenantId,
  start = false,
}: {
  approval: SupportApproval;
  tenantId?: string;
  start?: boolean;
}) {
  const approve = useApproveSupportAccess(tenantId);
  const begin = useStartSupportSession();
  const methods = useForm<z.infer<typeof approvalConfirmationSchema>>({
    resolver: zodResolver(approvalConfirmationSchema),
    defaultValues: { confirmation: false },
  });
  const submit = async () => {
    try {
      if (start) {
        await begin.mutateAsync({
          tenantId: approval.tenantId,
          approvalId: approval.id,
          scope: approval.scope,
          mode: approval.mode,
          targetMemberId: approval.targetMemberId ?? undefined,
          reason: approval.reason,
          durationMinutes: approval.durationMinutes,
        });
      } else {
        await approve.mutateAsync(approval.id);
      }
      methods.reset();
    } catch (error) {
      methods.setError("root", {
        message: getErrorMessage(error, "Unable to update support approval"),
      });
    }
  };
  return (
    <FormWrapper methods={methods} onSubmit={submit} className="space-y-3">
      {methods.formState.errors?.root?.message ? (
        <p role="alert" className="text-destructive text-sm">
          {methods.formState.errors.root.message}
        </p>
      ) : null}
      {begin.isSuccess ? (
        <p role="status" className="text-sm">
          Session started. Use the sessions table to enter the workspace.
        </p>
      ) : (
        <>
          <ControlledCheckbox
            name="confirmation"
            label={
              start
                ? "I confirm these access boundaries"
                : "I approve this operator’s access for the stated purpose"
            }
          />
          <SubmitButton pending={approve.isPending || begin.isPending}>
            {start ? "Start approved session" : "Approve access"}
          </SubmitButton>
        </>
      )}
    </FormWrapper>
  );
}

function ApprovalsPanel({
  tenantId,
  staffId,
  canApprove = false,
  canStart = false,
}: {
  tenantId?: string;
  staffId?: string;
  canApprove?: boolean;
  canStart?: boolean;
}) {
  const query = useSupportApprovals(tenantId);
  return (
    <Card>
      <CardHeader>
        <CardTitle>Support access approvals</CardTitle>
        <CardDescription>
          Write access requires verified consent. Operators cannot approve their own requests.
          Approvals expire after 15 minutes and work once.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {query.isPending ? <Skeleton className="h-32 w-full" /> : null}
        {query.error ? (
          <ErrorState message={getErrorMessage(query.error)} onRetry={() => void query.refetch()} />
        ) : null}
        {query.data?.length === 0 ? (
          <p className="text-muted-foreground text-sm">No pending access requests.</p>
        ) : null}
        {query.data?.map((approval) => (
          <article
            key={approval.id}
            className="border-border/80 space-y-3 rounded-xl border p-4 shadow-xs"
          >
            <div className="flex flex-wrap gap-2">
              <Badge variant="outline">{approval.scope}</Badge>
              <Badge variant="secondary">
                {approval.approvedAt ? "Approved" : "Awaiting approval"}
              </Badge>
            </div>
            <p className="font-medium">{approval.reason}</p>
            <ol
              aria-label="Support access timeline"
              className="border-border space-y-2 border-l-2 pl-4 text-sm"
            >
              <li>Access requested</li>
              <li>
                {approval.approvedAt ? (
                  <time dateTime={approval.approvedAt}>
                    Approved {formatDate(approval.approvedAt)}
                  </time>
                ) : (
                  "Awaiting verified approval"
                )}
              </li>
              <li>
                {approval.consumedAt ? (
                  <time dateTime={approval.consumedAt}>
                    Session started {formatDate(approval.consumedAt)}
                  </time>
                ) : (
                  "Session not started"
                )}
              </li>
              <li>
                <TemporalGrantBadge validTo={approval.expiresAt} />
              </li>
            </ol>
            <dl className="grid gap-2 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-muted-foreground">Workspace</dt>
                <dd className="break-all">
                  {approval.tenantName
                    ? `${approval.tenantName}${approval.tenantSlug ? ` (${approval.tenantSlug})` : ""}`
                    : approval.tenantId}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Requesting operator</dt>
                <dd className="break-all">
                  {approval.requestedByStaffName
                    ? approval.requestedByStaffEmail
                      ? `${approval.requestedByStaffName} (${approval.requestedByStaffEmail})`
                      : approval.requestedByStaffName
                    : (approval.requestedByStaffEmail ?? approval.requestedByStaffId)}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Access</dt>
                <dd>
                  {approval.mode}, {approval.durationMinutes} minutes
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Approval expires</dt>
                <dd>{formatDate(approval.expiresAt)}</dd>
              </div>
              {approval.targetMemberId ? (
                <div>
                  <dt className="text-muted-foreground">Target member</dt>
                  <dd>
                    {approval.targetMemberName
                      ? approval.targetMemberEmail &&
                        approval.targetMemberEmail !== approval.targetMemberName
                        ? `${approval.targetMemberName} (${approval.targetMemberEmail})`
                        : approval.targetMemberName
                      : (approval.targetMemberEmail ?? approval.targetMemberId)}
                  </dd>
                </div>
              ) : null}
            </dl>
            {!approval.approvedAt &&
            canApprove &&
            (tenantId || approval.requestedByStaffId !== staffId) ? (
              <ApprovalAction approval={approval} tenantId={tenantId} />
            ) : null}
            {approval.approvedAt && canStart && approval.requestedByStaffId === staffId ? (
              <ApprovalAction approval={approval} start />
            ) : null}
          </article>
        ))}
      </CardContent>
    </Card>
  );
}

/** Renders the platform support approvals component. */
export function PlatformSupportApprovals() {
  const { data: staff } = usePlatformMe();
  const canStart = hasPlatformPermission(staff, PLATFORM_PERMISSION_KEYS.SUPPORT_START);
  const canApprove = hasPlatformPermission(staff, PLATFORM_PERMISSION_KEYS.SUPPORT_APPROVE);
  if (!staff || (!canStart && !canApprove)) return null;
  return <ApprovalsPanel staffId={staff.id} canStart={canStart} canApprove={canApprove} />;
}

/** Renders the tenant support approvals component. */
export function TenantSupportApprovals() {
  const { data: context } = useTenantContext();
  if (!context?.membership?.roles?.includes("OWNER")) return null;
  return <ApprovalsPanel tenantId={context.tenant.id} canApprove />;
}
