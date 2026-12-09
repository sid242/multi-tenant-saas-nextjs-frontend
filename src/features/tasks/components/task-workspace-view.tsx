"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangleIcon,
  CalendarDaysIcon,
  CheckCircle2Icon,
  ClockIcon,
  CopyIcon,
  EyeIcon,
  ListChecksIcon,
  PlusIcon,
  SearchIcon,
  Trash2Icon,
} from "lucide-react";

import { EmptyState } from "@/components/molecules/empty-state";
import { ErrorState } from "@/components/molecules/error-state";
import { DataTable, type DataTableColumn } from "@/components/organisms/data-table";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDateOnly, formatDateTime, formatRelativeTime } from "@/lib/date";
import { useDebouncedValue } from "@/lib/hooks";

import type { TaskApi } from "../api";
import {
  TASK_PRIORITIES,
  TASK_PRIORITY_META,
  TASK_STATUS_META,
  TASK_STATUSES,
  type TaskStatus,
} from "../constants";
import {
  useDeleteTask,
  useDuplicateTask,
  useTasks,
  useTaskSummary,
  useUpdateTaskStatus,
} from "../queries";
import type { TaskListFilters, TaskRecord } from "../schemas";
import { TaskPriorityBadge, TaskStatusBadge } from "./task-badges";
import { TaskDetailSheet } from "./task-detail-sheet";
import { TaskFormDialog, type AssigneeOption } from "./task-form-dialog";

interface TaskWorkspaceViewProps {
  taskApi: TaskApi;
  scopeId: string;
  calendarHref: string;
  assigneeOptions?: AssigneeOption[];
  canCreate?: boolean;
  canUpdate?: boolean;
  canDelete?: boolean;
  canAssign?: boolean;
  canComment?: boolean;
}

