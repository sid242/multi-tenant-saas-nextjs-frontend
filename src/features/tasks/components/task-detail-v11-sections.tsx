"use client";

import { useRef, useState } from "react";
import {
  BellIcon,
  CheckSquareIcon,
  DownloadIcon,
  EyeIcon,
  PaperclipIcon,
  PlusIcon,
  TagIcon,
  Trash2Icon,
  UploadIcon,
  XIcon,
} from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { DatePicker } from "@/components/ui/date-picker";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { confirmUpload, getDownloadUrl, requestUpload } from "@/features/files/api";
import { triggerFileDownload } from "@/features/files/download";
import { uploadToS3 } from "@/features/files/upload";
import { getErrorMessage } from "@/lib/api/errors";
import { formatDateTime } from "@/lib/date";

import type { TaskApi } from "../api";
import {
  useAddChecklistItem,
  useAddTaskAttachment,
  useAddTaskWatcher,
  useAssignTaskLabel,
  useCancelTaskReminder,
  useCreateLabel,
  useCreateTaskReminder,
  useDeleteChecklistItem,
  useDeleteTaskAttachment,
  useLabels,
  useRemoveTaskWatcher,
  useTaskAttachments,
  useTaskChecklist,
  useTaskLabels,
  useTaskReminders,
  useTaskWatchers,
  useUnassignTaskLabel,
  useUpdateChecklistItem,
} from "../queries";
import type { AssigneeOption } from "./task-form-dialog";

interface SectionProps {
  taskApi: TaskApi;
  scopeId: string;
  taskId: string;
  canUpdate: boolean;
}

