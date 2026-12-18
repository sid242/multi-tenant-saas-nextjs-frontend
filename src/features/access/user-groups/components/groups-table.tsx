"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Archive, Edit, Eye, MoreVertical, Plus, Search, Trash2, Users } from "lucide-react";

import { EmptyState } from "@/components/molecules/empty-state";
import { DataTable } from "@/components/organisms/data-table";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { formatDateOnly } from "@/lib/format";
import { useDebouncedValue } from "@/lib/hooks";

import type { GroupFilters, UserGroup } from "../types";
import { GroupStatusBadge } from "./group-status-badge";

interface GroupsTableProps {
  groups: UserGroup[];
  total: number;
  isLoading: boolean;
  filters: GroupFilters;
  onFiltersChange: (filters: GroupFilters) => void;
  scope?: "TENANT" | "PLATFORM";
  createHref?: string;
  detailHref?: (group: UserGroup) => string;
  editHref?: (group: UserGroup) => string;
  onCreateClick?: () => void;
  onEditClick?: (group: UserGroup) => void;
  onArchiveClick?: (group: UserGroup) => void;
  onDeleteClick?: (group: UserGroup) => void;
  onManageMembersClick?: (group: UserGroup) => void;
  canCreate?: boolean;
  canEdit?: boolean;
  canArchive?: boolean;
  canManageMembers?: boolean;
}

