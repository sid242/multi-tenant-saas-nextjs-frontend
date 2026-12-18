"use client";

import { useMemo, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { HistoryIcon, MegaphoneIcon, PlusIcon, SearchIcon, Trash2Icon } from "lucide-react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { useConfirmation } from "@/components/molecules/confirmation";
import { EmptyState } from "@/components/molecules/empty-state";
import {
  ControlledDatePicker,
  ControlledInput,
  ControlledSelect,
  ControlledSwitch,
  ControlledTextarea,
  FormWrapper,
} from "@/components/molecules/forms";
import { StatusBadge } from "@/components/molecules/status-badge";
import { TablePagination } from "@/components/molecules/table-pagination";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Typography } from "@/components/ui/typography";
import { PLATFORM_PERMISSION_KEYS } from "@/config/permissions";
import { announcementKeys } from "@/features/announcements/queries";
import type { ChangelogEntry } from "@/features/announcements/types";
import { hasPlatformPermission, PlatformPermissionGate, usePlatformMe } from "@/features/platform";
import { getErrorMessage } from "@/lib/api/errors";
import { api } from "@/lib/api/http";
import { formatDate } from "@/lib/format";
import { useAppMutation, useAppQuery } from "@/lib/query/hooks";

import {
  adminAnnouncementsQueryOptions,
  adminChangelogQueryOptions,
  announcementsAdminKeys,
  type AdminAnnouncement,
} from "../queries";

const ANNOUNCEMENT_TABS = [
  { value: "announcements", label: "Banners & Notices", icon: MegaphoneIcon },
  { value: "changelog", label: "Product Changelog", icon: HistoryIcon },
] as const;

const announcementFormSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(200),
  body: z.string().trim().min(1, "Message is required").max(10000),
  severity: z.enum(["INFO", "MAINTENANCE", "INCIDENT", "FEATURE"]),
  audience: z.enum(["ALL", "PLAN", "TENANT", "ROLE"]),
  audienceFilterText: z.string().max(1000).optional(),
  status: z.enum(["DRAFT", "SCHEDULED", "LIVE", "ENDED"]),
  dismissible: z.boolean(),
  link: z.string().trim().max(500).optional(),
  startsAt: z.string().optional(),
  endsAt: z.string().optional(),
});

const changelogFormSchema = z.object({
  version: z.string().trim().min(1, "Version is required").max(50),
  title: z.string().trim().min(1, "Title is required").max(200),
  body: z.string().trim().min(1, "Release notes are required").max(20000),
  tagsText: z.string().max(500).optional(),
});

type AnnouncementFormValues = z.infer<typeof announcementFormSchema>;
type ChangelogFormValues = z.infer<typeof changelogFormSchema>;

