"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Edit2Icon,
  LockIcon,
  MoreHorizontalIcon,
  PlusIcon,
  SearchIcon,
  Trash2Icon,
} from "lucide-react";
import { toast } from "sonner";

import { AccessRestrictedState } from "@/components/molecules/access-restricted-state";
import { ConfirmDialog } from "@/components/molecules/confirm-dialog";
import { EmptyState } from "@/components/molecules/empty-state";
import { ErrorState } from "@/components/molecules/error-state";
import { FilterBar } from "@/components/molecules/filter-bar";
import { KpiStatCard } from "@/components/molecules/kpi-stat-card";
import { StatusBadge } from "@/components/molecules/status-badge";
import { DataTable, type DataTableColumn } from "@/components/organisms/data-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { TENANT_PERMISSIONS } from "@/config/permissions";
import { TENANT_PATHS } from "@/config/routes";
import { useActiveTenant } from "@/features/tenants";
import { ApiError, getErrorMessage } from "@/lib/api/errors";
import { useCan, usePermission } from "@/lib/auth/capabilities";
import { formatMinorCurrency } from "@/lib/format";
import { useDebouncedValue } from "@/lib/hooks";
import { useTenantHref } from "@/lib/tenancy";

import { useDeleteLead, useLeads, useLeadSummary } from "../queries";
import { leadStatusSchema } from "../schemas";
import type { Lead, LeadStatus, ListLeadsFilter } from "../types";

const statusDisplay = {
  new: { label: "New", tone: "info" },
  contacted: { label: "Contacted", tone: "neutral" },
  qualified: { label: "Qualified", tone: "info" },
  proposal: { label: "Proposal", tone: "warning" },
  won: { label: "Won", tone: "success" },
  lost: { label: "Lost", tone: "destructive" },
} as const;

const DEPARTMENT_LABELS: Record<string, string> = {
  "sales-enterprise": "Enterprise Sales",
  "sales-smb": "SMB Sales",
  "sales-inbound": "Inbound SDR",
  "strategic-accounts": "Strategic Accounts",
};

const REGION_LABELS: Record<string, string> = {
  na: "North America (NA)",
  apac: "Asia-Pacific (APAC)",
  emea: "Europe & Middle East (EMEA)",
  latam: "Latin America (LATAM)",
  global: "Global",
};

const stageOptions = [
  { label: "All", value: "all" as const },
  ...leadStatusSchema.options.map((value) => ({ label: statusDisplay[value].label, value })),
];

