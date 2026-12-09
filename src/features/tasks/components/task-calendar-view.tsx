"use client";

import "temporal-polyfill/global";
import "@fullcalendar/react/skeleton.css";

import { useMemo, useState } from "react";
import Link from "next/link";
import FullCalendar from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/react/daygrid";
import interactionPlugin from "@fullcalendar/react/interaction";
import listPlugin from "@fullcalendar/react/list";
import timeGridPlugin from "@fullcalendar/react/timegrid";
import { AlertTriangleIcon, ListChecksIcon, PlusIcon } from "lucide-react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import type { TaskApi } from "../api";
import { TASK_PRIORITIES, TASK_PRIORITY_META, TASK_STATUS_META, TASK_STATUSES } from "../constants";
import { useTaskCalendar, useUpdateTaskSchedule } from "../queries";
import type { TaskCalendarEvent, TaskRecord } from "../schemas";
import { TaskDetailSheet } from "./task-detail-sheet";
import { TaskFormDialog, type AssigneeOption } from "./task-form-dialog";

interface TaskCalendarViewProps {
  taskApi: TaskApi;
  scopeId: string;
  listHref: string;
  assigneeOptions?: AssigneeOption[];
  canCreate?: boolean;
  canUpdate?: boolean;
  canDelete?: boolean;
  canAssign?: boolean;
  canComment?: boolean;
}

function subtractOneDayFromIsoDate(dateStr: string): string {
  const [y, m, d] = dateStr.slice(0, 10).split("-").map(Number);
  const dt = new Date(Date.UTC(y!, m! - 1, d! - 1));
  return dt.toISOString().slice(0, 10);
}

function getInitialRange() {
  const now = new Date();
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 7));
  return { start: start.toISOString(), end: end.toISOString() };
}

export function TaskCalendarView({
  taskApi,
  scopeId,
  listHref,
  assigneeOptions = [],
  canCreate = false,
  canUpdate = false,
  canDelete = false,
  canAssign = false,
  canComment = false,
}: TaskCalendarViewProps) {
  const [range, setRange] = useState(getInitialRange);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [priorityFilter, setPriorityFilter] = useState("ALL");

  const [formOpen, setFormOpen] = useState(false);
  const [defaultDate, setDefaultDate] = useState<string | null>(null);
  const [editingTask, setEditingTask] = useState<TaskRecord | null>(null);
  const [detailTaskId, setDetailTaskId] = useState<string | null>(null);

  const calendarQuery = useTaskCalendar(taskApi, scopeId, {
    start: range.start,
    end: range.end,
    status: statusFilter !== "ALL" ? statusFilter : undefined,
    priority: priorityFilter !== "ALL" ? priorityFilter : undefined,
  });

  const scheduleMutation = useUpdateTaskSchedule(taskApi, scopeId);

  const events = useMemo(
    () =>
      (calendarQuery.data?.events ?? []).map((ev) => ({
        ...ev,
        classNames: ev.extendedProps.isOverdue
          ? ["border-destructive", "bg-destructive/15", "text-destructive"]
          : [],
      })),
    [calendarQuery.data?.events],
  );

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
        // FullCalendar all-day end is exclusive: subtract 1 day for inclusive dueDate
        const inclusiveEnd = info.event.endStr
          ? subtractOneDayFromIsoDate(info.event.endStr)
          : startDate;
        const dueDate = inclusiveEnd >= startDate ? inclusiveEnd : startDate;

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

  return (
    <div className="space-y-4">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex flex-wrap items-center gap-2">
          <Select value={statusFilter} onValueChange={setStatusFilter}>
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

          <Select value={priorityFilter} onValueChange={setPriorityFilter}>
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
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" asChild className="gap-1.5">
            <Link href={listHref}>
              <ListChecksIcon className="size-4" />
              List View
            </Link>
          </Button>
          {canCreate ? (
            <Button
              type="button"
              onClick={() => {
                setEditingTask(null);
                setDefaultDate(new Date().toISOString().slice(0, 10));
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

      {calendarQuery.data?.truncated ? (
        <Alert>
          <AlertTriangleIcon className="size-4" />
          <AlertDescription className="text-xs">
            Showing the first 500 scheduled tasks in this range. Narrow your filters to see more.
          </AlertDescription>
        </Alert>
      ) : null}

      <div className="bg-card rounded-xl border p-4 shadow-xs">
        <FullCalendar
          plugins={[dayGridPlugin, timeGridPlugin, listPlugin, interactionPlugin]}
          initialView="dayGridMonth"
          headerToolbar={{
            left: "prev,next today",
            center: "title",
            right: "dayGridMonth,timeGridWeek,timeGridDay,listWeek",
          }}
          height="auto"
          editable={canUpdate}
          selectable={canCreate}
          dayMaxEvents={3}
          events={events}
          datesSet={(arg) => {
            setRange({
              start: arg.start.toISOString(),
              end: arg.end.toISOString(),
            });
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
            const priorityMeta = TASK_PRIORITY_META[ext.priority];
            return (
              <div className="flex w-full items-center gap-1.5 truncate px-1 py-0.5 text-xs">
                <span className="truncate font-medium">{arg.event.title}</span>
                {ext.isOverdue ? (
                  <Badge variant="destructive" className="px-1 py-0 text-[9px]">
                    Overdue
                  </Badge>
                ) : priorityMeta ? (
                  <span className="text-muted-foreground shrink-0 text-[10px]">
                    {priorityMeta.label}
                  </span>
                ) : null}
              </div>
            );
          }}
        />
      </div>

      <TaskFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        taskApi={taskApi}
        scopeId={scopeId}
        task={editingTask}
        defaultDate={defaultDate}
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
