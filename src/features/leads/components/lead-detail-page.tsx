"use client";

import Link from "next/link";
import {
  ArrowLeft,
  Building2,
  CalendarClock,
  DollarSign,
  Edit2Icon,
  Lock,
  Mail,
  MapPin,
  Phone,
  Shield,
  User,
} from "lucide-react";

import { ErrorState } from "@/components/molecules/error-state";
import { StatusBadge } from "@/components/molecules/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Typography } from "@/components/ui/typography";
import { TENANT_PATHS } from "@/config/routes";
import { useTenantContext } from "@/features/tenants";
import { useCan } from "@/lib/auth/capabilities";
import { formatDateTime } from "@/lib/date";
import { formatMinorCurrency } from "@/lib/format";
import { useTenantHref } from "@/lib/tenancy";

import { useLead } from "../queries";
import { LeadAssignmentsPanel } from "./lead-assignments-panel";

const STATUS_META: Record<
  string,
  { label: string; tone: "neutral" | "info" | "warning" | "success" | "destructive" }
> = {
  new: { label: "New", tone: "info" },
  contacted: { label: "Contacted", tone: "warning" },
  qualified: { label: "Qualified", tone: "info" },
  proposal: { label: "Proposal", tone: "warning" },
  won: { label: "Closed Won", tone: "success" },
  lost: { label: "Closed Lost", tone: "destructive" },
};

interface LeadDetailPageProps {
  leadId: string;
}

/** Displays a read-only overview, attributes, and assignments for a single CRM lead. */
export function LeadDetailPage({ leadId }: LeadDetailPageProps) {
  const tenantHref = useTenantHref();
  const { data: tenantContext } = useTenantContext();
  const policyUpdate = useCan("leads", "update");
  const isOwner = tenantContext?.membership?.roles?.includes("OWNER") ?? false;

  const { data: lead, isLoading, isError, refetch } = useLead(leadId);

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    );
  }

  if (isError || !lead) {
    return (
      <ErrorState
        message="This lead may have been removed or you may not have permission to view it."
        onRetry={() => void refetch()}
      />
    );
  }

  const statusMeta = STATUS_META[lead.status] ?? { label: lead.status, tone: "neutral" as const };
  const canEdit = policyUpdate && (isOwner || lead.canUpdate === true);
  const canManageAssignments = isOwner || lead.canReassign === true;
  const geoParts = [lead.localityName, lead.districtName, lead.stateName, lead.countryName].filter(
    (part, index, arr): part is string =>
      Boolean(part) && arr.findIndex((p) => p?.toLowerCase() === part?.toLowerCase()) === index,
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <Button variant="ghost" size="sm" asChild className="text-muted-foreground mb-2 h-8 px-2">
            <Link href={tenantHref(TENANT_PATHS.LEADS)}>
              <ArrowLeft className="mr-1.5 h-3.5 w-3.5" />
              Back to CRM Leads
            </Link>
          </Button>
          <div className="flex flex-wrap items-center gap-2.5">
            <Typography variant="h1">{lead.name}</Typography>
            <StatusBadge tone={statusMeta.tone} label={statusMeta.label} />
            {lead.isConfidential && (
              <Badge variant="outline" className="gap-1">
                <Lock className="h-3 w-3" />
                Confidential
              </Badge>
            )}
          </div>
          <Typography variant="muted">
            {lead.company ? `${lead.company} · ` : ""}
            Created {formatDateTime(lead.createdAt)}
          </Typography>
        </div>

        {canEdit && (
          <Button asChild className="gap-2">
            <Link href={tenantHref(`${TENANT_PATHS.LEADS}/${lead.id}/edit`)}>
              <Edit2Icon className="h-4 w-4" />
              Edit Lead
            </Link>
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card className="border-border/80 shadow-xs">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base font-semibold">
                <User className="text-primary h-4 w-4" />
                Contact &amp; Pipeline Summary
              </CardTitle>
              <CardDescription className="text-xs">
                Primary contact details and deal value for this CRM lead.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
              <div className="space-y-1">
                <Typography variant="help">Email</Typography>
                <div className="flex items-center gap-2 font-medium">
                  <Mail className="text-muted-foreground h-3.5 w-3.5" />
                  <span>{lead.email}</span>
                </div>
              </div>
              <div className="space-y-1">
                <Typography variant="help">Phone</Typography>
                <div className="flex items-center gap-2 font-medium">
                  <Phone className="text-muted-foreground h-3.5 w-3.5" />
                  <span>{lead.phone || "—"}</span>
                </div>
              </div>
              <div className="space-y-1">
                <Typography variant="help">Company / Organization</Typography>
                <div className="flex items-center gap-2 font-medium">
                  <Building2 className="text-muted-foreground h-3.5 w-3.5" />
                  <span>{lead.company || "—"}</span>
                </div>
              </div>
              <div className="space-y-1">
                <Typography variant="help">Deal Value</Typography>
                <div className="flex items-center gap-2 font-medium">
                  <DollarSign className="text-muted-foreground h-3.5 w-3.5" />
                  <span>
                    {formatMinorCurrency(
                      lead.valueMinor ?? lead.value ?? 0,
                      lead.currency ?? "USD",
                    )}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-border/80 shadow-xs">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base font-semibold">
                <MapPin className="text-info h-4 w-4" />
                Scope, Territory &amp; Notes
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1">
                  <Typography variant="help">Department</Typography>
                  <Typography variant="p" className="font-medium">
                    {lead.departmentName || "—"}
                  </Typography>
                </div>
                <div className="space-y-1">
                  <Typography variant="help">Shift</Typography>
                  <Typography variant="p" className="font-medium">
                    {lead.shiftName || "—"}
                  </Typography>
                </div>
                <div className="space-y-1 sm:col-span-2">
                  <Typography variant="help">Geographic Territory</Typography>
                  <Typography variant="p" className="font-medium">
                    {geoParts.length > 0 ? geoParts.join(", ") : "—"}
                  </Typography>
                </div>
              </div>
              {lead.notes ? (
                <div className="space-y-1 border-t pt-3">
                  <Typography variant="help">Internal Deal Notes</Typography>
                  <Typography variant="p" className="text-sm whitespace-pre-wrap">
                    {lead.notes}
                  </Typography>
                </div>
              ) : null}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="border-border/80 shadow-xs">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base font-semibold">
                <Shield className="text-info h-4 w-4" />
                Governance Metadata
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Confidentiality</span>
                <span className="font-medium">
                  {lead.isConfidential ? "Restricted (Confidential)" : "Standard"}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Version</span>
                <span className="font-mono">v{lead.version ?? 1}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Last Updated</span>
                <span className="inline-flex items-center gap-1">
                  <CalendarClock className="h-3 w-3" />
                  {formatDateTime(lead.updatedAt)}
                </span>
              </div>
            </CardContent>
          </Card>

          <LeadAssignmentsPanel leadId={lead.id} canManage={canManageAssignments} />
        </div>
      </div>
    </div>
  );
}