export function LeadsTable({ initialSearch = "" }: { initialSearch?: string }) {
  const tenantHref = useTenantHref();
  const { activeTenant, activeTenantId } = useActiveTenant();
  const [view, setView] = useState<{
    search: string;
    status: LeadStatus | "all";
    page: number;
    limit: number;
    sorting: Pick<ListLeadsFilter, "sortBy" | "sortOrder">;
  }>({
    search: initialSearch,
    status: "all",
    page: 1,
    limit: 20,
    sorting: { sortBy: "createdAt", sortOrder: "desc" },
  });
  const [leadToDelete, setLeadToDelete] = useState<Lead | null>(null);
  const search = useDebouncedValue(view.search.trim(), 200);
  const list = useLeads({
    ...view.sorting,
    search: search || undefined,
    status: view.status === "all" ? undefined : view.status,
    page: view.page,
    limit: view.limit,
  });
  const summary = useLeadSummary(search || undefined);
  const deleteMutation = useDeleteLead();

  const createPolicy = useCan("leads", "create", activeTenantId);
  const editPolicy = useCan("leads", "update", activeTenantId);
  const deletePolicy = useCan("leads", "delete", activeTenantId);
  const canCreate = usePermission(TENANT_PERMISSIONS.LEADS_CREATE, activeTenantId) && createPolicy;
  const canEdit = usePermission(TENANT_PERMISSIONS.LEADS_UPDATE, activeTenantId) && editPolicy;
  const canDelete = usePermission(TENANT_PERMISSIONS.LEADS_DELETE, activeTenantId) && deletePolicy;

  const leads = list.data?.items ?? [];
  const count = list.data?.total ?? 0;
  const page = list.data?.page ?? view.page;
  const limit = list.data?.limit ?? view.limit;
  const loading = list.isLoading || view.search.trim() !== search;
  const filtered = Boolean(view.search.trim()) || view.status !== "all";

  function goToPage(page: number) {
    setView((previous) => ({ ...previous, page }));
  }

  async function confirmDelete() {
    if (!leadToDelete || deleteMutation.isPending || !canDelete) return;
    if (!leads.some((record) => record.id === leadToDelete.id && record.canDelete === true)) {
      setLeadToDelete(null);
      return;
    }

    try {
      await deleteMutation.mutateAsync(leadToDelete.id);
      setLeadToDelete(null);
      if (leads.length === 1 && page > 1) goToPage(page - 1);
      toast.success("Lead deleted");
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  }

  const columns: DataTableColumn<Lead>[] = [
    {
      id: "contact",
      heading: "Contact / Company",
      sortable: true,
      cell: (lead) => (
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="font-medium">{lead.name}</span>
            {lead.isConfidential && (
              <Badge variant="warning">
                <LockIcon aria-hidden="true" /> Confidential
              </Badge>
            )}
          </div>
          <p className="text-muted-foreground text-xs">
            {[lead.email, lead.company].filter(Boolean).join(" · ")}
          </p>
        </div>
      ),
    },
    {
      id: "status",
      heading: "Status",
      cell: (lead) => (
        <StatusBadge {...(statusDisplay[lead.status] ?? { label: lead.status, tone: "neutral" })} />
      ),
    },
    {
      id: "value",
      heading: "Value",
      className: "text-right tabular-nums",
      cell: (lead) => {
        const currency = lead.currency || activeTenant?.currency;
        const amount = lead.valueMinor ?? lead.value;
        return currency
          ? formatMinorCurrency(amount, currency)
          : amount.toLocaleString() + " minor units";
      },
    },
    {
      id: "department",
      heading: "Department",
      className: "text-muted-foreground text-xs",
      cell: (lead) =>
        lead.departmentId ? (DEPARTMENT_LABELS[lead.departmentId] ?? lead.departmentId) : "—",
    },
    {
      id: "region",
      heading: "Region",
      className: "text-muted-foreground text-xs",
      cell: (lead) => (lead.regionId ? (REGION_LABELS[lead.regionId] ?? lead.regionId) : "—"),
    },
  ];
  if (canEdit || canDelete) {
    columns.push({
      id: "actions",
      heading: "Actions",
      className: "w-20 text-right",
      cell: (lead) => {
        const edit = canEdit && lead.canUpdate === true;
        const remove = canDelete && lead.canDelete === true;
        if (!edit && !remove) return <span className="sr-only">No available actions</span>;
        return (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon-sm" aria-label={"Actions for " + lead.name}>
                <MoreHorizontalIcon aria-hidden="true" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {edit && (
                <DropdownMenuItem asChild>
                  <Link href={tenantHref(TENANT_PATHS.LEAD_EDIT(lead.id))}>
                    <Edit2Icon aria-hidden="true" /> Edit Lead
                  </Link>
                </DropdownMenuItem>
              )}
              {edit && remove && <DropdownMenuSeparator />}
              {remove && (
                <DropdownMenuItem
                  onSelect={() => setLeadToDelete(lead)}
                  className="text-destructive focus:text-destructive"
                >
                  <Trash2Icon aria-hidden="true" /> Delete Lead
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        );
      },
    });
  }

  const createButton = canCreate ? (
    <Button asChild>
      <Link href={tenantHref(TENANT_PATHS.LEAD_NEW)}>
        <PlusIcon aria-hidden="true" /> Create Lead
      </Link>
    </Button>
  ) : undefined;

  if (list.error instanceof ApiError && list.error.status === 403) {
    return (
      <AccessRestrictedState description="Your workspace role does not allow you to view CRM leads." />
    );
  }

  return (
    <div className="space-y-4">
      <FilterBar label="Search CRM leads" actions={createButton}>
        <div className="relative w-full max-w-sm">
          <SearchIcon
            aria-hidden="true"
            className="text-muted-foreground absolute top-3 left-3 size-4"
          />
          <Input
            type="search"
            aria-label="Search leads"
            placeholder="Search by name, email, or company"
            value={view.search}
            maxLength={100}
            onChange={(event) =>
              setView((previous) => ({ ...previous, search: event?.target?.value ?? "", page: 1 }))
            }
            className="pl-9"
          />
        </div>
      </FilterBar>
      <div role="group" aria-label="Lead stages" className="flex flex-wrap gap-1.5">
        {stageOptions.map(({ value, label }) => (
          <Button
            key={value}
            type="button"
            size="sm"
            aria-pressed={value === view.status}
            variant={value === view.status ? "secondary" : "outline"}
            onClick={() => setView((previous) => ({ ...previous, status: value, page: 1 }))}
          >
            {label}
          </Button>
        ))}
      </div>
      {summary.data && summary.data.length > 0 && (
        <div
          aria-label="Pipeline totals by stage"
          className="grid grid-cols-2 gap-3 lg:grid-cols-3 2xl:grid-cols-6"
        >
          {leadStatusSchema.options.map((stage) => {
            const groups = summary.data?.filter((item) => item.status === stage) ?? [];
            return (
              <KpiStatCard
                key={stage}
                label={statusDisplay[stage].label}
                value={groups.reduce((sum, item) => sum + item.count, 0).toLocaleString()}
                detail={
                  groups
                    .filter((item) => item.currency)
                    .map((item) => formatMinorCurrency(item.valueMinor, item.currency ?? undefined))
                    .join(" · ") || undefined
                }
              />
            );
          })}
        </div>
      )}
      <div role="group" aria-label="Sort leads" className="flex flex-wrap gap-1.5">
        {(
          [
            { sortBy: "createdAt", sortOrder: "desc", label: "Newest" },
            { sortBy: "name", sortOrder: "asc", label: "Name A–Z" },
          ] as const
        ).map(({ sortBy, sortOrder, label }) => (
          <Button
            key={sortBy}
            type="button"
            size="sm"
            variant="ghost"
            aria-pressed={sortBy === view.sorting.sortBy && sortOrder === view.sorting.sortOrder}
            onClick={() =>
              setView((previous) => ({ ...previous, sorting: { sortBy, sortOrder }, page: 1 }))
            }
          >
            {label}
          </Button>
        ))}
      </div>

      {list.isError && !loading ? (
        <ErrorState message="Could not load CRM leads." onRetry={() => void list.refetch()} />
      ) : (
        <DataTable
          label="CRM leads"
          columns={columns}
          rows={leads}
          getRowId={(lead) => lead.id}
          loading={loading}
          sorting={{
            columnId: view.sorting.sortBy === "name" ? "contact" : "createdAt",
            direction: view.sorting.sortOrder ?? "desc",
            onChange: (_id, direction) =>
              setView((previous) => ({
                ...previous,
                sorting: { sortBy: "name", sortOrder: direction },
                page: 1,
              })),
          }}
          emptyState={
            <EmptyState
              title={filtered ? "No matching leads" : "No leads to display"}
              description={
                filtered
                  ? "Try a different search or stage."
                  : "Leads you have access to will appear here."
              }
              action={
                page > 1 ? (
                  <Button
                    variant="outline"
                    onClick={() =>
                      goToPage(Math.max(1, Math.min(page - 1, Math.ceil(count / limit))))
                    }
                  >
                    Previous page
                  </Button>
                ) : filtered ? (
                  <Button
                    variant="outline"
                    onClick={() =>
                      setView((previous) => ({ ...previous, search: "", status: "all", page: 1 }))
                    }
                  >
                    Clear filters
                  </Button>
                ) : undefined
              }
            />
          }
          pagination={{
            currentPage: page,
            totalPages: Math.ceil(count / limit),
            totalItems: count,
            pageSize: limit,
            itemLabel: "leads",
            onPageChange: goToPage,
            onPageSizeChange: (newLimit) =>
              setView((previous) => ({ ...previous, limit: newLimit, page: 1 })),
          }}
        />
      )}

      <ConfirmDialog
        open={Boolean(leadToDelete) && canDelete}
        onOpenChange={(open) => {
          if (!open) setLeadToDelete(null);
        }}
        title="Delete lead?"
        description={leadToDelete ? "Delete “" + leadToDelete.name + "” from this workspace?" : ""}
        confirmLabel="Delete Lead"
        destructive
        pending={deleteMutation.isPending}
        onConfirm={() => void confirmDelete()}
      />
    </div>
  );
}
