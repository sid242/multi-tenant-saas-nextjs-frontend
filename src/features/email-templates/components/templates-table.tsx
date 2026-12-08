"use client";

import { useMemo, useState, type ChangeEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArchiveIcon,
  CheckCircleIcon,
  ClockIcon,
  EditIcon,
  EyeIcon,
  HistoryIcon,
  MailIcon,
  MoreVerticalIcon,
  PlusIcon,
  RotateCcwIcon,
  SearchIcon,
  SendIcon,
  Trash2Icon,
  XIcon,
} from "lucide-react";

import { useConfirmation } from "@/components/molecules/confirmation";
import { TablePagination } from "@/components/molecules/table-pagination";
import { DataTable } from "@/components/organisms/data-table";
import { FilterBar } from "@/components/molecules/filter-bar";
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
import { Spinner } from "@/components/ui/spinner";
import { TENANT_PATHS } from "@/config/routes";
import {
  hasTenantPermission,
  TENANT_PERMISSIONS,
  useActiveTenant,
  useTenantContext,
} from "@/features/tenants";
import { useCan } from "@/lib/auth/capabilities";
import { formatDate } from "@/lib/format";
import {
  useDebouncedCallback,
  useSearchQueryParams,
  useTableColumns,
  type UseTableColumnsReturn,
} from "@/lib/hooks";
import { useTenantHref } from "@/lib/tenancy";

import {
  CATEGORY_FILTER_OPTIONS,
  CATEGORY_LABELS,
  STATUS_COLORS,
  STATUS_FILTER_OPTIONS,
} from "../constants";
import { useDeleteEmailTemplate, useEmailTemplates } from "../queries";
import type { EmailTemplate, EmailTemplateCategory, EmailTemplateStatus } from "../types";
import {
  TEMPLATE_COLUMN_LABELS,
  TEMPLATE_COLUMNS,
  type TemplateColumnId,
} from "./templates-table.columns";
import { TestSendDialog } from "./test-send-dialog";
import { VersionHistoryDrawer } from "./version-history-drawer";