/** Renders the groups table component. */
export function GroupsTable({
  groups,
  total,
  isLoading,
  filters,
  onFiltersChange,
  scope = "TENANT",
  createHref,
  detailHref,
  editHref,
  onCreateClick,
  onEditClick,
  onArchiveClick,
  onDeleteClick,
  onManageMembersClick,
  canCreate = true,
  canEdit = true,
  canArchive = true,
  canManageMembers = true,
}: GroupsTableProps) {
  const [searchInput, setSearchInput] = useState(filters.search ?? "");
  const debouncedSearch = useDebouncedValue(searchInput, 250);

  useEffect(() => {
    const normalized = debouncedSearch.trim() || undefined;
    if (normalized !== (filters.search?.trim() || undefined)) {
      onFiltersChange({
        ...filters,
        search: normalized,
        page: 1,
      });
    }
  }, [debouncedSearch, filters, onFiltersChange]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onFiltersChange({
      ...filters,
      search: searchInput.trim() || undefined,
      page: 1,
    });
  };

  const handleStatusChange = (status: "ACTIVE" | "ARCHIVED" | "ALL") => {
    onFiltersChange({
      ...filters,
      status,
      page: 1,
    });
  };

  const totalPages = Math.ceil(total / (filters.limit ?? 20)) || 1;
  const currentPage = filters.page ?? 1;

  return (
    <div className="space-y-4">
      {/* Top Filter and Action Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 items-center gap-2">
          <form onSubmit={handleSearchSubmit} className="relative max-w-sm flex-1">
            <Search className="text-muted-foreground absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2" />
            <Input
              placeholder="Search groups by name or slug..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="h-10 rounded-xl pl-9"
            />
          </form>

          {/* Status Segmented Tabs */}
          <div className="bg-muted/60 flex items-center rounded-xl border p-1 text-xs">
            {(["ACTIVE", "ARCHIVED", "ALL"] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => handleStatusChange(s)}
                className={`rounded-lg px-3 py-1.5 font-medium transition-colors ${
                  (filters.status ?? "ACTIVE") === s
                    ? "bg-background text-foreground font-semibold shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {s === "ALL" ? "All" : s === "ACTIVE" ? "Active" : "Archived"}
              </button>
            ))}
          </div>
        </div>

        {canCreate &&
          (createHref ? (
            <Button asChild className="h-10 shrink-0 rounded-xl shadow-xs">
              <Link href={createHref}>
                <Plus className="mr-2 h-4 w-4" />
                {scope === "PLATFORM" ? "Create Staff Group" : "Create User Group"}
              </Link>
            </Button>
          ) : onCreateClick ? (
            <Button onClick={onCreateClick} className="h-10 shrink-0 rounded-xl shadow-xs">
              <Plus className="mr-2 h-4 w-4" />
              {scope === "PLATFORM" ? "Create Staff Group" : "Create User Group"}
            </Button>
          ) : null)}
      </div>

      {/* Main Table */}
      <div className="bg-card/40 overflow-x-auto rounded-2xl border shadow-xs">
        <DataTable
          label="groups table"
          rows={groups ?? []}
          getRowId={(group) => String(group.id)}
          loading={isLoading}
          emptyState={
            <EmptyState
              title="No records to display"
              description={
                <>
                  <Users className="text-muted-foreground/60 mx-auto h-8 w-8" />
                  <h3 className="mt-2 text-base font-semibold">
                    {scope === "PLATFORM" ? "No staff groups found" : "No user groups found"}
                  </h3>
                  <p className="text-muted-foreground mt-1 text-sm">
                    {filters.search
                      ? "No groups matched your search criteria."
                      : scope === "PLATFORM"
                        ? "Create your first staff group to organize operators."
                        : "Create your first user group to organize members."}
                  </p>
                </>
              }
            />
          }
          columns={[
            {
              id: "field-0",
              heading: <>Group Name</>,
              className: "text-foreground font-semibold",
              cell: (group) => {
                return (
                  <>
                    <div className="flex items-center gap-2">
                      <div className="border-primary bg-primary/10 text-primary dark:border-primary/40 dark:bg-primary/10 dark:text-primary flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border text-xs font-bold">
                        {group.name.slice(0, 2).toUpperCase()}
                      </div>
                      <div>
                        {detailHref ? (
                          <Link
                            href={detailHref(group)}
                            className="text-foreground hover:text-primary text-sm font-semibold transition-colors hover:underline"
                          >
                            {group.name}
                          </Link>
                        ) : (
                          <div className="text-sm font-medium">{group.name}</div>
                        )}
                      </div>
                    </div>
                  </>
                );
              },
            },
            {
              id: "field-1",
              heading: <>Slug</>,
              className: "text-muted-foreground font-mono text-xs",
              cell: (group) => {
                return <>{group.slug}</>;
              },
            },
            {
              id: "field-2",
              heading: <>Description</>,
              className: "text-muted-foreground max-w-xs truncate text-sm",
              cell: (group) => {
                return <>{group.description || "—"}</>;
              },
            },
            {
              id: "field-3",
              heading: <>Status</>,
              className: "w-28",
              cell: (group) => {
                return (
                  <>
                    <GroupStatusBadge status={group.status} />
                  </>
                );
              },
            },
            {
              id: "field-4",
              heading: <>Members</>,
              className: "text-center font-medium",
              cell: (group) => {
                return (
                  <>
                    {detailHref ? (
                      <Link
                        href={detailHref(group)}
                        className="bg-muted hover:bg-muted/80 text-foreground inline-flex cursor-pointer items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium transition-colors"
                        title="Click to view/manage group members"
                      >
                        <Users className="text-muted-foreground h-3 w-3" />
                        {group.memberCount ?? 0}
                      </Link>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onManageMembersClick?.(group)}
                        className="bg-muted hover:bg-muted/80 text-foreground inline-flex cursor-pointer items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium transition-colors"
                        title="Click to view/manage group members"
                      >
                        <Users className="text-muted-foreground h-3 w-3" />
                        {group.memberCount ?? 0}
                      </button>
                    )}
                  </>
                );
              },
            },
            {
              id: "field-5",
              heading: <>Created</>,
              className: "text-muted-foreground text-xs",
              cell: (group) => {
                return <>{formatDateOnly(group.createdAt)}</>;
              },
            },
            {
              id: "field-6",
              heading: <>Actions</>,
              className: "text-right",
              cell: (group) => {
                const isArchived = group.status === "ARCHIVED";
                return (
                  <>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-muted-foreground hover:text-foreground h-8 w-8 rounded-lg"
                        >
                          <MoreVertical className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-44">
                        {detailHref && (
                          <DropdownMenuItem asChild>
                            <Link href={detailHref(group)} className="cursor-pointer">
                              <Eye className="mr-2 h-4 w-4" />
                              View Details
                            </Link>
                          </DropdownMenuItem>
                        )}

                        {detailHref ? (
                          <DropdownMenuItem asChild>
                            <Link href={detailHref(group)} className="cursor-pointer">
                              <Users className="mr-2 h-4 w-4" />
                              {canManageMembers &&
                              (group.scope === "PLATFORM" || group.canManageMembers === true)
                                ? "Manage Members"
                                : "View Members"}
                            </Link>
                          </DropdownMenuItem>
                        ) : onManageMembersClick ? (
                          <DropdownMenuItem onClick={() => onManageMembersClick(group)}>
                            <Users className="mr-2 h-4 w-4" />
                            {canManageMembers &&
                            (group.scope === "PLATFORM" || group.canManageMembers === true)
                              ? "Manage Members"
                              : "View Members"}
                          </DropdownMenuItem>
                        ) : null}

                        {canEdit &&
                          (group.scope === "PLATFORM" || group.canUpdate === true) &&
                          !isArchived &&
                          (editHref ? (
                            <DropdownMenuItem asChild>
                              <Link href={editHref(group)} className="cursor-pointer">
                                <Edit className="mr-2 h-4 w-4" />
                                Edit Group
                              </Link>
                            </DropdownMenuItem>
                          ) : onEditClick ? (
                            <DropdownMenuItem onClick={() => onEditClick(group)}>
                              <Edit className="mr-2 h-4 w-4" />
                              Edit Group
                            </DropdownMenuItem>
                          ) : null)}

                        {canArchive &&
                          (group.scope === "PLATFORM" || group.canDelete === true) &&
                          ((!isArchived && onArchiveClick) || onDeleteClick) && (
                            <>
                              <DropdownMenuSeparator />
                              {!isArchived && onArchiveClick && (
                                <DropdownMenuItem
                                  onClick={() => onArchiveClick(group)}
                                  className="text-destructive focus:text-destructive"
                                >
                                  <Archive className="mr-2 h-4 w-4" />
                                  Archive Group
                                </DropdownMenuItem>
                              )}
                              {onDeleteClick && (
                                <DropdownMenuItem
                                  onClick={() => onDeleteClick(group)}
                                  className="text-destructive focus:text-destructive"
                                >
                                  <Trash2 className="mr-2 h-4 w-4" />
                                  Delete Permanently
                                </DropdownMenuItem>
                              )}
                            </>
                          )}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </>
                );
              },
            },
          ]}
        />

        {/* Pagination Footer */}
        {total > 0 && (
          <div className="bg-muted/20 text-muted-foreground flex items-center justify-between border-t p-3 text-xs">
            <div>
              Showing {groups.length} of {total} groups
            </div>
            <div className="flex items-center gap-1">
              <Button
                variant="outline"
                size="sm"
                disabled={currentPage <= 1 || isLoading}
                onClick={() => onFiltersChange({ ...filters, page: currentPage - 1 })}
                className="h-8 rounded-lg px-2.5 text-xs"
              >
                Previous
              </Button>
              <span className="px-2">
                Page {currentPage} of {totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={currentPage >= totalPages || isLoading}
                onClick={() => onFiltersChange({ ...filters, page: currentPage + 1 })}
                className="h-8 rounded-lg px-2.5 text-xs"
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
