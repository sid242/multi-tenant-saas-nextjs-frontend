"use client";

import { useState } from "react";
import {
  CalendarIcon,
  ClockIcon,
  CopyIcon,
  Edit3Icon,
  HistoryIcon,
  MessageSquareIcon,
  SendIcon,
  Trash2Icon,
  UserPlusIcon,
  XIcon,
} from "lucide-react";

import { useConfirmation } from "@/components/molecules/confirmation";
import { RichTextPreview } from "@/components/molecules/forms/rich-text-editor";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { formatDateOnly, formatDateTime, formatRelativeTime } from "@/lib/date";

import type { TaskApi } from "../api";
import {
  TASK_STATUS_META,
  TASK_STATUSES,
  TASK_VISIBILITY_LABELS,
  type TaskStatus,
  type TaskVisibility,
} from "../constants";
import {
  useAddTaskComment,
  useAssignTask,
  useDeleteTask,
  useDeleteTaskComment,
  useDuplicateTask,
  useTask,
  useTaskActivity,
  useTaskComments,
  useUnassignTask,
  useUpdateTaskStatus,
} from "../queries";
import type { TaskRecord } from "../schemas";
import { TaskPriorityBadge, TaskStatusBadge } from "./task-badges";
import {
  TaskAttachmentsSection,
  TaskChecklistSection,
  TaskLabelsSection,
  TaskRemindersSection,
  TaskWatchersSection,
} from "./task-detail-v11-sections";
import type { AssigneeOption } from "./task-form-dialog";

interface TaskDetailSheetProps {
  taskId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  taskApi: TaskApi;
  scopeId: string;
  onEdit: (task: TaskRecord) => void;
  assigneeOptions?: AssigneeOption[];
  canUpdate?: boolean;
  canDelete?: boolean;
  canAssign?: boolean;
  canComment?: boolean;
}

