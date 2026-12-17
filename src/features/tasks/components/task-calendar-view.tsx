"use client";

import "temporal-polyfill/global";
import "@fullcalendar/react/skeleton.css";
import "@fullcalendar/react/themes/classic/theme.css";
import "./task-calendar-styles.css";

import { Suspense, useMemo, useRef, useState, type ComponentRef } from "react";
import Link from "next/link";
import FullCalendar from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/react/daygrid";
import interactionPlugin from "@fullcalendar/react/interaction";
import listPlugin from "@fullcalendar/react/list";
import classicTheme from "@fullcalendar/react/themes/classic";
import timeGridPlugin from "@fullcalendar/react/timegrid";
import {
  AlertTriangleIcon,
  CalendarIcon,
  CheckCircle2Icon,
  ChevronLeftIcon,
  ChevronRightIcon,
  CircleDotIcon,
  ClockIcon,
  ListChecksIcon,
  PlusIcon,
  SlidersHorizontalIcon,
  SquarePenIcon,
} from "lucide-react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DatePicker } from "@/components/ui/date-picker";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDate } from "@/lib/format";
import { useSearchQueryParams } from "@/lib/hooks";
import { cn } from "@/lib/utils";

import type { TaskApi } from "../api";
import {
  TASK_PRIORITIES,
  TASK_PRIORITY_META,
  TASK_STATUS_META,
  type TaskStatus,
} from "../constants";
import { useTaskCalendar, useUpdateTaskSchedule } from "../queries";
import type { TaskCalendarEvent, TaskRecord } from "../schemas";
import { TaskDetailSheet } from "./task-detail-sheet";
import { TaskFormDialog, type AssigneeOption, type DepartmentOption } from "./task-form-dialog";
import { TaskMiniCalendar } from "./task-mini-calendar";

interface TaskCalendarViewProps {
  taskApi: TaskApi;
  scopeId: string;
  listHref: string;
  assigneeOptions?: AssigneeOption[];
  departmentOptions?: DepartmentOption[];
  canCreate?: boolean;
  canUpdate?: boolean;
  canDelete?: boolean;
  canAssign?: boolean;
  canComment?: boolean;
}

type CalendarViewType = "dayGridMonth" | "timeGridWeek" | "timeGridDay" | "listWeek";

const QUICK_STATUS_TABS: Array<{
  value: string;
  label: string;
  icon?: typeof ClockIcon;
}> = [
  { value: "ALL", label: "All" },
  { value: "TODO", label: "Todo", icon: CircleDotIcon },
  { value: "IN_PROGRESS", label: "In Progress", icon: ClockIcon },
  { value: "BLOCKED", label: "Blocked", icon: AlertTriangleIcon },
  { value: "COMPLETED", label: "Completed", icon: CheckCircle2Icon },
];

const STATUS_LEGEND = [
  { label: "Todo", dotClass: "bg-info" },
  { label: "In Progress", dotClass: "bg-warning" },
  { label: "Blocked", dotClass: "bg-destructive" },
  { label: "Overdue", dotClass: "bg-destructive/75" },
  { label: "Completed", dotClass: "bg-success" },
  { label: "Cancelled", dotClass: "bg-muted-foreground" },
] as const;

const VIEW_LABELS: Record<CalendarViewType, string> = {
  dayGridMonth: "Month",
  timeGridWeek: "Week",
  timeGridDay: "Day",
  listWeek: "List",
};

function subtractOneDayFromIsoDate(dateStr: string): string {
  const [y, m, d] = dateStr.slice(0, 10).split("-").map(Number);
  const dt = new Date(Date.UTC(y!, m! - 1, d! - 1));
  return dt.toISOString().slice(0, 10);
}

function addDaysToIsoDate(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.slice(0, 10).split("-").map(Number);
  const dt = new Date(Date.UTC(y!, m! - 1, d! + days));
  return dt.toISOString().slice(0, 10);
}