export function TaskLabelsSection({ taskApi, scopeId, taskId, canUpdate }: SectionProps) {
  const [selectedLabelId, setSelectedLabelId] = useState("");
  const [newLabelName, setNewLabelName] = useState("");

  const { data: allLabels = [] } = useLabels(taskApi, scopeId);
  const { data: taskLabels = [] } = useTaskLabels(taskApi, scopeId, taskId);
  const createLabelMutation = useCreateLabel(taskApi, scopeId);
  const assignLabelMutation = useAssignTaskLabel(taskApi, scopeId);
  const unassignLabelMutation = useUnassignTaskLabel(taskApi, scopeId);

  if (taskApi.scope !== "tenant") return null;

  const assignedIds = new Set(taskLabels.map((l) => l.id));
  const availableLabels = allLabels.filter((l) => !assignedIds.has(l.id));

  const handleCreateAndAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newLabelName.trim();
    if (!trimmed) return;
    const created = await createLabelMutation.mutateAsync({ name: trimmed });
    setNewLabelName("");
    await assignLabelMutation.mutateAsync({ taskId, labelId: created.id });
  };

  return (
    <div className="space-y-2">
      <h4 className="text-muted-foreground flex items-center gap-1.5 text-xs font-semibold tracking-wide uppercase">
        <TagIcon className="size-3.5" />
        Labels
      </h4>
      <div className="flex flex-wrap gap-1.5">
        {taskLabels.length === 0 ? (
          <span className="text-muted-foreground text-xs">No labels</span>
        ) : (
          taskLabels.map((label) => (
            <Badge key={label.id} variant="outline" className="gap-1 py-0.5 text-xs">
              <span>{label.name}</span>
              {canUpdate ? (
                <button
                  type="button"
                  aria-label={`Remove label ${label.name}`}
                  onClick={() =>
                    void unassignLabelMutation.mutateAsync({ taskId, labelId: label.id })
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

      {canUpdate ? (
        <div className="flex flex-wrap items-center gap-2 pt-1">
          {availableLabels.length > 0 ? (
            <Select
              value={selectedLabelId}
              onValueChange={(labelId) => {
                setSelectedLabelId("");
                void assignLabelMutation.mutateAsync({ taskId, labelId });
              }}
            >
              <SelectTrigger className="h-8 w-44 text-xs">
                <SelectValue placeholder="Add existing label…" />
              </SelectTrigger>
              <SelectContent>
                {availableLabels.map((l) => (
                  <SelectItem key={l.id} value={l.id} className="text-xs">
                    {l.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : null}

          <form onSubmit={handleCreateAndAssign} className="flex flex-1 items-center gap-1.5">
            <Input
              placeholder="New label…"
              value={newLabelName}
              onChange={(e) => setNewLabelName(e.target.value)}
              className="h-8 text-xs"
            />
            <Button
              type="submit"
              size="sm"
              variant="secondary"
              disabled={!newLabelName.trim() || createLabelMutation.isPending}
              className="h-8 gap-1 text-xs"
            >
              <PlusIcon className="size-3.5" />
              Add
            </Button>
          </form>
        </div>
      ) : null}
    </div>
  );
}

export function TaskChecklistSection({ taskApi, scopeId, taskId, canUpdate }: SectionProps) {
  const [newItemTitle, setNewItemTitle] = useState("");
  const { data: items = [] } = useTaskChecklist(taskApi, scopeId, taskId);
  const addMutation = useAddChecklistItem(taskApi, scopeId);
  const updateMutation = useUpdateChecklistItem(taskApi, scopeId);
  const deleteMutation = useDeleteChecklistItem(taskApi, scopeId);

  if (taskApi.scope !== "tenant") return null;

  const completedCount = items.filter((i) => i.isCompleted).length;

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newItemTitle.trim();
    if (!trimmed) return;
    await addMutation.mutateAsync({ taskId, title: trimmed });
    setNewItemTitle("");
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <h4 className="text-muted-foreground flex items-center gap-1.5 text-xs font-semibold tracking-wide uppercase">
          <CheckSquareIcon className="size-3.5" />
          Checklist
        </h4>
        {items.length > 0 ? (
          <span className="text-muted-foreground text-xs">
            {completedCount}/{items.length} done
          </span>
        ) : null}
      </div>

      {items.length === 0 ? (
        <p className="text-muted-foreground text-xs italic">No checklist items.</p>
      ) : (
        <div className="space-y-1.5">
          {items.map((item) => (
            <div
              key={item.id}
              className="bg-muted/20 flex items-center justify-between gap-2 rounded-md border px-2.5 py-1.5 text-xs"
            >
              <label className="flex flex-1 cursor-pointer items-center gap-2">
                <Checkbox
                  checked={item.isCompleted}
                  disabled={!canUpdate || updateMutation.isPending}
                  onCheckedChange={(checked) =>
                    void updateMutation.mutateAsync({
                      taskId,
                      itemId: item.id,
                      input: { isCompleted: Boolean(checked) },
                    })
                  }
                />
                <span className={item.isCompleted ? "text-muted-foreground line-through" : ""}>
                  {item.title}
                </span>
              </label>
              {canUpdate ? (
                <button
                  type="button"
                  aria-label={`Delete checklist item ${item.title}`}
                  onClick={() => void deleteMutation.mutateAsync({ taskId, itemId: item.id })}
                  className="text-muted-foreground hover:text-destructive"
                >
                  <Trash2Icon className="size-3.5" />
                </button>
              ) : null}
            </div>
          ))}
        </div>
      )}

      {canUpdate ? (
        <form onSubmit={handleAdd} className="flex items-center gap-1.5 pt-1">
          <Input
            placeholder="Add checklist item…"
            value={newItemTitle}
            onChange={(e) => setNewItemTitle(e.target.value)}
            className="h-8 text-xs"
          />
          <Button
            type="submit"
            size="sm"
            variant="secondary"
            disabled={!newItemTitle.trim() || addMutation.isPending}
            className="h-8 gap-1 text-xs"
          >
            <PlusIcon className="size-3.5" />
            Add
          </Button>
        </form>
      ) : null}
    </div>
  );
}

export function TaskRemindersSection({ taskApi, scopeId, taskId, canUpdate }: SectionProps) {
  const [remindAt, setRemindAt] = useState("");
  const [channel, setChannel] = useState<"IN_APP" | "EMAIL">("IN_APP");

  const { data: reminders = [] } = useTaskReminders(taskApi, scopeId, taskId);
  const createMutation = useCreateTaskReminder(taskApi, scopeId);
  const cancelMutation = useCancelTaskReminder(taskApi, scopeId);

  if (taskApi.scope !== "tenant") return null;

  const activeReminders = reminders.filter((r) => r.status !== "CANCELLED");

  const handleSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!remindAt) return;
    await createMutation.mutateAsync({
      taskId,
      input: {
        remindAt: new Date(remindAt).toISOString(),
        channel,
      },
    });
    setRemindAt("");
  };

  return (
    <div className="space-y-2">
      <h4 className="text-muted-foreground flex items-center gap-1.5 text-xs font-semibold tracking-wide uppercase">
        <BellIcon className="size-3.5" />
        Reminders
      </h4>

      {activeReminders.length === 0 ? (
        <p className="text-muted-foreground text-xs italic">No active reminders.</p>
      ) : (
        <div className="space-y-1.5">
          {activeReminders.map((r) => (
            <div
              key={r.id}
              className="bg-muted/20 flex items-center justify-between gap-2 rounded-md border px-2.5 py-1.5 text-xs"
            >
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="text-[10px]">
                  {r.channel}
                </Badge>
                <span>{formatDateTime(r.remindAt)}</span>
                <span className="text-muted-foreground text-[10px]">({r.status})</span>
              </div>
              {canUpdate && r.status === "PENDING" ? (
                <button
                  type="button"
                  aria-label="Cancel reminder"
                  onClick={() => void cancelMutation.mutateAsync({ taskId, reminderId: r.id })}
                  className="text-muted-foreground hover:text-destructive"
                >
                  <XIcon className="size-3.5" />
                </button>
              ) : null}
            </div>
          ))}
        </div>
      )}

      {canUpdate ? (
        <form onSubmit={handleSchedule} className="flex flex-wrap items-center gap-1.5 pt-1">
          <DatePicker
            includeTime
            value={remindAt}
            ariaLabel="Reminder date & time"
            placeholder="Pick reminder time"
            onChange={setRemindAt}
            className="min-w-48 flex-1"
          />
          <Select value={channel} onValueChange={(v) => setChannel(v as "IN_APP" | "EMAIL")}>
            <SelectTrigger className="h-8 w-28 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="IN_APP" className="text-xs">
                In-app
              </SelectItem>
              <SelectItem value="EMAIL" className="text-xs">
                Email
              </SelectItem>
            </SelectContent>
          </Select>
          <Button
            type="submit"
            size="sm"
            variant="secondary"
            disabled={!remindAt || createMutation.isPending}
            className="h-8 gap-1 text-xs"
          >
            <BellIcon className="size-3.5" />
            Schedule
          </Button>
        </form>
      ) : null}
    </div>
  );
}

export function TaskWatchersSection({
  taskApi,
  scopeId,
  taskId,
  canUpdate,
  assigneeOptions = [],
}: SectionProps & { assigneeOptions?: AssigneeOption[] }) {
  const [selectedMemberId, setSelectedMemberId] = useState("");
  const { data: watchers = [] } = useTaskWatchers(taskApi, scopeId, taskId);
  const addMutation = useAddTaskWatcher(taskApi, scopeId);
  const removeMutation = useRemoveTaskWatcher(taskApi, scopeId);

  if (taskApi.scope !== "tenant") return null;

  const watcherIds = new Set(watchers.map((w) => w.memberId));
  const availableMembers = assigneeOptions.filter((opt) => !watcherIds.has(opt.id));
  const labelMap = new Map(assigneeOptions.map((opt) => [opt.id, opt.label]));

  return (
    <div className="space-y-2">
      <h4 className="text-muted-foreground flex items-center gap-1.5 text-xs font-semibold tracking-wide uppercase">
        <EyeIcon className="size-3.5" />
        Watchers
      </h4>

      <div className="flex flex-wrap gap-1.5">
        {watchers.length === 0 ? (
          <span className="text-muted-foreground text-xs">No watchers</span>
        ) : (
          watchers.map((w) => (
            <Badge key={w.memberId} variant="secondary" className="gap-1.5 py-0.5 text-xs">
              <span>{labelMap.get(w.memberId) ?? w.memberId.slice(0, 8)}</span>
              {canUpdate ? (
                <button
                  type="button"
                  aria-label="Remove watcher"
                  onClick={() => void removeMutation.mutateAsync({ taskId, memberId: w.memberId })}
                  className="hover:text-destructive ml-0.5"
                >
                  <XIcon className="size-3" />
                </button>
              ) : null}
            </Badge>
          ))
        )}
      </div>

      {canUpdate && availableMembers.length > 0 ? (
        <div className="flex items-center gap-2 pt-1">
          <Select
            value={selectedMemberId}
            onValueChange={(memberId) => {
              setSelectedMemberId("");
              void addMutation.mutateAsync({ taskId, memberId });
            }}
          >
            <SelectTrigger className="h-8 flex-1 text-xs">
              <SelectValue placeholder="Add watcher…" />
            </SelectTrigger>
            <SelectContent>
              {availableMembers.map((opt) => (
                <SelectItem key={opt.id} value={opt.id} className="text-xs">
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      ) : null}
    </div>
  );
}

export function TaskAttachmentsSection({ taskApi, scopeId, taskId, canUpdate }: SectionProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);

  const { data: attachments = [] } = useTaskAttachments(taskApi, scopeId, taskId);
  const addMutation = useAddTaskAttachment(taskApi, scopeId);
  const deleteMutation = useDeleteTaskAttachment(taskApi, scopeId);

  if (taskApi.scope !== "tenant") return null;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploading(true);
    try {
      const contentType = file.type || "application/octet-stream";
      const { fileId, upload } = await requestUpload({
        filename: file.name,
        contentType,
      });
      await uploadToS3(upload, file);
      await confirmUpload(fileId);
      await addMutation.mutateAsync({
        taskId,
        input: {
          fileId,
          fileName: file.name,
          mimeType: contentType,
          fileSize: file.size,
        },
      });
    } catch (err) {
      toast.error(getErrorMessage(err) || "Failed to upload attachment");
    } finally {
      setUploading(false);
    }
  };

  const handleDownload = async (fileId: string, fileName: string) => {
    try {
      const { url } = await getDownloadUrl(fileId, "attachment");
      await triggerFileDownload(url, fileName);
    } catch (err) {
      toast.error(getErrorMessage(err) || "Failed to download attachment");
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <h4 className="text-muted-foreground flex items-center gap-1.5 text-xs font-semibold tracking-wide uppercase">
          <PaperclipIcon className="size-3.5" />
          Attachments
        </h4>
        {canUpdate ? (
          <>
            <input
              ref={fileInputRef}
              type="file"
              className="hidden"
              onChange={(e) => void handleFileChange(e)}
            />
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={uploading || addMutation.isPending}
              onClick={() => fileInputRef.current?.click()}
              className="h-7 gap-1 text-xs"
            >
              <UploadIcon className="size-3" />
              {uploading ? "Uploading…" : "Upload"}
            </Button>
          </>
        ) : null}
      </div>

      {attachments.length === 0 ? (
        <p className="text-muted-foreground text-xs italic">No attachments.</p>
      ) : (
        <div className="space-y-1.5">
          {attachments.map((att) => (
            <div
              key={att.id}
              className="bg-muted/20 flex items-center justify-between gap-2 rounded-md border px-2.5 py-1.5 text-xs"
            >
              <span className="truncate font-medium">{att.fileName}</span>
              <div className="flex shrink-0 items-center gap-2">
                {att.fileId ? (
                  <button
                    type="button"
                    aria-label={`Download ${att.fileName}`}
                    onClick={() => void handleDownload(att.fileId!, att.fileName)}
                    className="text-muted-foreground hover:text-foreground"
                  >
                    <DownloadIcon className="size-3.5" />
                  </button>
                ) : null}
                {canUpdate ? (
                  <button
                    type="button"
                    aria-label={`Remove ${att.fileName}`}
                    onClick={() =>
                      void deleteMutation.mutateAsync({ taskId, attachmentId: att.id })
                    }
                    className="text-muted-foreground hover:text-destructive"
                  >
                    <Trash2Icon className="size-3.5" />
                  </button>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
