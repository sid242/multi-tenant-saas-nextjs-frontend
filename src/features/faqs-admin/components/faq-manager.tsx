"use client";

import { useMemo, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { GripVerticalIcon, PlusIcon, SearchIcon, Trash2Icon } from "lucide-react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { useConfirmation } from "@/components/molecules/confirmation";
import { ControlledInput, ControlledTextarea, FormWrapper } from "@/components/molecules/forms";
import { StatusBadge } from "@/components/molecules/status-badge";
import { TablePagination } from "@/components/molecules/table-pagination";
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
import { PLATFORM_PERMISSION_KEYS } from "@/config/permissions";
import { hasPlatformPermission, PlatformPermissionGate, usePlatformMe } from "@/features/platform";
import { getErrorMessage } from "@/lib/api/errors";
import { api } from "@/lib/api/http";
import { useAppMutation, useAppQuery } from "@/lib/query/hooks";
import { cn } from "@/lib/utils";

import {
  adminFaqsQueryOptions,
  FAQ_SURFACES,
  faqGroupsQueryOptions,
  faqKeys,
  type AdminFaq,
  type FaqSurface,
} from "../queries";

const SURFACES = FAQ_SURFACES;

const FAQ_LOCALE_TABS = [
  { value: "en", label: "English (Required)" },
  { value: "hi", label: "Hindi (Optional)" },
] as const;

const faqFormSchema = z.object({
  groupId: z.string().nullable().optional(),
  surfaces: z.array(z.enum(SURFACES)).min(1, "Select at least one page surface"),
  enQuestion: z.string().trim().min(1, "English question is required").max(300),
  enAnswer: z.string().trim().min(1, "English answer is required").max(5000),
  hiQuestion: z.string().trim().max(300).optional(),
  hiAnswer: z.string().trim().max(5000).optional(),
});

type FaqFormValues = z.infer<typeof faqFormSchema>;

export function FaqManager() {
  const client = useQueryClient();
  const { confirm, confirmationDialog } = useConfirmation();
  const { data: staff } = usePlatformMe();
  const canCreate = hasPlatformPermission(staff, PLATFORM_PERMISSION_KEYS.FAQ_CREATE);
  const canUpdate = hasPlatformPermission(staff, PLATFORM_PERMISSION_KEYS.FAQ_UPDATE);
  const canPublish = hasPlatformPermission(staff, PLATFORM_PERMISSION_KEYS.FAQ_PUBLISH);

  const [surfaceFilter, setSurfaceFilter] = useState<FaqSurface | "all">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "draft" | "published" | "archived">(
    "all",
  );
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState<AdminFaq | null>(null);
  const [localeTab, setLocaleTab] = useState<"en" | "hi">("en");
  const [dragState, setDragState] = useState<{
    draggedId: string | null;
    overId: string | null;
  }>({ draggedId: null, overId: null });

  const faqsQuery = useAppQuery(adminFaqsQueryOptions(surfaceFilter));
  const groupsQuery = useAppQuery(faqGroupsQueryOptions());

  const methods = useForm<FaqFormValues>({
    resolver: zodResolver(faqFormSchema),
    defaultValues: {
      groupId: null,
      surfaces: ["home"],
      enQuestion: "",
      enAnswer: "",
      hiQuestion: "",
      hiAnswer: "",
    },
  });

  const selectedSurfaces = useWatch({ control: methods.control, name: "surfaces" }) ?? [];

  const resetForm = () => {
    setEditing(null);
    setLocaleTab("en");
    methods.reset({
      groupId: groupsQuery.data?.[0]?.id ?? null,
      surfaces: ["home"],
      enQuestion: "",
      enAnswer: "",
      hiQuestion: "",
      hiAnswer: "",
    });
  };

  const openCreateDrawer = () => {
    resetForm();
    setDrawerOpen(true);
  };

  const openEditDrawer = (item: AdminFaq) => {
    setEditing(item);
    setLocaleTab("en");
    methods.reset({
      groupId: item.groupId,
      surfaces: item.surfaces.length ? item.surfaces : ["home"],
      enQuestion: item.translations.en?.question ?? "",
      enAnswer: item.translations.en?.answer ?? "",
      hiQuestion: item.translations.hi?.question ?? "",
      hiAnswer: item.translations.hi?.answer ?? "",
    });
    setDrawerOpen(true);
  };

  const closeDrawer = () => {
    setDrawerOpen(false);
  };

  const saveMutation = useAppMutation({
    mutationFn: (values: FaqFormValues) => {
      const payload = {
        groupId: values.groupId || null,
        surfaces: values.surfaces,
        translations: {
          en: { question: values.enQuestion, answer: values.enAnswer },
          ...(values.hiQuestion?.trim() && values.hiAnswer?.trim()
            ? { hi: { question: values.hiQuestion.trim(), answer: values.hiAnswer.trim() } }
            : {}),
        },
      };
      return editing
        ? api.patch(`/platform/faqs/${editing.id}`, { ...payload, version: editing.version })
        : api.post("/platform/faqs", payload);
    },
    onSuccess: () => {
      const wasEditing = Boolean(editing);
      closeDrawer();
      toast.success(wasEditing ? "FAQ updated." : "FAQ draft created.");
      void client.invalidateQueries({ queryKey: faqKeys.all });
    },
  });

  const statusMutation = useAppMutation({
    mutationFn: ({
      id,
      version,
      action,
    }: {
      id: string;
      version: number;
      action: "publish" | "unpublish" | "archive";
    }) => api.post(`/platform/faqs/${id}/${action}`, { version }),
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: faqKeys.all });
      toast.success("FAQ status updated.");
    },
  });

  const reorderMutation = useAppMutation({
    mutationFn: (orderedIds: string[]) => api.patch("/platform/faqs/reorder", { orderedIds }),
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: faqKeys.all });
      toast.success("FAQ order updated.");
    },
  });

  const deleteMutation = useAppMutation({
    mutationFn: (id: string) => api.delete(`/platform/faqs/${id}`),
    onSuccess: async (_data, deletedId) => {
      if (editing?.id === deletedId) closeDrawer();
      await client.invalidateQueries({ queryKey: faqKeys.all });
      toast.success("FAQ deleted.");
    },
  });

  const canDragReorder = canUpdate && surfaceFilter === "all" && !reorderMutation.isPending;

  const handleDropReorder = (targetId: string) => {
    const sourceId = dragState.draggedId;
    setDragState({ draggedId: null, overId: null });
    if (!sourceId || sourceId === targetId || !canDragReorder) return;

    const items = faqsQuery.data ?? [];
    const fromIndex = items.findIndex((item) => item.id === sourceId);
    const toIndex = items.findIndex((item) => item.id === targetId);
    if (fromIndex === -1 || toIndex === -1) return;

    const next = [...items];
    const [moved] = next.splice(fromIndex, 1);
    if (!moved) return;
    next.splice(toIndex, 0, moved);

    client.setQueryData(faqKeys.list(surfaceFilter), next);
    reorderMutation.mutate(next.map((item) => item.id));
  };

  const toggleSurface = (surface: FaqSurface) => {
    const current = methods.getValues("surfaces");
    const next = current.includes(surface)
      ? current.filter((s) => s !== surface)
      : [...current, surface];
    methods.setValue("surfaces", next, { shouldValidate: true });
  };

  const filteredFaqs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return (faqsQuery.data ?? []).filter((item) => {
      if (statusFilter !== "all" && item.status !== statusFilter) return false;
      if (!q) return true;
      const enQ = item.translations.en?.question?.toLowerCase() ?? "";
      const enA = item.translations.en?.answer?.toLowerCase() ?? "";
      const hiQ = item.translations.hi?.question?.toLowerCase() ?? "";
      return enQ.includes(q) || enA.includes(q) || hiQ.includes(q);
    });
  }, [faqsQuery.data, searchQuery, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredFaqs.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedFaqs = useMemo(
    () => filteredFaqs.slice((safePage - 1) * pageSize, safePage * pageSize),
    [filteredFaqs, safePage, pageSize],
  );

  return (
    <PlatformPermissionGate permission={PLATFORM_PERMISSION_KEYS.FAQ_READ}>
      {confirmationDialog}
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Dynamic FAQs</h1>
            <p className="text-muted-foreground text-sm">
              Manage English and Hindi FAQs across marketing and help pages.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {(["all", ...SURFACES] as const).map((surface) => (
              <Button
                key={surface}
                type="button"
                size="sm"
                variant={surfaceFilter === surface ? "default" : "outline"}
                onClick={() => {
                  setSurfaceFilter(surface);
                  setPage(1);
                }}
                className="capitalize"
              >
                {surface}
              </Button>
            ))}
            {canCreate && (
              <Button type="button" size="sm" onClick={openCreateDrawer} className="gap-1.5">
                <PlusIcon className="size-4" />
                Add FAQ
              </Button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-52 flex-1">
            <SearchIcon className="text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2" />
            <Input
              aria-label="Search FAQs"
              placeholder="Search questions or answers…"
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
              setStatusFilter(value as "all" | "draft" | "published" | "archived");
              setPage(1);
            }}
          >
            <SelectTrigger aria-label="Filter by status" className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              <SelectItem value="draft">Draft</SelectItem>
              <SelectItem value="published">Published</SelectItem>
              <SelectItem value="archived">Archived</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-3">
          {faqsQuery.isPending ? (
            <p role="status" className="text-muted-foreground text-sm">
              Loading FAQs…
            </p>
          ) : faqsQuery.isError ? (
            <p role="alert" className="text-destructive text-sm">
              {getErrorMessage(faqsQuery.error)}
            </p>
          ) : filteredFaqs.length === 0 ? (
            <Card>
              <CardContent className="text-muted-foreground py-8 text-center text-sm">
                No FAQs found for this filter.
              </CardContent>
            </Card>
          ) : (
            <>
              {paginatedFaqs.map((item) => {
                const isDragging = dragState.draggedId === item.id;
                const isDragOver = dragState.overId === item.id && dragState.draggedId !== item.id;
                return (
                  <Card
                    key={item.id}
                    draggable={canDragReorder}
                    onDragStart={(event) => {
                      if (!canDragReorder) return;
                      event.dataTransfer.effectAllowed = "move";
                      event.dataTransfer.setData("text/plain", item.id);
                      setDragState({ draggedId: item.id, overId: null });
                    }}
                    onDragOver={(event) => {
                      if (!canDragReorder || !dragState.draggedId) return;
                      event.preventDefault();
                      event.dataTransfer.dropEffect = "move";
                      if (dragState.overId !== item.id) {
                        setDragState((prev) => ({ ...prev, overId: item.id }));
                      }
                    }}
                    onDrop={(event) => {
                      event.preventDefault();
                      handleDropReorder(item.id);
                    }}
                    onDragEnd={() => setDragState({ draggedId: null, overId: null })}
                    className={cn(
                      "transition-all",
                      isDragging && "opacity-50",
                      isDragOver && "border-primary ring-primary/40 ring-2",
                    )}
                  >
                    <CardContent className="space-y-3 pt-5">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        {canUpdate && surfaceFilter === "all" && (
                          <span
                            title="Drag to reorder"
                            aria-label="Drag to reorder"
                            className="text-muted-foreground hover:text-foreground mt-0.5 cursor-grab active:cursor-grabbing"
                          >
                            <GripVerticalIcon className="size-4" />
                          </span>
                        )}
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <StatusBadge
                              tone={
                                item.status === "published"
                                  ? "success"
                                  : item.status === "archived"
                                    ? "neutral"
                                    : "warning"
                              }
                              label={item.status}
                            />
                            {item.surfaces.map((s) => (
                              <span
                                key={s}
                                className="bg-muted text-muted-foreground rounded-md px-2 py-0.5 text-xs capitalize"
                              >
                                {s}
                              </span>
                            ))}
                            {item.translations.hi?.question && (
                              <span className="bg-primary/10 text-primary rounded-md px-2 py-0.5 text-xs font-medium">
                                HI
                              </span>
                            )}
                          </div>
                          <p className="font-semibold">{item.translations.en?.question}</p>
                          <p className="text-muted-foreground line-clamp-2 text-xs">
                            {item.translations.en?.answer}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        {canUpdate && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => openEditDrawer(item)}
                          >
                            Edit
                          </Button>
                        )}
                        {canPublish && item.status !== "published" && (
                          <Button
                            type="button"
                            size="sm"
                            disabled={statusMutation.isPending}
                            onClick={() =>
                              statusMutation.mutate({
                                id: item.id,
                                version: item.version,
                                action: "publish",
                              })
                            }
                          >
                            Publish
                          </Button>
                        )}
                        {canPublish && item.status === "published" && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={statusMutation.isPending}
                            onClick={() =>
                              statusMutation.mutate({
                                id: item.id,
                                version: item.version,
                                action: "unpublish",
                              })
                            }
                          >
                            Unpublish
                          </Button>
                        )}
                        {canPublish && item.status !== "archived" && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            disabled={statusMutation.isPending}
                            onClick={() =>
                              statusMutation.mutate({
                                id: item.id,
                                version: item.version,
                                action: "archive",
                              })
                            }
                          >
                            Archive
                          </Button>
                        )}
                        {canPublish && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="text-destructive hover:text-destructive gap-1"
                            disabled={deleteMutation.isPending}
                            onClick={async () => {
                              if (
                                await confirm(
                                  "Delete this FAQ permanently? All translations will be removed.",
                                )
                              ) {
                                deleteMutation.mutate(item.id);
                              }
                            }}
                          >
                            <Trash2Icon className="size-3.5" />
                            Delete
                          </Button>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
              <TablePagination
                currentPage={safePage}
                totalPages={totalPages}
                totalItems={filteredFaqs.length}
                pageSize={pageSize}
                pageSizeOptions={[10, 20, 50]}
                onPageSizeChange={(next) => {
                  setPageSize(next);
                  setPage(1);
                }}
                onPageChange={setPage}
                itemLabel="FAQs"
              />
            </>
          )}
        </div>

        {(canCreate || (editing && canUpdate)) && (
          <Sheet
            open={drawerOpen}
            onOpenChange={(open) => {
              if (!open) closeDrawer();
              else setDrawerOpen(true);
            }}
          >
            <SheetContent side="right" className="w-full overflow-y-auto p-6 sm:max-w-lg">
              <SheetHeader className="p-0">
                <SheetTitle>{editing ? "Edit FAQ" : "Add FAQ"}</SheetTitle>
                <SheetDescription>
                  English is required. Hindi falls back to English when left blank.
                </SheetDescription>
              </SheetHeader>
              <FormWrapper
                methods={methods}
                onSubmit={(values) => saveMutation.mutate(values)}
                className="mt-4 space-y-4"
              >
                <div className="space-y-2">
                  <p className="text-xs font-medium">Show on pages</p>
                  <div className="flex flex-wrap gap-2">
                    {SURFACES.map((surface) => (
                      <Button
                        key={surface}
                        type="button"
                        size="sm"
                        variant={selectedSurfaces.includes(surface) ? "default" : "outline"}
                        onClick={() => toggleSurface(surface)}
                        className="capitalize"
                      >
                        {surface}
                      </Button>
                    ))}
                  </div>
                </div>

                <Tabs
                  value={localeTab}
                  onValueChange={(value) => setLocaleTab(value as "en" | "hi")}
                >
                  <TabsList className="grid w-full grid-cols-2">
                    {FAQ_LOCALE_TABS.map((tab) => (
                      <TabsTrigger key={tab.value} value={tab.value}>
                        {tab.label}
                      </TabsTrigger>
                    ))}
                  </TabsList>
                  <TabsContent value="en" className="space-y-3 pt-3">
                    <ControlledInput name="enQuestion" label="Question (EN)" required />
                    <ControlledTextarea name="enAnswer" label="Answer (EN)" required />
                  </TabsContent>
                  <TabsContent value="hi" className="space-y-3 pt-3">
                    <ControlledInput name="hiQuestion" label="Question (HI)" />
                    <ControlledTextarea name="hiAnswer" label="Answer (HI)" />
                  </TabsContent>
                </Tabs>

                <div className="flex gap-2 pt-2">
                  <Button type="submit" disabled={saveMutation.isPending}>
                    {saveMutation.isPending ? "Saving…" : editing ? "Save changes" : "Create draft"}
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
      </div>
    </PlatformPermissionGate>
  );
}