function diffIsoDays(startStr: string, endExclusiveStr: string): number {
  const startMs = Date.parse(`${startStr.slice(0, 10)}T00:00:00Z`);
  const endMs = Date.parse(`${endExclusiveStr.slice(0, 10)}T00:00:00Z`);
  const days = Math.round((endMs - startMs) / 86_400_000);
  return Math.max(1, days);
}

function getInitialRange() {
  const now = new Date();
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 7));
  return { start: start.toISOString(), end: end.toISOString() };
}

function getEventPillClasses(status: TaskStatus, isOverdue: boolean): string {
  if (isOverdue) {
    return "border-destructive/60 bg-destructive text-destructive-foreground";
  }
  switch (status) {
    case "COMPLETED":
      return "border-success/40 bg-success/15 text-success";
    case "IN_PROGRESS":
      return "border-warning/40 bg-warning/15 text-warning";
    case "BLOCKED":
      return "border-destructive/40 bg-destructive/15 text-destructive";
    case "CANCELLED":
      return "border-border bg-muted text-muted-foreground line-through";
    default:
      return "border-info/40 bg-info/15 text-info";
  }
}

export function TaskCalendarView(props: TaskCalendarViewProps) {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
      <TaskCalendarViewInner {...props} />
    </Suspense>
  );
}