export function TaskWorkspaceView({
  taskApi,
  scopeId,
  calendarHref,
  assigneeOptions = [],
  canCreate = false,
  canUpdate = false,
  canDelete = false,
  canAssign = false,
  canComment = false,
}: TaskWorkspaceViewProps) {
  const [searchInput, setSearchInput] = useState("");
  const debouncedSearch = useDebouncedValue(searchInput, 300);
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [priorityFilter, setPriorityFilter] = useState<string>("ALL");
  const [overdueOnly, setOverdueOnly] = useState(false);
  const [dueTodayOnly, setDueTodayOnly] = useState(false);
  const [page, setPage] = useState(1);

  const [formOpen, setFormOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskRecord | null>(null);
  const [detailTaskId, setDetailTaskId] = useState<string | null>(null);

  const todayStr = new Date().toISOString().slice(0, 10);

  const filters: TaskListFilters = useMemo(
    () => ({
      search: debouncedSearch.trim() || undefined,
      status: statusFilter !== "ALL" ? statusFilter : undefined,
      priority: priorityFilter !== "ALL" ? priorityFilter : undefined,
      overdue: overdueOnly || undefined,
      dueFrom: dueTodayOnly ? todayStr : undefined,
      dueTo: dueTodayOnly ? todayStr : undefined,
      page,
      limit: 20,
    }),
    [debouncedSearch, statusFilter, priorityFilter, overdueOnly, dueTodayOnly, todayStr, page],
  );

  const summaryQuery = useTaskSummary(taskApi, scopeId);
  const tasksQuery = useTasks(taskApi, scopeId, filters);
  const statusMutation = useUpdateTaskStatus(taskApi, scopeId);
  const duplicateMutation = useDuplicateTask(taskApi, scopeId);
  const deleteMutation = useDeleteTask(taskApi, scopeId);

  const applyQuickFilter = (preset: "all" | "today" | "overdue" | "in_progress" | "completed") => {
    setPage(1);
    setOverdueOnly(preset === "overdue");
    setDueTodayOnly(preset === "today");
    setStatusFilter(
      preset === "in_progress" ? "IN_PROGRESS" : preset === "completed" ? "COMPLETED" : "ALL",
    );
  };

  const columns: DataTableColumn<TaskRecord>[] = [
    {
      id: "done",
      heading: "",
      cell: (row) => (
        <Checkbox
          checked={row.status === "COMPLETED"}
          disabled={!canUpdate || statusMutation.isPending}
          aria-label={`Toggle completion for ${row.title}`}
          onCheckedChange={(checked) => {
            const nextStatus: TaskStatus = checked ? "COMPLETED" : "TODO";
            void statusMutation.mutateAsync({
              taskId: row.id,
              status: nextStatus,
              version: row.version,
            });
          }}
        />
      ),
    },
    {
      id: "title",
      heading: "Task",
      cell: (row) => (
        <button
          type="button"
          onClick={() => setDetailTaskId(row.id)}
          className="text-left hover:underline"
        >
          <p
            className={`font-medium ${
              row.status === "COMPLETED" ? "text-muted-foreground line-through" : ""
            }`}
          >
            {row.title}
          </p>
        </button>
      ),
    },
    {
      id: "status",
      heading: "Status",
      cell: (row) => <TaskStatusBadge status={row.status} />,
    },
    {
      id: "priority",
      heading: "Priority",
      cell: (row) => <TaskPriorityBadge priority={row.priority} />,
    },
    {
      id: "assignees",
      heading: "Assignees",
      cell: (row) => {
        if (!row.assignees?.length) {
          return <span className="text-muted-foreground text-xs">Unassigned</span>;
        }
        return (
          <span className="text-xs">
            {row.assignees.map((a) => a.name || a.email || "Member").join(", ")}
          </span>
        );
      },
    },
    {
      id: "due",
      heading: "Due / Schedule",
      cell: (row) => {
        if (row.isAllDay) {
          return (
            <span className="text-xs">
              {row.dueDate
                ? formatDateOnly(row.dueDate)
                : row.startDate
                  ? formatDateOnly(row.startDate)
                  : "—"}
            </span>
          );
        }
        return <span className="text-xs">{row.startsAt ? formatDateTime(row.startsAt) : "—"}</span>;
      },
    },
    {
      id: "updatedAt",
      heading: "Updated",
      cell: (row) => (
        <span className="text-muted-foreground text-xs">{formatRelativeTime(row.updatedAt)}</span>
      ),
    },
    {
      id: "actions",
      heading: "",
      cell: (row) => (
        <div className="flex items-center justify-end gap-1">
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="View task"
            onClick={() => setDetailTaskId(row.id)}
          >
            <EyeIcon className="size-4" />
          </Button>
          {canCreate ? (
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label="Duplicate task"
              onClick={() => void duplicateMutation.mutateAsync(row.id)}
            >
              <CopyIcon className="size-4" />
            </Button>
          ) : null}
          {canDelete ? (
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label="Delete task"
              className="text-destructive hover:text-destructive"
              onClick={() => void deleteMutation.mutateAsync(row.id)}
            >
              <Trash2Icon className="size-4" />
            </Button>
          ) : null}
        </div>
      ),
    },
  ];

  const summary = summaryQuery.data;

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <Card
          className="hover:border-primary/50 cursor-pointer transition-colors"
          onClick={() => applyQuickFilter("all")}
        >
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-muted-foreground text-xs font-medium">
              Active Tasks
            </CardTitle>
            <ListChecksIcon className="text-primary size-4" />
          </CardHeader>
          <CardContent>
            {summaryQuery.isLoading ? (
              <Skeleton className="h-7 w-12" />
            ) : (
              <div className="text-2xl font-bold">{summary?.totalActive ?? 0}</div>
            )}
          </CardContent>
        </Card>

        <Card
          className="hover:border-primary/50 cursor-pointer transition-colors"
          onClick={() => applyQuickFilter("today")}
        >
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-muted-foreground text-xs font-medium">Due Today</CardTitle>
            <CalendarDaysIcon className="text-info size-4" />
          </CardHeader>
          <CardContent>
            {summaryQuery.isLoading ? (
              <Skeleton className="h-7 w-12" />
            ) : (
              <div className="text-2xl font-bold">{summary?.dueToday ?? 0}</div>
            )}
          </CardContent>
        </Card>

        <Card
          className="hover:border-destructive/50 cursor-pointer transition-colors"
          onClick={() => applyQuickFilter("overdue")}
        >
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-muted-foreground text-xs font-medium">Overdue</CardTitle>
            <AlertTriangleIcon className="text-destructive size-4" />
          </CardHeader>
          <CardContent>
            {summaryQuery.isLoading ? (
              <Skeleton className="h-7 w-12" />
            ) : (
              <div className="text-destructive text-2xl font-bold">{summary?.overdue ?? 0}</div>
            )}
          </CardContent>
        </Card>

        <Card
          className="hover:border-primary/50 cursor-pointer transition-colors"
          onClick={() => applyQuickFilter("in_progress")}
        >
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-muted-foreground text-xs font-medium">In Progress</CardTitle>
            <ClockIcon className="text-warning size-4" />
          </CardHeader>
          <CardContent>
            {summaryQuery.isLoading ? (
              <Skeleton className="h-7 w-12" />
            ) : (
              <div className="text-2xl font-bold">{summary?.inProgress ?? 0}</div>
            )}
          </CardContent>
        </Card>

        <Card
          className="hover:border-primary/50 cursor-pointer transition-colors"
          onClick={() => applyQuickFilter("completed")}
        >
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-muted-foreground text-xs font-medium">
              Completed (7d)
            </CardTitle>
            <CheckCircle2Icon className="text-success size-4" />
          </CardHeader>
          <CardContent>
            {summaryQuery.isLoading ? (
              <Skeleton className="h-7 w-12" />
            ) : (
              <div className="text-2xl font-bold">{summary?.completedThisWeek ?? 0}</div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Toolbar & Filters */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex flex-1 flex-wrap items-center gap-2">
          <div className="relative min-w-52 flex-1 sm:max-w-xs">
            <SearchIcon className="text-muted-foreground absolute top-2.5 left-2.5 size-4" />
            <Input
              placeholder="Search tasks…"
              value={searchInput}
              onChange={(e) => {
                setSearchInput(e.target.value);
                setPage(1);
              }}
              className="pl-8"
            />
          </div>

          <Select
            value={statusFilter}
            onValueChange={(val) => {
              setStatusFilter(val);
              setPage(1);
            }}
          >
            <SelectTrigger className="w-36">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Statuses</SelectItem>
              {TASK_STATUSES.map((s) => (
                <SelectItem key={s} value={s}>
                  {TASK_STATUS_META[s].label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={priorityFilter}
            onValueChange={(val) => {
              setPriorityFilter(val);
              setPage(1);
            }}
          >
            <SelectTrigger className="w-36">
              <SelectValue placeholder="Priority" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Priorities</SelectItem>
              {TASK_PRIORITIES.map((p) => (
                <SelectItem key={p} value={p}>
                  {TASK_PRIORITY_META[p].label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {(overdueOnly || dueTodayOnly) && (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => applyQuickFilter("all")}
            >
              Clear quick filter
            </Button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" asChild className="gap-1.5">
            <Link href={calendarHref}>
              <CalendarDaysIcon className="size-4" />
              Calendar View
            </Link>
          </Button>
          {canCreate ? (
            <Button
              type="button"
              onClick={() => {
                setEditingTask(null);
                setFormOpen(true);
              }}
              className="gap-1.5"
            >
              <PlusIcon className="size-4" />
              New Task
            </Button>
          ) : null}
        </div>
      </div>

      {/* Task Table */}
      {tasksQuery.isError ? (
        <ErrorState
          message="Unable to load tasks. Please try again."
          onRetry={() => void tasksQuery.refetch()}
        />
      ) : (
        <DataTable<TaskRecord>
          label="Tasks"
          tableId={`${taskApi.scope}-tasks`}
          rows={tasksQuery.data?.items ?? []}
          columns={columns}
          loading={tasksQuery.isLoading}
          getRowId={(r) => r.id}
          emptyState={
            <EmptyState
              icon={<ListChecksIcon className="size-8" />}
              title="No tasks found"
              description="Create your first task or adjust your active filters."
            />
          }
          pagination={
            tasksQuery.data?.meta
              ? {
                  currentPage: tasksQuery.data.meta.page,
                  totalPages: tasksQuery.data.meta.totalPages,
                  totalItems: tasksQuery.data.meta.total,
                  pageSize: tasksQuery.data.meta.limit,
                  onPageChange: setPage,
                }
              : undefined
          }
        />
      )}

      <TaskFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        taskApi={taskApi}
        scopeId={scopeId}
        task={editingTask}
        assigneeOptions={assigneeOptions}
        canAssign={canAssign}
      />

      <TaskDetailSheet
        taskId={detailTaskId}
        open={Boolean(detailTaskId)}
        onOpenChange={(open) => {
          if (!open) setDetailTaskId(null);
        }}
        taskApi={taskApi}
        scopeId={scopeId}
        onEdit={(task) => {
          setDetailTaskId(null);
          setEditingTask(task);
          setFormOpen(true);
        }}
        assigneeOptions={assigneeOptions}
        canUpdate={canUpdate}
        canDelete={canDelete}
        canAssign={canAssign}
        canComment={canComment}
      />
    </div>
  );
}