function toDateTimeLocal(iso?: string | null) {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

export function AnnouncementsManager() {
  const { data: staff } = usePlatformMe();
  const canManage = hasPlatformPermission(staff, PLATFORM_PERMISSION_KEYS.ANNOUNCEMENTS_MANAGE);
  const [tab, setTab] = useState<"announcements" | "changelog">("announcements");

  return (
    <PlatformPermissionGate permission={PLATFORM_PERMISSION_KEYS.ANNOUNCEMENTS_READ}>
      <div className="space-y-6">
        <div className="space-y-1">
          <Typography variant="h1">Announcements &amp; Changelog</Typography>
          <Typography variant="muted">
            Broadcast targeted workspace banners and publish product changelog updates.
          </Typography>
        </div>

        <Tabs
          value={tab}
          onValueChange={(value) => setTab(value as "announcements" | "changelog")}
          className="space-y-4"
        >
          <TabsList className="grid w-full max-w-md grid-cols-2">
            {ANNOUNCEMENT_TABS.map(({ value, label, icon: Icon }) => (
              <TabsTrigger key={value} value={value} className="gap-1.5">
                <Icon className="size-3.5" />
                {label}
              </TabsTrigger>
            ))}
          </TabsList>

          <TabsContent value="announcements">
            <AnnouncementsTab canManage={canManage} />
          </TabsContent>
          <TabsContent value="changelog">
            <ChangelogTab canManage={canManage} />
          </TabsContent>
        </Tabs>
      </div>
    </PlatformPermissionGate>
  );
}

function AnnouncementsTab({ canManage }: { canManage: boolean }) {
  const client = useQueryClient();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState<AdminAnnouncement | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<
    "ALL" | "LIVE" | "DRAFT" | "SCHEDULED" | "ENDED"
  >("ALL");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const { confirm, confirmationDialog } = useConfirmation();
  const query = useAppQuery(adminAnnouncementsQueryOptions());

  const emptyDefaults: AnnouncementFormValues = {
    title: "",
    body: "",
    severity: "INFO",
    audience: "ALL",
    audienceFilterText: "",
    status: "LIVE",
    dismissible: true,
    link: "",
    startsAt: "",
    endsAt: "",
  };

  const methods = useForm<AnnouncementFormValues>({
    resolver: zodResolver(announcementFormSchema),
    defaultValues: emptyDefaults,
  });

  const selectedAudience = useWatch({ control: methods.control, name: "audience" });

  const openCreateDrawer = () => {
    setEditing(null);
    methods.reset(emptyDefaults);
    setDrawerOpen(true);
  };

  const openEditDrawer = (item: AdminAnnouncement) => {
    setEditing(item);
    methods.reset({
      title: item.title,
      body: item.body,
      severity: item.severity,
      audience: item.audience,
      audienceFilterText: item.audienceFilter?.join(", ") ?? "",
      status: item.status,
      dismissible: item.dismissible,
      link: item.link ?? "",
      startsAt: toDateTimeLocal(item.startsAt),
      endsAt: toDateTimeLocal(item.endsAt),
    });
    setDrawerOpen(true);
  };

  const closeDrawer = () => {
    setDrawerOpen(false);
  };

  const saveMutation = useAppMutation({
    mutationFn: (values: AnnouncementFormValues) => {
      const filterList = (values.audienceFilterText ?? "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      const payload = {
        title: values.title,
        body: values.body,
        severity: values.severity,
        audience: values.audience,
        audienceFilter: values.audience !== "ALL" && filterList.length > 0 ? filterList : undefined,
        status: values.status,
        dismissible: values.dismissible,
        link: values.link?.trim() || undefined,
        startsAt: values.startsAt ? new Date(values.startsAt).toISOString() : undefined,
        endsAt: values.endsAt ? new Date(values.endsAt).toISOString() : undefined,
      };
      return editing
        ? api.patch(`/announcements/platform/${editing.id}`, payload)
        : api.post("/announcements/platform", payload);
    },
    onSuccess: () => {
      const wasEditing = Boolean(editing);
      closeDrawer();
      toast.success(wasEditing ? "Announcement updated." : "Announcement created.");
      void Promise.all([
        client.invalidateQueries({ queryKey: announcementsAdminKeys.all }),
        client.invalidateQueries({ queryKey: announcementKeys.all }),
      ]);
    },
  });

  const deleteMutation = useAppMutation({
    mutationFn: (id: string) => api.delete(`/announcements/platform/${id}`),
    onSuccess: async (_data, deletedId) => {
      if (editing?.id === deletedId) closeDrawer();
      await Promise.all([
        client.invalidateQueries({ queryKey: announcementsAdminKeys.all }),
        client.invalidateQueries({ queryKey: announcementKeys.all }),
      ]);
      toast.success("Announcement deleted.");
    },
  });

  const filteredAnnouncements = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return (query.data ?? []).filter((item) => {
      if (statusFilter !== "ALL" && item.status !== statusFilter) return false;
      if (!q) return true;
      return item.title.toLowerCase().includes(q) || item.body.toLowerCase().includes(q);
    });
  }, [query.data, searchQuery, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredAnnouncements.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedAnnouncements = useMemo(
    () => filteredAnnouncements.slice((safePage - 1) * pageSize, safePage * pageSize),
    [filteredAnnouncements, safePage, pageSize],
  );

  return (
    <div className="space-y-4">
      {canManage && (
        <div className="flex items-center justify-between gap-3">
          <p className="text-muted-foreground text-sm">
            Live announcements appear at the top of matching workspace screens.
          </p>
          <Button type="button" onClick={openCreateDrawer} className="gap-1.5">
            <PlusIcon className="size-4" />
            New announcement
          </Button>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-52 flex-1">
          <SearchIcon className="text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2" />
          <Input
            aria-label="Search announcements"
            placeholder="Search announcements by title or body…"
            value={searchQuery}
            onChange={(event) => {
              setSearchQuery(event.target.value);
              setPage(1);
            }}
            className="pl-9"
          />
        </div>
        <Select
          value={statusFilter}
          onValueChange={(value) => {
            setStatusFilter(value as "ALL" | "LIVE" | "DRAFT" | "SCHEDULED" | "ENDED");
            setPage(1);
          }}
        >
          <SelectTrigger aria-label="Filter announcements by status" className="w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All statuses</SelectItem>
            <SelectItem value="LIVE">Live</SelectItem>
            <SelectItem value="DRAFT">Draft</SelectItem>
            <SelectItem value="SCHEDULED">Scheduled</SelectItem>
            <SelectItem value="ENDED">Ended</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-3">
        {query.isPending ? (
          <p role="status" className="text-muted-foreground text-sm">
            Loading announcements…
          </p>
        ) : query.isError ? (
          <p role="alert" className="text-destructive text-sm">
            {getErrorMessage(query.error)}
          </p>
        ) : (query.data ?? []).length === 0 ? (
          <EmptyState
            icon={<MegaphoneIcon />}
            title="No announcements yet"
            description="Create a banner to notify workspaces of releases, maintenance, or incidents."
            action={
              canManage ? (
                <Button type="button" size="sm" onClick={openCreateDrawer}>
                  New announcement
                </Button>
              ) : undefined
            }
          />
        ) : filteredAnnouncements.length === 0 ? (
          <Card>
            <CardContent className="text-muted-foreground py-8 text-center text-sm">
              No announcements match your filter.
            </CardContent>
          </Card>
        ) : (
          <>
            {paginatedAnnouncements.map((item) => (
              <Card key={item.id}>
                <CardContent className="space-y-3 pt-5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusBadge
                          tone={
                            item.status === "LIVE"
                              ? "success"
                              : item.status === "ENDED"
                                ? "neutral"
                                : "warning"
                          }
                          label={item.status}
                        />
                        <Badge variant="outline" className="text-xs">
                          {item.severity}
                        </Badge>
                        <Badge variant="secondary" className="text-xs">
                          {item.audience}
                          {item.audience !== "ALL" && item.audienceFilter?.length
                            ? `: ${item.audienceFilter.join(", ")}`
                            : ""}
                        </Badge>
                      </div>
                      <p className="font-semibold">{item.title}</p>
                      <p className="text-muted-foreground text-xs">{item.body}</p>
                    </div>
                  </div>

                  {canManage && (
                    <div className="flex flex-wrap gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => openEditDrawer(item)}
                      >
                        Edit
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="text-destructive hover:text-destructive gap-1"
                        disabled={deleteMutation.isPending}
                        onClick={() => {
                          void confirm(
                            `Delete announcement "${item.title}"? This banner will be removed from all matching workspaces.`,
                          ).then((ok) => {
                            if (ok) deleteMutation.mutate(item.id);
                          });
                        }}
                      >
                        <Trash2Icon className="size-3.5" />
                        Delete
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
            <TablePagination
              currentPage={safePage}
              totalPages={totalPages}
              totalItems={filteredAnnouncements.length}
              pageSize={pageSize}
              pageSizeOptions={[10, 20, 50]}
              onPageSizeChange={(next) => {
                setPageSize(next);
                setPage(1);
              }}
              onPageChange={setPage}
              itemLabel="announcements"
            />
          </>
        )}
      </div>

      {canManage && (
        <Sheet
          open={drawerOpen}
          onOpenChange={(open) => {
            if (!open) closeDrawer();
            else setDrawerOpen(true);
          }}
        >
          <SheetContent side="right" className="w-full overflow-y-auto p-6 sm:max-w-lg">
            <SheetHeader className="p-0">
              <SheetTitle>{editing ? "Edit announcement" : "New announcement"}</SheetTitle>
              <SheetDescription>
                Live announcements appear at the top of matching workspace screens.
              </SheetDescription>
            </SheetHeader>
            <FormWrapper
              methods={methods}
              onSubmit={(values) => saveMutation.mutate(values)}
              className="mt-4 space-y-4"
            >
              <ControlledInput name="title" label="Title" required />
              <ControlledTextarea name="body" label="Message" required />
              <div className="grid gap-3 sm:grid-cols-2">
                <ControlledSelect
                  name="severity"
                  label="Severity"
                  returnPrimitiveValue
                  options={[
                    { value: "INFO", label: "Info" },
                    { value: "FEATURE", label: "Feature" },
                    { value: "MAINTENANCE", label: "Maintenance" },
                    { value: "INCIDENT", label: "Incident" },
                  ]}
                />
                <ControlledSelect
                  name="status"
                  label="Status"
                  returnPrimitiveValue
                  options={[
                    { value: "LIVE", label: "Live" },
                    { value: "DRAFT", label: "Draft" },
                    { value: "SCHEDULED", label: "Scheduled" },
                    { value: "ENDED", label: "Ended" },
                  ]}
                />
              </div>
              <ControlledSelect
                name="audience"
                label="Audience"
                returnPrimitiveValue
                options={[
                  { value: "ALL", label: "All workspaces" },
                  { value: "PLAN", label: "Specific plans (e.g. PRO, ENTERPRISE)" },
                  { value: "TENANT", label: "Specific workspace IDs" },
                  { value: "ROLE", label: "Specific roles (e.g. OWNER, ADMIN)" },
                ]}
              />
              {selectedAudience !== "ALL" && (
                <ControlledInput
                  name="audienceFilterText"
                  label="Target filter (comma-separated)"
                  placeholder={
                    selectedAudience === "PLAN"
                      ? "PRO, ENTERPRISE"
                      : selectedAudience === "ROLE"
                        ? "OWNER, ADMIN"
                        : "tenant-uuid-1, tenant-uuid-2"
                  }
                />
              )}
              <ControlledInput
                name="link"
                label="Learn more URL (optional)"
                type="url"
                placeholder="https://status.example.com"
              />
              <div className="grid gap-3 sm:grid-cols-2">
                <ControlledDatePicker name="startsAt" label="Starts at (optional)" includeTime />
                <ControlledDatePicker name="endsAt" label="Ends at (optional)" includeTime />
              </div>
              <ControlledSwitch name="dismissible" label="Allow users to dismiss" />
              <div className="flex gap-2 pt-2">
                <Button type="submit" disabled={saveMutation.isPending}>
                  {saveMutation.isPending
                    ? "Saving…"
                    : editing
                      ? "Save changes"
                      : "Create announcement"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  disabled={saveMutation.isPending}
                  onClick={closeDrawer}
                >
                  Cancel
                </Button>
              </div>
            </FormWrapper>
          </SheetContent>
        </Sheet>
      )}
      {confirmationDialog}
    </div>
  );
}

function ChangelogTab({ canManage }: { canManage: boolean }) {
  const client = useQueryClient();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState<ChangelogEntry | null>(null);
  const [page, setPage] = useState(1);
  const { confirm, confirmationDialog } = useConfirmation();
  const query = useAppQuery(adminChangelogQueryOptions(page));

  const emptyDefaults: ChangelogFormValues = {
    version: "",
    title: "",
    body: "",
    tagsText: "",
  };

  const methods = useForm<ChangelogFormValues>({
    resolver: zodResolver(changelogFormSchema),
    defaultValues: emptyDefaults,
  });

  const openCreateDrawer = () => {
    setEditing(null);
    methods.reset(emptyDefaults);
    setDrawerOpen(true);
  };

  const openEditDrawer = (entry: ChangelogEntry) => {
    setEditing(entry);
    methods.reset({
      version: entry.version,
      title: entry.title,
      body: entry.body,
      tagsText: entry.tags?.join(", ") ?? "",
    });
    setDrawerOpen(true);
  };

  const closeDrawer = () => {
    setDrawerOpen(false);
  };

  const saveMutation = useAppMutation({
    mutationFn: (values: ChangelogFormValues) => {
      const tags = (values.tagsText ?? "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      const payload = {
        version: values.version,
        title: values.title,
        body: values.body,
        tags: tags.length > 0 ? tags : undefined,
      };
      return editing
        ? api.patch(`/announcements/platform/changelog/${editing.id}`, payload)
        : api.post("/announcements/platform/changelog", payload);
    },
    onSuccess: () => {
      const wasEditing = Boolean(editing);
      closeDrawer();
      toast.success(wasEditing ? "Changelog entry updated." : "Changelog entry published.");
      void Promise.all([
        client.invalidateQueries({ queryKey: announcementsAdminKeys.all }),
        client.invalidateQueries({ queryKey: announcementKeys.all }),
      ]);
    },
  });

  const deleteMutation = useAppMutation({
    mutationFn: (id: string) => api.delete(`/announcements/platform/changelog/${id}`),
    onSuccess: async (_data, deletedId) => {
      if (editing?.id === deletedId) closeDrawer();
      await Promise.all([
        client.invalidateQueries({ queryKey: announcementsAdminKeys.all }),
        client.invalidateQueries({ queryKey: announcementKeys.all }),
      ]);
      toast.success("Changelog entry deleted.");
    },
  });

  const entries = query.data?.items ?? [];
  const changelogTotal = query.data?.pagination?.total ?? entries.length;
  const changelogPageSize = query.data?.pagination?.limit ?? 20;
  const changelogTotalPages =
    query.data?.pagination?.totalPages ??
    Math.max(1, Math.ceil(changelogTotal / changelogPageSize));

  return (
    <div className="space-y-4">
      {canManage && (
        <div className="flex items-center justify-between gap-3">
          <p className="text-muted-foreground text-sm">
            Entries appear in the What&apos;s New changelog drawer for users.
          </p>
          <Button type="button" onClick={openCreateDrawer} className="gap-1.5">
            <PlusIcon className="size-4" />
            Publish release
          </Button>
        </div>
      )}

      <div className="space-y-3">
        {query.isPending ? (
          <p role="status" className="text-muted-foreground text-sm">
            Loading changelog…
          </p>
        ) : query.isError ? (
          <p role="alert" className="text-destructive text-sm">
            {getErrorMessage(query.error)}
          </p>
        ) : entries.length === 0 ? (
          <EmptyState
            icon={<HistoryIcon />}
            title="No changelog entries yet"
            description="Publish release notes so workspace users can see what's new."
            action={
              canManage ? (
                <Button type="button" size="sm" onClick={openCreateDrawer}>
                  Publish release
                </Button>
              ) : undefined
            }
          />
        ) : (
          <>
            {entries.map((entry) => (
              <Card key={entry.id}>
                <CardContent className="space-y-3 pt-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Badge variant="outline" className="font-mono text-xs">
                      {entry.version}
                    </Badge>
                    <span className="text-muted-foreground text-xs">
                      {formatDate(entry.publishedAt)}
                    </span>
                  </div>
                  <p className="font-semibold">{entry.title}</p>
                  <p className="text-muted-foreground text-xs whitespace-pre-wrap">{entry.body}</p>
                  {entry.tags && entry.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {entry.tags.map((tag) => (
                        <Badge key={tag} variant="secondary" className="text-xs">
                          {tag}
                        </Badge>
                      ))}
                    </div>
                  )}
                  {canManage && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => openEditDrawer(entry)}
                      >
                        Edit
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="text-destructive hover:text-destructive gap-1"
                        disabled={deleteMutation.isPending}
                        onClick={() => {
                          void confirm(
                            "Delete changelog entry? This release note will be removed from the What's New feed.",
                          ).then((ok) => {
                            if (ok) deleteMutation.mutate(entry.id);
                          });
                        }}
                      >
                        <Trash2Icon className="size-3.5" />
                        Delete
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
            <TablePagination
              currentPage={page}
              totalPages={changelogTotalPages}
              totalItems={changelogTotal}
              pageSize={changelogPageSize}
              onPageChange={setPage}
              itemLabel="entries"
            />
          </>
        )}
      </div>

      {canManage && (
        <Sheet
          open={drawerOpen}
          onOpenChange={(open) => {
            if (!open) closeDrawer();
            else setDrawerOpen(true);
          }}
        >
          <SheetContent side="right" className="w-full overflow-y-auto p-6 sm:max-w-lg">
            <SheetHeader className="p-0">
              <SheetTitle>{editing ? "Edit release" : "Publish release"}</SheetTitle>
              <SheetDescription>
                Entries appear in the What&apos;s New changelog drawer for users.
              </SheetDescription>
            </SheetHeader>
            <FormWrapper
              methods={methods}
              onSubmit={(values) => saveMutation.mutate(values)}
              className="mt-4 space-y-4"
            >
              <ControlledInput name="version" label="Version" placeholder="v2.4.0" required />
              <ControlledInput name="title" label="Release title" required />
              <ControlledTextarea name="body" label="Release notes" required />
              <ControlledInput
                name="tagsText"
                label="Tags (comma-separated)"
                placeholder="feature, security, performance"
              />
              <div className="flex gap-2 pt-2">
                <Button type="submit" disabled={saveMutation.isPending}>
                  {saveMutation.isPending ? "Saving…" : editing ? "Save changes" : "Publish entry"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  disabled={saveMutation.isPending}
                  onClick={closeDrawer}
                >
                  Cancel
                </Button>
              </div>
            </FormWrapper>
          </SheetContent>
        </Sheet>
      )}
      {confirmationDialog}
    </div>
  );
}