function TaskCalendarViewInner({
  taskApi,
  scopeId,
  listHref,
  assigneeOptions = [],
  departmentOptions = [],
  canCreate = false,
  canUpdate = false,
  canDelete = false,
  canAssign = false,
  canComment = false,
}: TaskCalendarViewProps) {
  const calendarRef = useRef<ComponentRef<typeof FullCalendar> | null>(null);
  const { get, setParams } = useSearchQueryParams();

  const rawView = get("view") as CalendarViewType | null;
  const currentView: CalendarViewType =
    rawView && rawView in VIEW_LABELS ? rawView : "dayGridMonth";
  const statusFilter = get("status") ?? "ALL";
  const priorityFilter = get("priority") ?? "ALL";
  const departmentFilter = get("departmentId") ?? "ALL";
  const assigneeFilter = get("assigneeId") ?? "ALL";
  const startDateFilter = get("startDate") ?? "";
  const endDateFilter = get("endDate") ?? "";

  const [range, setRange] = useState(getInitialRange);
  const [currentTitle, setCurrentTitle] = useState(() => formatDate(new Date(), "MMMM YYYY"));
  const [miniMonth, setMiniMonth] = useState(() =>
    startDateFilter ? new Date(`${startDateFilter}T00:00:00`) : new Date(),
  );
  const [selectedDate, setSelectedDate] = useState<string | null>(startDateFilter || null);

  const [formOpen, setFormOpen] = useState(false);
  const [defaultDate, setDefaultDate] = useState<string | null>(null);
  const [editingTask, setEditingTask] = useState<TaskRecord | null>(null);
  const [detailTaskId, setDetailTaskId] = useState<string | null>(null);
  const [dayTasksModal, setDayTasksModal] = useState<{
    dateLabel: string;
    tasks: Array<{ id: string; title: string; status: TaskStatus; isOverdue: boolean }>;
  } | null>(null);

  const queryRange = useMemo(() => {
    const start = startDateFilter
      ? new Date(`${startDateFilter}T00:00:00.000Z`).toISOString()
      : range.start;
    const end = endDateFilter
      ? new Date(`${endDateFilter}T23:59:59.999Z`).toISOString()
      : range.end;
    if (new Date(end).getTime() < new Date(start).getTime()) {
      return range;
    }
    return { start, end };
  }, [startDateFilter, endDateFilter, range]);

  const calendarQuery = useTaskCalendar(taskApi, scopeId, {
    start: queryRange.start,
    end: queryRange.end,
    status: statusFilter !== "ALL" ? statusFilter : undefined,
    priority: priorityFilter !== "ALL" ? priorityFilter : undefined,
    departmentId: departmentFilter !== "ALL" ? departmentFilter : undefined,
    assigneeId: assigneeFilter !== "ALL" ? assigneeFilter : undefined,
  });

  const scheduleMutation = useUpdateTaskSchedule(taskApi, scopeId);

  const events = useMemo(
    () =>
      (calendarQuery.data?.events ?? [])
        .filter((ev) => {
          const evStart = ev.start.slice(0, 10);
          const evEnd = ev.allDay && ev.end ? subtractOneDayFromIsoDate(ev.end) : evStart;
          if (startDateFilter && evEnd < startDateFilter) return false;
          if (endDateFilter && evStart > endDateFilter) return false;
          return true;
        })
        .map((ev) => {
          const spanDays = ev.allDay && ev.end ? diffIsoDays(ev.start, ev.end) : 1;
          return {
            ...ev,
            // Render all-day tasks inside their start-date cell only (no multi-column bar spanning)
            end: ev.allDay ? undefined : ev.end,
            backgroundColor: "transparent",
            borderColor: "transparent",
            extendedProps: {
              ...ev.extendedProps,
              spanDays,
              originalEnd: ev.end,
            },
          };
        }),
    [calendarQuery.data?.events, startDateFilter, endDateFilter],
  );

  const activeExtraFilters =
    (priorityFilter !== "ALL" ? 1 : 0) +
    (departmentFilter !== "ALL" ? 1 : 0) +
    (assigneeFilter !== "ALL" ? 1 : 0) +
    (startDateFilter ? 1 : 0) +
    (endDateFilter ? 1 : 0);

  const todayNumber = String(new Date().getDate()).padStart(2, "0");

  const handleEventDropOrResize = async (info: {
    event: {
      id: string;
      allDay: boolean;
      start: Date | null;
      end: Date | null;
      startStr: string;
      endStr: string;
      extendedProps: Record<string, unknown>;
    };
    revert: () => void;
  }) => {
    if (!canUpdate) {
      info.revert();
      return;
    }

    const version = Number(info.event.extendedProps.version ?? 1);
    try {
      if (info.event.allDay) {
        const startDate = info.event.startStr.slice(0, 10);
        const spanDays = Number(info.event.extendedProps.spanDays ?? 1);
        const dueDate = info.event.endStr
          ? subtractOneDayFromIsoDate(info.event.endStr)
          : addDaysToIsoDate(startDate, Math.max(0, spanDays - 1));

        await scheduleMutation.mutateAsync({
          taskId: info.event.id,
          input: { isAllDay: true, startDate, dueDate, version },
        });
      } else if (info.event.start) {
        await scheduleMutation.mutateAsync({
          taskId: info.event.id,
          input: {
            isAllDay: false,
            startsAt: info.event.start.toISOString(),
            endsAt: info.event.end ? info.event.end.toISOString() : null,
            timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
            version,
          },
        });
      }
    } catch {
      info.revert();
    }
  };

  const handleViewChange = (view: CalendarViewType) => {
    setParams({ view: view === "dayGridMonth" ? null : view });
    calendarRef.current?.getApi().changeView(view);
  };

  const handleToday = () => {
    const now = new Date();
    setMiniMonth(now);
    setSelectedDate(now.toISOString().slice(0, 10));
    calendarRef.current?.getApi().today();
  };

  return (
    <div className="space-y-4">
      {/* Top Action & Filter Toolbar */}
      <div className="flex flex-col justify-between gap-3 xl:flex-row xl:items-center">
        {/* Left quick-status strip */}
        <div className="flex flex-wrap items-center gap-1 text-xs">
          {QUICK_STATUS_TABS.map((tab, idx) => {
            const Icon = tab.icon;
            const active = statusFilter === tab.value;
            return (
              <div key={tab.value} className="flex items-center">
                {idx === 1 ? <span className="bg-border mx-1.5 h-4 w-px" /> : null}
                <button
                  type="button"
                  onClick={() => setParams({ status: tab.value === "ALL" ? null : tab.value })}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 font-medium transition-colors",
                    active
                      ? "bg-primary/10 text-primary"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground",
                  )}
                >
                  {Icon ? <Icon className="size-3.5" /> : null}
                  <span>{tab.label}</span>
                </button>
              </div>
            );
          })}
        </div>

        {/* Right navigation, view switcher, filters & actions */}
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="outline" size="sm" onClick={handleToday}>
            Today
          </Button>

          <Select
            value={currentView}
            onValueChange={(val) => handleViewChange(val as CalendarViewType)}
          >
            <SelectTrigger className="h-8 w-28 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {(Object.keys(VIEW_LABELS) as CalendarViewType[]).map((viewKey) => (
                <SelectItem key={viewKey} value={viewKey} className="text-xs">
                  {VIEW_LABELS[viewKey]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <div className="bg-card inline-flex h-8 items-center rounded-md border">
            <button
              type="button"
              aria-label="Previous period"
              onClick={() => calendarRef.current?.getApi().prev()}
              className="text-muted-foreground hover:bg-muted hover:text-foreground flex h-full items-center px-2 transition-colors"
            >
              <ChevronLeftIcon className="size-4" />
            </button>
            <span className="min-w-28 px-2 text-center text-xs font-semibold">{currentTitle}</span>
            <button
              type="button"
              aria-label="Next period"
              onClick={() => calendarRef.current?.getApi().next()}
              className="text-muted-foreground hover:bg-muted hover:text-foreground flex h-full items-center px-2 transition-colors"
            >
              <ChevronRightIcon className="size-4" />
            </button>
          </div>

          <Popover>
            <PopoverTrigger asChild>
              <Button type="button" variant="outline" size="sm" className="gap-1.5">
                <SlidersHorizontalIcon className="size-3.5" />
                <span>Filter</span>
                {activeExtraFilters > 0 ? (
                  <Badge variant="secondary" className="ml-0.5 px-1.5 py-0 text-[10px]">
                    {activeExtraFilters}
                  </Badge>
                ) : null}
              </Button>
            </PopoverTrigger>
            <PopoverContent align="end" className="w-64 space-y-3 p-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold">Calendar Filters</span>
                {activeExtraFilters > 0 || statusFilter !== "ALL" ? (
                  <button
                    type="button"
                    onClick={() => {
                      setParams({
                        status: null,
                        priority: null,
                        departmentId: null,
                        assigneeId: null,
                        startDate: null,
                        endDate: null,
                      });
                    }}
                    className="text-primary text-xs hover:underline"
                  >
                    Reset
                  </button>
                ) : null}
              </div>

              <div className="grid grid-cols-1 gap-2">
                <div className="space-y-1">
                  <label className="text-muted-foreground text-[11px] font-medium">
                    Start Date
                  </label>
                  <DatePicker
                    value={startDateFilter}
                    ariaLabel="Filter start date"
                    onChange={(next) => {
                      setParams({ startDate: next || null });
                      if (next) {
                        calendarRef.current?.getApi().gotoDate(next);
                        setSelectedDate(next);
                      }
                    }}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-muted-foreground text-[11px] font-medium">End Date</label>
                  <DatePicker
                    value={endDateFilter}
                    min={startDateFilter || undefined}
                    ariaLabel="Filter end date"
                    onChange={(next) => setParams({ endDate: next || null })}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-muted-foreground text-[11px] font-medium">Priority</label>
                <Select
                  value={priorityFilter}
                  onValueChange={(val) => setParams({ priority: val === "ALL" ? null : val })}
                >
                  <SelectTrigger className="h-8 text-xs">
                    <SelectValue placeholder="All Priorities" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL" className="text-xs">
                      All Priorities
                    </SelectItem>
                    {TASK_PRIORITIES.map((p) => (
                      <SelectItem key={p} value={p} className="text-xs">
                        {TASK_PRIORITY_META[p].label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {taskApi.scope === "tenant" && departmentOptions.length > 0 ? (
                <div className="space-y-1.5">
                  <label className="text-muted-foreground text-[11px] font-medium">
                    Department
                  </label>
                  <Select
                    value={departmentFilter}
                    onValueChange={(val) => setParams({ departmentId: val === "ALL" ? null : val })}
                  >
                    <SelectTrigger className="h-8 text-xs">
                      <SelectValue placeholder="All Departments" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ALL" className="text-xs">
                        All Departments
                      </SelectItem>
                      {departmentOptions.map((dept) => (
                        <SelectItem key={dept.id} value={dept.id} className="text-xs">
                          {dept.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              ) : null}

              {assigneeOptions.length > 0 ? (
                <div className="space-y-1.5">
                  <label className="text-muted-foreground text-[11px] font-medium">Assignee</label>
                  <Select
                    value={assigneeFilter}
                    onValueChange={(val) => setParams({ assigneeId: val === "ALL" ? null : val })}
                  >
                    <SelectTrigger className="h-8 text-xs">
                      <SelectValue placeholder="All Assignees" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ALL" className="text-xs">
                        All Assignees
                      </SelectItem>
                      {assigneeOptions.map((opt) => (
                        <SelectItem key={opt.id} value={opt.id} className="text-xs">
                          {opt.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              ) : null}
            </PopoverContent>
          </Popover>

          <div className="inline-flex items-center rounded-md border p-0.5">
            <Button
              type="button"
              variant="secondary"
              size="icon"
              aria-label="Calendar view"
              className="size-7"
            >
              <CalendarIcon className="size-3.5" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              asChild
              title="Table view"
              aria-label="Table view"
              className="size-7"
            >
              <Link href={listHref}>
                <ListChecksIcon className="size-3.5" />
              </Link>
            </Button>
          </div>

          {canCreate ? (
            <Button
              type="button"
              size="sm"
              onClick={() => {
                setEditingTask(null);
                setDefaultDate(new Date().toISOString().slice(0, 10));
                setFormOpen(true);
              }}
              className="gap-1.5"
            >
              <PlusIcon className="size-4" />
              Task
            </Button>
          ) : null}
        </div>
      </div>

      {calendarQuery.isError ? (
        <Alert variant="destructive">
          <AlertTriangleIcon className="size-4" />
          <AlertDescription className="text-xs">
            Unable to load calendar tasks. Please refresh or check your permissions.
          </AlertDescription>
        </Alert>
      ) : null}

      {calendarQuery.data?.truncated ? (
        <Alert>
          <AlertTriangleIcon className="size-4" />
          <AlertDescription className="text-xs">
            Showing the first 500 scheduled tasks in this range. Narrow your filters to see more.
          </AlertDescription>
        </Alert>
      ) : null}

      {/* Two-Column Calendar Layout */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[16.5rem_1fr]">
        {/* Left Sidebar: Mini Calendar + Status Indicators */}
        <aside className="bg-card hidden h-fit flex-col gap-4 rounded-xl border p-4 shadow-xs lg:flex">
          <TaskMiniCalendar
            monthDate={miniMonth}
            selectedDate={selectedDate}
            onMonthChange={setMiniMonth}
            onSelectDate={(isoDate) => {
              setSelectedDate(isoDate);
              calendarRef.current?.getApi().gotoDate(isoDate);
            }}
          />

          <div className="border-t pt-3">
            <h3 className="mb-2.5 text-xs font-semibold">Status Indicators</h3>
            <div className="space-y-1.5 text-xs">
              {STATUS_LEGEND.map((item) => (
                <div key={item.label} className="flex items-center gap-2.5">
                  <span className={cn("size-2.5 shrink-0 rounded-full", item.dotClass)} />
                  <span className="text-muted-foreground">{item.label}</span>
                </div>
              ))}
            </div>

            <div className="mt-3 flex items-center gap-2.5 border-t pt-2.5 text-xs">
              <span className="bg-primary text-primary-foreground flex size-6 items-center justify-center rounded-full text-[11px] font-semibold">
                {todayNumber}
              </span>
              <span className="text-muted-foreground">Today&apos;s date</span>
            </div>
          </div>
        </aside>

        {/* Main FullCalendar Surface */}
        <div className="task-fc-shell bg-card rounded-xl border shadow-xs">
          <FullCalendar
            ref={calendarRef}
            plugins={[classicTheme, dayGridPlugin, timeGridPlugin, listPlugin, interactionPlugin]}
            initialView={currentView}
            initialDate={startDateFilter || undefined}
            headerToolbar={false}
            height="auto"
            eventDisplay="block"
            editable={canUpdate}
            selectable={canCreate}
            dayMaxEvents={2}
            moreLinkClick={(arg) => {
              const dateLabel = arg.date.toLocaleDateString(undefined, {
                weekday: "long",
                month: "short",
                day: "numeric",
                year: "numeric",
              });
              setDayTasksModal({
                dateLabel,
                tasks: arg.allSegs.map((seg) => {
                  const ext = seg.event.extendedProps as TaskCalendarEvent["extendedProps"];
                  return {
                    id: seg.event.id,
                    title: seg.event.title,
                    status: ext.status,
                    isOverdue: Boolean(ext.isOverdue),
                  };
                }),
              });
              return "none";
            }}
            moreLinkContent={(arg) => (
              <span className="bg-muted text-foreground hover:bg-accent inline-flex items-center rounded px-1.5 py-0.5 text-[11px] font-semibold">
                +{arg.num} more
              </span>
            )}
            events={events}
            datesSet={(arg) => {
              setCurrentTitle(arg.view.title);
              setMiniMonth(arg.view.currentStart);
              if (
                (arg.view.type === "dayGridMonth" ||
                  arg.view.type === "timeGridWeek" ||
                  arg.view.type === "listWeek") &&
                arg.view.type !== currentView
              ) {
                setParams({ view: arg.view.type === "dayGridMonth" ? null : arg.view.type });
              }
              setRange({
                start: arg.start.toISOString(),
                end: arg.end.toISOString(),
              });
            }}
            dayCellTopContent={(arg) => {
              const label = String(arg.date.getDate()).padStart(2, "0");
              if (arg.isToday) {
                return (
                  <span className="bg-primary text-primary-foreground flex size-6 items-center justify-center rounded-full text-xs font-semibold">
                    {label}
                  </span>
                );
              }
              return <span>{label}</span>;
            }}
            dateClick={(arg) => {
              if (!canCreate) return;
              setEditingTask(null);
              setDefaultDate(arg.dateStr.slice(0, 10));
              setFormOpen(true);
            }}
            eventClick={(arg) => {
              setDetailTaskId(arg.event.id);
            }}
            eventDrop={(arg) => void handleEventDropOrResize(arg)}
            eventResize={(arg) => void handleEventDropOrResize(arg)}
            eventContent={(arg) => {
              const ext = arg.event.extendedProps as TaskCalendarEvent["extendedProps"];
              const statusMeta = TASK_STATUS_META[ext.status];
              return (
                <div
                  title={`${arg.event.title}${statusMeta ? ` (${statusMeta.label})` : ""}`}
                  className={cn(
                    "flex w-full min-w-0 items-center justify-between gap-1.5 overflow-hidden rounded-md border px-2 py-1 text-xs font-medium",
                    getEventPillClasses(ext.status, Boolean(ext.isOverdue)),
                  )}
                >
                  <span className="min-w-0 flex-1 truncate">{arg.event.title}</span>
                  <SquarePenIcon className="size-3 shrink-0 opacity-80" />
                </div>
              );
            }}
          />
        </div>
      </div>

      <TaskFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        taskApi={taskApi}
        scopeId={scopeId}
        task={editingTask}
        defaultDate={defaultDate}
        assigneeOptions={assigneeOptions}
        departmentOptions={departmentOptions}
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

      <Dialog
        open={Boolean(dayTasksModal)}
        onOpenChange={(open) => {
          if (!open) setDayTasksModal(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{dayTasksModal?.dateLabel}</DialogTitle>
          </DialogHeader>
          <div className="max-h-80 space-y-2 overflow-y-auto pt-1">
            {dayTasksModal?.tasks.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setDayTasksModal(null);
                  setDetailTaskId(t.id);
                }}
                className={cn(
                  "flex w-full items-center justify-between gap-2 rounded-md border px-3 py-2 text-left text-xs font-medium transition-opacity hover:opacity-90",
                  getEventPillClasses(t.status, t.isOverdue),
                )}
              >
                <span className="min-w-0 flex-1 truncate">{t.title}</span>
                <SquarePenIcon className="size-3.5 shrink-0 opacity-80" />
              </button>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