export function TemplatesTable() {
  const { confirm, confirmationDialog } = useConfirmation();

  const router = useRouter();
  const tenantHref = useTenantHref();
  const { get, getNumber, setParam, setParams } = useSearchQueryParams();
  const [searchInput, setSearchInput] = useState<string>(() => get("q") ?? "");
  const [versionDrawerTemplate, setVersionDrawerTemplate] = useState<EmailTemplate | null>(null);

  const { data: tenantContext } = useTenantContext();
  const { activeTenantId } = useActiveTenant();
  const policyUpdate = useCan("email-templates", "update", activeTenantId);
  const policyCreate = useCan("email-templates", "create", activeTenantId);
  const policySend = useCan("email-templates", "send", activeTenantId);
  const policyDelete = useCan("email-templates", "delete", activeTenantId);
  const canWrite = hasTenantPermission(
    tenantContext?.permissions,
    TENANT_PERMISSIONS.EMAIL_TEMPLATES_WRITE,
  );
  const canDelete = hasTenantPermission(
    tenantContext?.permissions,
    TENANT_PERMISSIONS.EMAIL_TEMPLATES_DELETE,
  );
  const canCreate = canWrite && policyCreate;

  const syncSearchParam = useDebouncedCallback((val: string) => {
    setParams({ q: val.trim() || null, page: null }, { mode: "replace", scroll: false });
  }, 250);

  const handleSearchChange = (e: ChangeEvent<HTMLInputElement>) => {
    const val = e?.target?.value ?? "";
    setSearchInput(val);
    syncSearchParam.run(val);
  };

  const categoryFilter = get("category") ?? "ALL";
  const statusFilter = get("status") ?? "ALL";
  const hasActiveFilters = Boolean(
    searchInput.trim() || categoryFilter !== "ALL" || statusFilter !== "ALL",
  );

  const clearFilters = () => {
    setSearchInput("");
    setParams(
      { q: null, category: null, status: null, page: null },
      { mode: "replace", scroll: false },
    );
  };

  const handleCategoryChange = (val: string) => {
    setParams(
      { category: val === "ALL" ? null : val, page: null },
      { mode: "replace", scroll: false },
    );
  };

  const handleStatusChange = (val: string) => {
    setParams(
      { status: val === "ALL" ? null : val, page: null },
      { mode: "replace", scroll: false },
    );
  };

  const [testSendModal, setTestSendModal] = useState<{
    isOpen: boolean;
    template: EmailTemplate | null;
  }>({
    isOpen: false,
    template: null,
  });

  const tableColumns = useTableColumns({
    columns: TEMPLATE_COLUMNS,
    tableId: "email_templates_table",
  });

  const { data, isLoading } = useEmailTemplates({
    search: (get("q") ?? searchInput).trim() || undefined,
    category: categoryFilter !== "ALL" ? (categoryFilter as EmailTemplateCategory) : undefined,
    status: statusFilter !== "ALL" ? (statusFilter as EmailTemplateStatus) : undefined,
  });

  const deleteMutation = useDeleteEmailTemplate();

  const handleTestSend = (tpl: EmailTemplate) => {
    if (!canWrite || !policySend || tpl?.canSend !== true) return;
    setTestSendModal({ isOpen: true, template: tpl });
  };

  const handleDelete = async (id: string, name: string) => {
    if (await confirm(`Are you sure you want to delete email template "${name}"?`)) {
      await deleteMutation.mutateAsync(id);
    }
  };

  const templates = useMemo(() => data?.templates ?? [], [data?.templates]);

  const rawPage = getNumber("page", 1) ?? 1;
  const page = Math.max(1, rawPage);
  const rawLimit = getNumber("limit", 10) ?? 10;
  const pageSize = [10, 20, 50].includes(rawLimit) ? rawLimit : 10;

  const handlePageSizeChange = (newSize: number) => {
    setParams(
      { limit: newSize === 10 ? null : newSize, page: null },
      { mode: "replace", scroll: false },
    );
  };

  const totalPages = Math.max(1, Math.ceil(templates.length / pageSize));
  const safePage = Math.min(page, totalPages);

  const paginatedTemplates = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return templates.slice(start, start + pageSize);
  }, [templates, safePage, pageSize]);

  const getHeaderClass = (id: TemplateColumnId) => {
    switch (id) {
      case "name":
        return "w-60 min-w-50";
      case "subject":
        return "min-w-55";
      case "category":
        return "w-32.5 min-w-30";
      case "status":
        return "w-30 min-w-27.5";
      case "variables":
        return "w-35 min-w-32.5";
      case "updatedAt":
        return "w-45 min-w-40";
      case "actions":
        return "w-24 min-w-24 pr-4 text-right";
    }
  };

  const renderCell = (colId: TemplateColumnId, tpl: EmailTemplate) => {
    switch (colId) {
      case "name":
        return (
          <div key={colId} className="font-medium">
            <Link
              href={tenantHref(TENANT_PATHS.EMAIL_TEMPLATE_DETAIL(tpl?.id ?? ""))}
              className="group flex flex-col focus:outline-none"
            >
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-foreground group-hover:text-primary text-sm font-semibold transition-colors">
                  {tpl?.name}
                </span>
                {tpl?.currentVersion && (
                  <Badge variant="outline" className="h-4 px-1 py-0 font-mono text-xs">
                    v{tpl.currentVersion}
                  </Badge>
                )}
                {tpl?.isSystemOverride && (
                  <Badge variant="secondary" className="h-4 px-1 py-0 text-xs">
                    System
                  </Badge>
                )}
              </div>
              <span className="text-muted-foreground font-mono text-xs">/{tpl?.slug}</span>
            </Link>
          </div>
        );

      case "subject":
        return (
          <div key={colId}>
            <span className="text-foreground/90 line-clamp-1 text-xs" title={tpl?.subject}>
              {tpl?.subject}
            </span>
          </div>
        );

      case "category":
        return (
          <div key={colId}>
            <Badge variant="outline" className="text-xs font-normal">
              {CATEGORY_LABELS[tpl?.category] || tpl?.category}
            </Badge>
          </div>
        );

      case "status": {
        const statusStyle = STATUS_COLORS[tpl?.status] ??
          STATUS_COLORS.DRAFT ?? {
            bg: "bg-muted",
            text: "text-muted-foreground",
            border: "border-border",
          };
        return (
          <div key={colId}>
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium ${statusStyle.bg} ${statusStyle.text} ${statusStyle.border}`}
            >
              {tpl?.status === "PUBLISHED" && <CheckCircleIcon className="size-3" />}
              {tpl?.status === "DRAFT" && <ClockIcon className="size-3" />}
              {tpl?.status === "ARCHIVED" && <ArchiveIcon className="size-3" />}
              <span>{tpl?.status}</span>
            </span>
          </div>
        );
      }

      case "variables":
        return (
          <div key={colId}>
            <div className="flex flex-wrap gap-1">
              {tpl?.variables && tpl?.variables?.length > 0 ? (
                <>
                  <Badge variant="secondary" className="h-5 px-1.5 font-mono text-xs">
                    {tpl?.variables?.length} vars
                  </Badge>
                  {tpl?.variables?.slice(0, 2).map((v) => (
                    <span key={v} className="text-muted-foreground font-mono text-xs">
                      {`{{${v}}}`}
                    </span>
                  ))}
                </>
              ) : (
                <span className="text-muted-foreground text-xs italic">None</span>
              )}
            </div>
          </div>
        );

      case "updatedAt":
        return (
          <div key={colId} className="text-muted-foreground text-xs">
            {formatDate(tpl?.updatedAt)}
          </div>
        );

      case "actions":
        return (
          <div key={colId} className="w-24 min-w-24 pr-4 text-right">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="size-8">
                  <MoreVerticalIcon className="size-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-44 text-xs">
                <DropdownMenuItem
                  onClick={() =>
                    router.push(tenantHref(TENANT_PATHS.EMAIL_TEMPLATE_DETAIL(tpl?.id ?? "")))
                  }
                  className="gap-2"
                >
                  <EyeIcon className="text-muted-foreground size-3.5" />
                  <span>View &amp; Preview</span>
                </DropdownMenuItem>
                {canWrite && policySend && tpl?.canSend === true && (
                  <DropdownMenuItem onClick={() => handleTestSend(tpl)} className="gap-2">
                    <SendIcon className="text-primary size-3.5" />
                    <span>Test Send</span>
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem onClick={() => setVersionDrawerTemplate(tpl)} className="gap-2">
                  <HistoryIcon className="text-muted-foreground size-3.5" />
                  <span>Version History</span>
                </DropdownMenuItem>
                {canWrite && policyUpdate && tpl?.canUpdate === true && (
                  <DropdownMenuItem
                    onClick={() =>
                      router.push(tenantHref(TENANT_PATHS.EMAIL_TEMPLATE_EDIT(tpl?.id ?? "")))
                    }
                    className="gap-2"
                  >
                    <EditIcon className="text-muted-foreground size-3.5" />
                    <span>Edit in Studio</span>
                  </DropdownMenuItem>
                )}
                {canDelete && policyDelete && tpl?.canDelete === true && (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      onClick={() => handleDelete(tpl?.id, tpl?.name)}
                      className="text-destructive focus:text-destructive gap-2"
                    >
                      <Trash2Icon className="size-3.5" />
                      <span>Delete</span>
                    </DropdownMenuItem>
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        );
    }
  };

  return (
    <>
      {confirmationDialog}
      <div className="space-y-5">
        {/* Filter and Search Bar: BrixUI Elevated Card */}
        <div className="border-border/80 bg-card flex flex-col gap-3 rounded-2xl border p-3.5 shadow-xs sm:p-4">
          <FilterBar
            label="Filter email templates"
            className="border-0 bg-transparent p-0 shadow-none"
            onResetFilters={clearFilters}
            filters={[
              {
                id: "search",
                label: "Search",
                priority: "always",
                active: Boolean(searchInput),
                render: (
                  <div className="relative">
                    <SearchIcon className="text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2" />
                    <Input
                      value={searchInput}
                      onChange={handleSearchChange}
                      placeholder="Search templates by name, slug or subject..."
                      className="h-9 rounded-xl pr-8 pl-9 text-xs sm:text-sm"
                    />
                    {searchInput && (
                      <button
                        type="button"
                        onClick={() => {
                          setSearchInput("");
                          syncSearchParam.run("");
                        }}
                        className="text-muted-foreground hover:text-foreground absolute top-1/2 right-2.5 -translate-y-1/2 p-1"
                        title="Clear search"
                      >
                        <XIcon className="size-3.5" />
                      </button>
                    )}
                  </div>
                ),
              },
              {
                id: "category",
                label: "Category",
                priority: "primary",
                active: categoryFilter !== "ALL",
                render: (
                  <Select value={categoryFilter} onValueChange={handleCategoryChange}>
                    <SelectTrigger className="h-9 w-full rounded-xl text-xs md:w-37.5">
                      <SelectValue placeholder="All Categories" />
                    </SelectTrigger>
                    <SelectContent>
                      {CATEGORY_FILTER_OPTIONS?.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                ),
              },
              {
                id: "status",
                label: "Status",
                priority: "primary",
                active: statusFilter !== "ALL",
                render: (
                  <Select value={statusFilter} onValueChange={handleStatusChange}>
                    <SelectTrigger className="h-9 w-full rounded-xl text-xs md:w-32.5">
                      <SelectValue placeholder="All Statuses" />
                    </SelectTrigger>
                    <SelectContent>
                      {STATUS_FILTER_OPTIONS?.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                ),
              },
            ]}
            actions={
              hasActiveFilters ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={clearFilters}
                  className="text-muted-foreground hover:text-foreground hidden h-9 gap-1.5 rounded-xl text-xs md:inline-flex"
                >
                  <RotateCcwIcon className="size-3.5" />
                  <span>Reset</span>
                </Button>
              ) : undefined
            }
          />

          {/* Active Filters Summary Chips */}
          {hasActiveFilters && (
            <div className="border-border/50 flex flex-wrap items-center gap-2 border-t pt-2 text-xs">
              <span className="text-muted-foreground text-xs font-medium">Active Filters:</span>
              {searchInput && (
                <Badge variant="secondary" className="gap-1 text-xs font-normal">
                  Query: &ldquo;{searchInput}&rdquo;
                  <XIcon
                    className="size-3 cursor-pointer"
                    onClick={() => {
                      setSearchInput("");
                      syncSearchParam.run("");
                    }}
                  />
                </Badge>
              )}
              {categoryFilter !== "ALL" && (
                <Badge variant="secondary" className="gap-1 text-xs font-normal">
                  Category: {categoryFilter}
                  <XIcon
                    className="size-3 cursor-pointer"
                    onClick={() => handleCategoryChange("ALL")}
                  />
                </Badge>
              )}
              {statusFilter !== "ALL" && (
                <Badge variant="secondary" className="gap-1 text-xs font-normal">
                  Status: {statusFilter}
                  <XIcon
                    className="size-3 cursor-pointer"
                    onClick={() => handleStatusChange("ALL")}
                  />
                </Badge>
              )}
            </div>
          )}
        </div>

        {/* Table Container: BrixUI Elevated Table with Horizontal Overflow Wrapper */}
        <div className="border-border/80 bg-card overflow-hidden rounded-2xl border shadow-xs">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center space-y-2 p-12">
              <Spinner className="text-primary size-6" />
              <span className="text-muted-foreground text-xs font-medium">
                Loading templates...
              </span>
            </div>
          ) : templates?.length === 0 ? (
            <div className="flex flex-col items-center justify-center space-y-3 p-12 text-center">
              <div className="bg-primary/10 text-primary flex size-12 items-center justify-center rounded-2xl">
                <MailIcon className="size-6" />
              </div>
              <div>
                <h3 className="text-sm font-semibold">No email templates found</h3>
                <p className="text-muted-foreground mt-0.5 text-xs">
                  {hasActiveFilters
                    ? "No templates match your search criteria. Try resetting filters."
                    : "Get started by creating your first personalized email template."}
                </p>
              </div>
              {hasActiveFilters ? (
                <Button
                  onClick={clearFilters}
                  variant="outline"
                  size="sm"
                  className="mt-2 gap-1.5 rounded-xl"
                >
                  <RotateCcwIcon className="size-3.5" />
                  <span>Reset Filters</span>
                </Button>
              ) : canCreate ? (
                <Button asChild variant="outline" size="sm" className="mt-2 gap-1.5 rounded-xl">
                  <Link href={tenantHref(TENANT_PATHS.EMAIL_TEMPLATE_NEW)}>
                    <PlusIcon className="size-3.5" />
                    <span>Create Template</span>
                  </Link>
                </Button>
              ) : null}
            </div>
          ) : (
            <>
              <div className="w-full overflow-x-auto">
                <DataTable<EmailTemplate>
                  label="templates table"
                  tableColumns={tableColumns as UseTableColumnsReturn<string>}
                  rows={paginatedTemplates ?? []}
                  getRowId={(tpl) => String(tpl?.id)}
                  loading={false}
                  emptyState={null}
                  columns={tableColumns.orderedVisibleColumns.map((colId) => {
                    return {
                      id: colId,
                      heading: <>{TEMPLATE_COLUMN_LABELS[colId]}</>,
                      className: getHeaderClass(colId),
                      cell: (tpl) => renderCell(colId, tpl),
                    };
                  })}
                />
              </div>

              <TablePagination
                currentPage={safePage}
                totalPages={totalPages}
                totalItems={templates.length}
                pageSize={pageSize}
                pageSizeOptions={[10, 20, 50]}
                onPageSizeChange={handlePageSizeChange}
                onPageChange={(p) =>
                  setParam("page", p <= 1 ? null : p, { mode: "replace", scroll: false })
                }
                itemLabel="email templates"
              />
            </>
          )}
        </div>

        {/* Test Send Dialog */}
        <TestSendDialog
          template={testSendModal.template}
          open={testSendModal.isOpen}
          onOpenChange={(open) => setTestSendModal((prev) => ({ ...prev, isOpen: open }))}
        />

        {/* Version History Drawer */}
        <VersionHistoryDrawer
          template={versionDrawerTemplate}
          open={!!versionDrawerTemplate}
          onOpenChange={(open) => !open && setVersionDrawerTemplate(null)}
        />
      </div>
    </>
  );
}
