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
import { ResponsiveFilterChips } from "@/components/molecules/responsive-filter-chips";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Typography } from "@/components/ui/typography";
import { TENANT_PERMISSIONS } from "@/config/permissions";
import { TENANT_PATHS } from "@/config/routes";
import { useGeoChildren, useGeoStates } from "@/features/geo";
import { useActiveTenant } from "@/features/tenants";
import { ApiError, getErrorMessage } from "@/lib/api/errors";
import { hasPermissionKey, hasResourceCapability, useCapabilities } from "@/lib/auth/capabilities";
import { formatMinorCurrency } from "@/lib/format";
import { useDebouncedValue } from "@/lib/hooks";
import { useTenantHref, useTenantUrl } from "@/lib/tenancy";

import {
  useBulkDeleteLeads,
  useBulkUpdateLeadStatus,
  useDeleteLead,
  useLeadAssigneeOptions,
  useLeadOrgOptions,
  useLeads,
  useLeadSummary,
} from "../queries";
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

const stageOptions = [
  { label: "All", value: "all" as const },
  ...leadStatusSchema.options.map((value) => ({ label: statusDisplay[value].label, value })),
];

export function LeadsTable({ initialSearch = "" }: { initialSearch?: string }) {
  const tenantHref = useTenantHref();
  const tenantUrl = useTenantUrl();
  const { activeTenant, activeTenantId } = useActiveTenant();
  const tenantScopeId = activeTenant?.id ?? activeTenantId ?? tenantUrl?.slug;
  const [view, setView] = useState<{
    search: string;
    status: LeadStatus | "all";
    departmentScopeId: string;
    shiftId: string;
    assignedMemberId: string;
    stateGeoId: string;
    districtGeoId: string;
    page: number;
    limit: number;
    sorting: Pick<ListLeadsFilter, "sortBy" | "sortOrder">;
  }>({
    search: initialSearch,
    status: "all",
    departmentScopeId: "all",
    shiftId: "all",
    assignedMemberId: "all",
    stateGeoId: "all",
    districtGeoId: "all",
    page: 1,
    limit: 20,
    sorting: { sortBy: "createdAt", sortOrder: "desc" },
  });
  const [leadToDelete, setLeadToDelete] = useState<Lead | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const search = useDebouncedValue(view.search.trim(), 200);
  const selectedStateId = view.stateGeoId !== "all" ? Number(view.stateGeoId) : undefined;
  const selectedDistrictId = view.districtGeoId !== "all" ? Number(view.districtGeoId) : undefined;
  const list = useLeads({
    ...view.sorting,
    search: search || undefined,
    status: view.status === "all" ? undefined : view.status,
    departmentScopeId: view.departmentScopeId === "all" ? undefined : view.departmentScopeId,
    shiftId: view.shiftId === "all" ? undefined : view.shiftId,
    assignedMemberId: view.assignedMemberId === "all" ? undefined : view.assignedMemberId,
    stateGeoId: selectedStateId,
    districtGeoId: selectedDistrictId,
    page: view.page,
    limit: view.limit,
  });
  const orgOptions = useLeadOrgOptions({ enabled: Boolean(activeTenant?.id ?? activeTenantId) });
  const assigneeOptions = useLeadAssigneeOptions({
    enabled: Boolean(activeTenant?.id ?? activeTenantId),
  });
  const statesQuery = useGeoStates();
  const districtsQuery = useGeoChildren(selectedStateId, 3, undefined, {
    enabled: Boolean(selectedStateId),
  });
  const summary = useLeadSummary({
    search: search || undefined,
    status: view.status === "all" ? undefined : view.status,
    departmentScopeId: view.departmentScopeId === "all" ? undefined : view.departmentScopeId,
    shiftId: view.shiftId === "all" ? undefined : view.shiftId,
    assignedMemberId: view.assignedMemberId === "all" ? undefined : view.assignedMemberId,
    stateGeoId: selectedStateId,
    districtGeoId: selectedDistrictId,
  });
  const deleteMutation = useDeleteLead();
  const bulkStatusMutation = useBulkUpdateLeadStatus();
  const bulkDeleteMutation = useBulkDeleteLeads();

  const { data: capabilities } = useCapabilities(tenantScopeId);
  const isOwner = capabilities?.roles?.includes("OWNER") === true;
  const createPolicy = hasResourceCapability(capabilities, "leads", "create");
  const editPolicy = hasResourceCapability(capabilities, "leads", "update");
  const deletePolicy = hasResourceCapability(capabilities, "leads", "delete");
  const canCreate =
    (isOwner || hasPermissionKey(capabilities?.permissions, TENANT_PERMISSIONS.LEADS_CREATE)) &&
    createPolicy;
  const canEdit =
    (isOwner || hasPermissionKey(capabilities?.permissions, TENANT_PERMISSIONS.LEADS_UPDATE)) &&
    editPolicy;
  const canDelete =
    (isOwner || hasPermissionKey(capabilities?.permissions, TENANT_PERMISSIONS.LEADS_DELETE)) &&
    deletePolicy;

  const leads = list.data?.items ?? [];
  const count = list.data?.total ?? 0;
  const page = list.data?.page ?? view.page;
  const limit = list.data?.limit ?? view.limit;
  const loading = list.isLoading || view.search.trim() !== search;
  const filtered =
    Boolean(view.search.trim()) ||
    view.status !== "all" ||
    view.departmentScopeId !== "all" ||
    view.shiftId !== "all" ||
    view.assignedMemberId !== "all" ||
    view.stateGeoId !== "all" ||
    view.districtGeoId !== "all";

  function goToPage(page: number) {
    setView((previous) => ({ ...previous, page }));
  }

  async function confirmDelete() {
    if (!leadToDelete || deleteMutation.isPending || !canDelete) return;
    if (
      !leads.some(
        (record) => record.id === leadToDelete.id && (isOwner || record.canDelete === true),
      )
    ) {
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

  async function handleBulkStatusChange(nextStatus: LeadStatus) {
    const editableIds = leads
      .filter((lead) => selectedIds.includes(lead.id) && (isOwner || lead.canUpdate !== false))
      .map((lead) => lead.id);
    if (editableIds.length === 0) {
      toast.error("None of the selected leads can be updated with your current policy scope");
      return;
    }
    await bulkStatusMutation.mutateAsync({ leadIds: editableIds, status: nextStatus });
    setSelectedIds([]);
  }

  async function confirmBulkDelete() {
    if (bulkDeleteMutation.isPending || !canDelete) return;
    const deletableIds = leads
      .filter((lead) => selectedIds.includes(lead.id) && (isOwner || lead.canDelete === true))
      .map((lead) => lead.id);
    if (deletableIds.length === 0) {
      setBulkDeleteOpen(false);
      toast.error("None of the selected leads can be deleted with your current policy scope");
      return;
    }
    await bulkDeleteMutation.mutateAsync(deletableIds);
    setBulkDeleteOpen(false);
    setSelectedIds([]);
    if (deletableIds.length >= leads.length && page > 1) goToPage(page - 1);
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
          <Typography variant="help">
            {[lead.email, lead.company].filter(Boolean).join(" · ")}
          </Typography>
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
      heading: "Department & Shift",
      className: "text-muted-foreground text-xs",
      cell: (lead) => (
        <div className="min-w-0">
          <Typography variant="small" className="block text-xs font-medium">
            {lead.departmentName ?? "—"}
          </Typography>
          {lead.shiftName && (
            <Typography variant="help" className="block">
              {lead.shiftName}
            </Typography>
          )}
        </div>
      ),
    },
    {
      id: "region",
      heading: "Region",
      className: "text-muted-foreground text-xs",
      cell: (lead) => {
        const parts = [
          lead.localityName,
          lead.districtName,
          lead.stateName,
          lead.countryName,
        ].filter((part): part is string => Boolean(part && part.trim()));
        const deduped: string[] = [];
        for (const part of parts) {
          const normalized = part.trim().toLowerCase().replace(/ahmad/g, "ahmed");
          const exists = deduped.some(
            (existing) => existing.trim().toLowerCase().replace(/ahmad/g, "ahmed") === normalized,
          );
          if (!exists) deduped.push(part.trim());
        }
        return deduped.join(", ") || "—";
      },
    },
  ];
  if (canEdit || canDelete) {
    columns.push({
      id: "actions",
      heading: "Actions",
      className: "w-20 text-right",
      cell: (lead) => {
        const edit = canEdit && (isOwner || lead.canUpdate === true);
        const remove = canDelete && (isOwner || lead.canDelete === true);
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
        <div className="flex flex-1 flex-wrap items-center gap-2">
          <div className="relative w-full sm:max-w-xs">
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
                setView((previous) => ({
                  ...previous,
                  search: event?.target?.value ?? "",
                  page: 1,
                }))
              }
              className="pl-9"
            />
          </div>
          <Select
            value={view.departmentScopeId}
            onValueChange={(value) =>
              setView((previous) => ({ ...previous, departmentScopeId: value, page: 1 }))
            }
          >
            <SelectTrigger aria-label="Filter by department" className="w-full sm:w-44">
              <SelectValue placeholder="All departments" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All departments</SelectItem>
              {(orgOptions.data?.departments ?? []).map((dept) => (
                <SelectItem key={dept.id} value={dept.id}>
                  {dept.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select
            value={view.shiftId}
            onValueChange={(value) =>
              setView((previous) => ({ ...previous, shiftId: value, page: 1 }))
            }
          >
            <SelectTrigger aria-label="Filter by shift" className="w-full sm:w-40">
              <SelectValue placeholder="All shifts" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All shifts</SelectItem>
              {(orgOptions.data?.shifts ?? []).map((shift) => (
                <SelectItem key={shift.id} value={shift.id}>
                  {shift.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select
            value={view.assignedMemberId}
            onValueChange={(value) =>
              setView((previous) => ({ ...previous, assignedMemberId: value, page: 1 }))
            }
          >
            <SelectTrigger aria-label="Filter by assignee" className="w-full sm:w-44">
              <SelectValue placeholder="All owners" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All owners</SelectItem>
              {(assigneeOptions.data ?? []).map((member) => (
                <SelectItem key={member.id} value={member.id}>
                  {member.name ?? member.email}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select
            value={view.stateGeoId}
            onValueChange={(value) =>
              setView((previous) => ({
                ...previous,
                stateGeoId: value,
                districtGeoId: "all",
                page: 1,
              }))
            }
          >
            <SelectTrigger aria-label="Filter by state" className="w-full sm:w-40">
              <SelectValue placeholder="All states" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All states</SelectItem>
              {(statesQuery.data ?? []).map((st) => (
                <SelectItem key={st.id} value={String(st.id)}>
                  {st.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {selectedStateId && (
            <Select
              value={view.districtGeoId}
              onValueChange={(value) =>
                setView((previous) => ({ ...previous, districtGeoId: value, page: 1 }))
              }
            >
              <SelectTrigger aria-label="Filter by district" className="w-full sm:w-44">
                <SelectValue placeholder="All districts" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All districts</SelectItem>
                {(districtsQuery.data ?? []).map((dist) => (
                  <SelectItem key={dist.id} value={String(dist.id)}>
                    {dist.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>
      </FilterBar>
      <ResponsiveFilterChips
        label="Lead stages"
        options={stageOptions}
        value={view.status}
        onChange={(status) =>
          setView((previous) => ({ ...previous, status: status as LeadStatus | "all", page: 1 }))
        }
      />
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
          selection={
            canEdit || canDelete
              ? {
                  selectedIds,
                  onChange: setSelectedIds,
                  canSelect: (lead) =>
                    isOwner || Boolean(lead.canUpdate) || Boolean(lead.canDelete),
                  actions: (
                    <>
                      {canEdit ? (
                        <Select
                          value=""
                          disabled={bulkStatusMutation.isPending || bulkDeleteMutation.isPending}
                          onValueChange={(value) =>
                            void handleBulkStatusChange(value as LeadStatus)
                          }
                        >
                          <SelectTrigger aria-label="Bulk update lead stage" className="h-8 w-40">
                            <SelectValue placeholder="Set stage…" />
                          </SelectTrigger>
                          <SelectContent>
                            {leadStatusSchema.options.map((value) => (
                              <SelectItem key={value} value={value}>
                                {statusDisplay[value].label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      ) : null}
                      {canDelete ? (
                        <Button
                          type="button"
                          variant="destructive"
                          size="sm"
                          disabled={bulkStatusMutation.isPending || bulkDeleteMutation.isPending}
                          onClick={() => setBulkDeleteOpen(true)}
                        >
                          <Trash2Icon className="mr-1.5 size-3.5" />
                          Delete selected
                        </Button>
                      ) : null}
                    </>
                  ),
                }
              : undefined
          }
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
                      setView((previous) => ({
                        ...previous,
                        search: "",
                        status: "all",
                        departmentScopeId: "all",
                        shiftId: "all",
                        assignedMemberId: "all",
                        stateGeoId: "all",
                        districtGeoId: "all",
                        page: 1,
                      }))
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

      <ConfirmDialog
        open={bulkDeleteOpen && canDelete}
        onOpenChange={setBulkDeleteOpen}
        title="Delete selected leads?"
        description={`Delete ${selectedIds.length} selected ${selectedIds.length === 1 ? "lead" : "leads"} from this workspace?`}
        confirmLabel="Delete Selected"
        destructive
        pending={bulkDeleteMutation.isPending}
        onConfirm={() => void confirmBulkDelete()}
      />
    </div>
  );
}