export function TaskDetailSheet({
  taskId,
  open,
  onOpenChange,
  taskApi,
  scopeId,
  onEdit,
  assigneeOptions = [],
  canUpdate = false,
  canDelete = false,
  canAssign = false,
  canComment = false,
}: TaskDetailSheetProps) {
  const [commentBody, setCommentBody] = useState("");
  const [selectedMemberId, setSelectedMemberId] = useState("");

  const { data: task, isLoading, isError } = useTask(taskApi, scopeId, open ? taskId : null);
  const { data: comments = [], isLoading: commentsLoading } = useTaskComments(
    taskApi,
    scopeId,
    open ? taskId : null,
  );
  const { data: activity = [], isLoading: activityLoading } = useTaskActivity(
    taskApi,
    scopeId,
    open ? taskId : null,
  );

  const statusMutation = useUpdateTaskStatus(taskApi, scopeId);
  const deleteMutation = useDeleteTask(taskApi, scopeId);
  const { confirm, confirmationDialog } = useConfirmation();
  const duplicateMutation = useDuplicateTask(taskApi, scopeId);
  const assignMutation = useAssignTask(taskApi, scopeId);
  const unassignMutation = useUnassignTask(taskApi, scopeId);
  const addCommentMutation = useAddTaskComment(taskApi, scopeId);
  const deleteCommentMutation = useDeleteTaskComment(taskApi, scopeId);

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!task || !commentBody.trim()) return;
    await addCommentMutation.mutateAsync({ taskId: task.id, body: commentBody.trim() });
    setCommentBody("");
  };

  const handleAssign = async () => {
    if (!task || !selectedMemberId) return;
    await assignMutation.mutateAsync({
      taskId: task.id,
      memberId: selectedMemberId,
      role: task.assignees.some((a) => a.role === "PRIMARY") ? "COLLABORATOR" : "PRIMARY",
    });
    setSelectedMemberId("");
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="flex w-full flex-col gap-0 overflow-y-auto sm:max-w-xl">
        {!open || !taskId ? null : isLoading ? (
          <div className="space-y-4 p-6">
            <Skeleton className="h-7 w-2/3" />
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-24 w-full" />
          </div>
        ) : isError || !task ? (
          <div className="text-muted-foreground p-6 text-center text-sm">
            Task could not be loaded or you do not have access to view it.
          </div>
        ) : (
          <>
            <SheetHeader className="border-b px-6 pt-6 pb-5">
              <div className="flex flex-wrap items-center gap-2 pr-8">
                <TaskStatusBadge status={task.status} />
                <TaskPriorityBadge priority={task.priority} />
                <Badge variant="outline" className="text-xs">
                  {TASK_VISIBILITY_LABELS[task.visibility as TaskVisibility] ?? task.visibility}
                </Badge>
                {task.departmentName ? (
                  <Badge variant="secondary" className="text-xs">
                    {task.departmentName}
                  </Badge>
                ) : null}
              </div>
              <SheetTitle className="mt-2 text-lg leading-snug">{task.title}</SheetTitle>
              <SheetDescription className="text-xs">
                Created {formatRelativeTime(task.createdAt)} · Version {task.version}
              </SheetDescription>

              <div className="flex flex-wrap items-center gap-2 pt-2">
                {canUpdate ? (
                  <Select
                    value={task.status}
                    onValueChange={(next) =>
                      void statusMutation.mutateAsync({
                        taskId: task.id,
                        status: next as TaskStatus,
                        version: task.version,
                      })
                    }
                    disabled={statusMutation.isPending}
                  >
                    <SelectTrigger className="h-8 w-36 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {TASK_STATUSES.map((s) => (
                        <SelectItem key={s} value={s} className="text-xs">
                          {TASK_STATUS_META[s].label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                ) : null}

                {canUpdate ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => onEdit(task)}
                    className="h-8 gap-1.5 text-xs"
                  >
                    <Edit3Icon className="size-3.5" />
                    Edit
                  </Button>
                ) : null}

                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => void duplicateMutation.mutateAsync(task.id)}
                  disabled={duplicateMutation.isPending}
                  className="h-8 gap-1.5 text-xs"
                >
                  <CopyIcon className="size-3.5" />
                  Duplicate
                </Button>

                {canDelete ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={async () => {
                      const confirmed = await confirm(
                        `Delete "${task.title}"? This permanently removes the task and cannot be undone.`,
                      );
                      if (!confirmed) return;
                      await deleteMutation.mutateAsync(task.id);
                      onOpenChange(false);
                    }}
                    disabled={deleteMutation.isPending}
                    className="text-destructive hover:text-destructive h-8 gap-1.5 text-xs"
                  >
                    <Trash2Icon className="size-3.5" />
                    Delete
                  </Button>
                ) : null}
              </div>
            </SheetHeader>

            <div className="space-y-6 px-6 py-6">
              {/* Description */}
              <div className="space-y-1.5">
                <h4 className="text-muted-foreground text-xs font-semibold tracking-wide uppercase">
                  Description
                </h4>
                {task.description ? (
                  <div className="bg-muted/30 rounded-lg border p-3 text-sm">
                    <RichTextPreview content={task.description} />
                  </div>
                ) : (
                  <p className="text-muted-foreground text-xs italic">No description provided.</p>
                )}
              </div>

              {/* Schedule & Metadata */}
              <div className="grid grid-cols-2 gap-3 rounded-lg border p-3 text-xs">
                <div className="flex items-center gap-2">
                  <CalendarIcon className="text-muted-foreground size-4 shrink-0" />
                  <div>
                    <p className="text-muted-foreground">Schedule</p>
                    <p className="font-medium">
                      {task.isAllDay
                        ? task.dueDate
                          ? `${task.startDate ? `${formatDateOnly(task.startDate)} → ` : "Due "}${formatDateOnly(task.dueDate)}`
                          : task.startDate
                            ? `Starts ${formatDateOnly(task.startDate)}`
                            : "Unscheduled"
                        : task.startsAt
                          ? formatDateTime(task.startsAt)
                          : "Unscheduled"}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <ClockIcon className="text-muted-foreground size-4 shrink-0" />
                  <div>
                    <p className="text-muted-foreground">Estimate</p>
                    <p className="font-medium">
                      {task.estimatedMinutes != null ? `${task.estimatedMinutes} min` : "Not set"}
                    </p>
                  </div>
                </div>
              </div>

              {/* Assignees */}
              <div className="space-y-2">
                <h4 className="text-muted-foreground text-xs font-semibold tracking-wide uppercase">
                  Assignees
                </h4>
                <div className="flex flex-wrap gap-2">
                  {task.assignees.length === 0 ? (
                    <span className="text-muted-foreground text-xs">Unassigned</span>
                  ) : (
                    task.assignees.map((a) => (
                      <Badge key={a.memberId} variant="secondary" className="gap-1.5 py-1 text-xs">
                        <span>{a.name || a.email || a.memberId.slice(0, 8)}</span>
                        <span className="text-muted-foreground text-[10px]">({a.role})</span>
                        {canAssign ? (
                          <button
                            type="button"
                            aria-label={`Remove ${a.name || "assignee"}`}
                            onClick={() =>
                              void unassignMutation.mutateAsync({
                                taskId: task.id,
                                memberId: a.memberId,
                              })
                            }
                            className="hover:text-destructive ml-0.5"
                          >
                            <XIcon className="size-3" />
                          </button>
                        ) : null}
                      </Badge>
                    ))
                  )}
                </div>

                {canAssign && assigneeOptions.length > 0 ? (
                  <div className="flex items-center gap-2 pt-1">
                    <Select value={selectedMemberId} onValueChange={setSelectedMemberId}>
                      <SelectTrigger className="h-8 flex-1 text-xs">
                        <SelectValue placeholder="Add assignee…" />
                      </SelectTrigger>
                      <SelectContent>
                        {assigneeOptions.map((opt) => (
                          <SelectItem key={opt.id} value={opt.id} className="text-xs">
                            {opt.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      disabled={!selectedMemberId || assignMutation.isPending}
                      onClick={() => void handleAssign()}
                      className="h-8 gap-1 text-xs"
                    >
                      <UserPlusIcon className="size-3.5" />
                      Assign
                    </Button>
                  </div>
                ) : null}
              </div>

              {/* Labels, Watchers, Attachments, Checklist & Reminders (tenant scope) */}
              <TaskLabelsSection
                taskApi={taskApi}
                scopeId={scopeId}
                taskId={task.id}
                canUpdate={canUpdate}
              />
              <TaskWatchersSection
                taskApi={taskApi}
                scopeId={scopeId}
                taskId={task.id}
                canUpdate={canUpdate}
                assigneeOptions={assigneeOptions}
              />
              <TaskAttachmentsSection
                taskApi={taskApi}
                scopeId={scopeId}
                taskId={task.id}
                canUpdate={canUpdate}
              />
              <TaskChecklistSection
                taskApi={taskApi}
                scopeId={scopeId}
                taskId={task.id}
                canUpdate={canUpdate}
              />
              <TaskRemindersSection
                taskApi={taskApi}
                scopeId={scopeId}
                taskId={task.id}
                canUpdate={canUpdate}
              />

              {/* Comments & Activity */}
              <Tabs defaultValue="comments" className="pt-2">
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="comments" className="gap-1.5 text-xs">
                    <MessageSquareIcon className="size-3.5" />
                    Comments ({comments.length})
                  </TabsTrigger>
                  <TabsTrigger value="activity" className="gap-1.5 text-xs">
                    <HistoryIcon className="size-3.5" />
                    Activity ({activity.length})
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="comments" className="space-y-3 pt-3">
                  {commentsLoading ? (
                    <Skeleton className="h-16 w-full" />
                  ) : comments.length === 0 ? (
                    <p className="text-muted-foreground py-4 text-center text-xs">
                      No comments yet.
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {comments.map((c) => (
                        <div key={c.id} className="bg-muted/30 rounded-lg border p-3 text-xs">
                          <div className="mb-1 flex items-center justify-between gap-2">
                            <span className="font-semibold">
                              {c.authorName || c.authorEmail || "Member"}
                            </span>
                            <div className="flex items-center gap-2">
                              <span className="text-muted-foreground">
                                {formatRelativeTime(c.createdAt)}
                              </span>
                              <button
                                type="button"
                                aria-label="Delete comment"
                                onClick={() =>
                                  void deleteCommentMutation.mutateAsync({
                                    taskId: task.id,
                                    commentId: c.id,
                                  })
                                }
                                className="text-muted-foreground hover:text-destructive"
                              >
                                <Trash2Icon className="size-3" />
                              </button>
                            </div>
                          </div>
                          <RichTextPreview content={c.body} />
                        </div>
                      ))}
                    </div>
                  )}

                  {canComment ? (
                    <form onSubmit={handleAddComment} className="space-y-2 pt-1">
                      <Textarea
                        placeholder="Write a comment…"
                        value={commentBody}
                        onChange={(e) => setCommentBody(e.target.value)}
                        rows={2}
                        className="text-xs"
                      />
                      <div className="flex justify-end">
                        <Button
                          type="submit"
                          size="sm"
                          disabled={!commentBody.trim() || addCommentMutation.isPending}
                          className="h-8 gap-1.5 text-xs"
                        >
                          <SendIcon className="size-3.5" />
                          Post Comment
                        </Button>
                      </div>
                    </form>
                  ) : null}
                </TabsContent>

                <TabsContent value="activity" className="space-y-2 pt-3">
                  {activityLoading ? (
                    <Skeleton className="h-16 w-full" />
                  ) : activity.length === 0 ? (
                    <p className="text-muted-foreground py-4 text-center text-xs">
                      No activity recorded.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {activity.map((item) => (
                        <div
                          key={item.id}
                          className="flex items-start justify-between gap-2 border-b pb-2 text-xs last:border-b-0"
                        >
                          <div>
                            <span className="font-medium">
                              {item.actorName || item.actorEmail || item.actorType}
                            </span>{" "}
                            <span className="text-muted-foreground">
                              {item.eventType.toLowerCase().replace(/_/g, " ")}
                            </span>
                          </div>
                          <span className="text-muted-foreground shrink-0">
                            {formatRelativeTime(item.createdAt)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </TabsContent>
              </Tabs>
            </div>
          </>
        )}
      </SheetContent>
      {confirmationDialog}
    </Sheet>
  );
}
