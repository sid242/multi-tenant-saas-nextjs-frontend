"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  FolderTreeIcon,
  GlobeIcon,
  PencilIcon,
  PlusIcon,
  SearchIcon,
  TagsIcon,
  Trash2Icon,
  UserRoundIcon,
  XIcon,
} from "lucide-react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { useConfirmation } from "@/components/molecules/confirmation";
import { EmptyState } from "@/components/molecules/empty-state";
import { ErrorState } from "@/components/molecules/error-state";
import {
  ControlledInput,
  ControlledSelect,
  ControlledSwitch,
  ControlledTextarea,
  FormWrapper,
} from "@/components/molecules/forms";
import { StatusBadge } from "@/components/molecules/status-badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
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
import { Skeleton } from "@/components/ui/skeleton";
import { Typography } from "@/components/ui/typography";
import { PLATFORM_PERMISSION_KEYS } from "@/config/permissions";
import { ROUTES } from "@/config/routes";
import { hasPlatformPermission, PlatformPermissionGate, usePlatformMe } from "@/features/platform";
import { getErrorMessage } from "@/lib/api/errors";
import { api } from "@/lib/api/http";
import { usePersistedTab } from "@/lib/hooks";
import { cn } from "@/lib/utils";

import { getMedia } from "../media";
import { suggestPostSlug } from "../slug.utils";
import { getTerms, termFormSchema, type Term, type TermKind } from "../taxonomy";

const TAXONOMY_FORM_SCHEMA = termFormSchema.extend({
  seoTitle: z.string().max(200).optional(),
  metaDescription: z.string().max(320).optional(),
  displayOrder: z
    .string()
    .regex(/^\d{1,6}$/, "Display order must be a non-negative integer")
    .optional(),
});

type TaxonomyFormValues = z.infer<typeof TAXONOMY_FORM_SCHEMA>;

const TERM_LABELS: Record<TermKind, { singular: string; plural: string; hint: string }> = {
  categories: {
    singular: "category",
    plural: "categories",
    hint: "Organize posts into structured topic hubs with display order and SEO metadata.",
  },
  tags: {
    singular: "tag",
    plural: "tags",
    hint: "Cross-link related articles using lightweight keyword tags.",
  },
  authors: {
    singular: "author",
    plural: "authors",
    hint: "Manage public bylines, avatars, job titles, and social profiles.",
  },
};

function buildTermActivePayload(kind: TermKind, term: Term, isActive: boolean) {
  const base = {
    name: term.name,
    slug: term.slug,
    description: term.description ?? "",
    isActive,
  };
  if (kind === "authors") {
    return {
      ...base,
      staffId: term.staffId ?? null,
      avatarMediaId: term.avatarMediaId ?? null,
      jobTitle: term.jobTitle ?? "",
      links: {
        website: term.links?.website ?? "",
        linkedin: term.links?.linkedin ?? "",
        x: term.links?.x ?? "",
      },
    };
  }
  if (kind === "categories") {
    return {
      ...base,
      seoTitle: term.seoTitle ?? "",
      metaDescription: term.metaDescription ?? "",
      displayOrder: term.displayOrder ?? 0,
    };
  }
  return base;
}

export function TaxonomyManager() {
  const [selectedKind, setKind] = usePersistedTab<TermKind>({
    paramName: "tab",
    defaultTab: "categories",
    allowedTabs: ["categories", "tags", "authors"],
    storageKey: "platform_blog_taxonomy_tab",
  });
  const { data: staff } = usePlatformMe();
  const canTaxonomy = hasPlatformPermission(staff, PLATFORM_PERMISSION_KEYS.BLOG_TAXONOMY);
  const canAuthors = hasPlatformPermission(staff, PLATFORM_PERMISSION_KEYS.BLOG_AUTHORS);
  const kind = canTaxonomy ? selectedKind : "authors";

  const tabs = [
    ...(canTaxonomy
      ? [
          { value: "categories" as const, label: "Categories", icon: FolderTreeIcon },
          { value: "tags" as const, label: "Tags", icon: TagsIcon },
        ]
      : []),
    ...(canAuthors ? [{ value: "authors" as const, label: "Authors", icon: UserRoundIcon }] : []),
  ];

  return (
    <PlatformPermissionGate
      permission={[PLATFORM_PERMISSION_KEYS.BLOG_TAXONOMY, PLATFORM_PERMISSION_KEYS.BLOG_AUTHORS]}
    >
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <Button asChild variant="ghost" size="sm" className="-ml-2">
              <Link href={ROUTES.PLATFORM.BLOG}>
                <ArrowLeft aria-hidden="true" className="size-4" /> Back to blog
              </Link>
            </Button>
            <Typography variant="h1" weight="bold" className="text-2xl tracking-tight">
              Categories, tags and authors
            </Typography>
            <Typography variant="muted" as="p" className="text-sm">
              {TERM_LABELS[kind].hint}
            </Typography>
          </div>

          <div
            role="tablist"
            aria-label="Taxonomy sections"
            className="bg-muted/60 border-border/80 inline-flex w-full items-center gap-1 overflow-x-auto rounded-xl border p-1 sm:w-auto"
          >
            {tabs.map((item) => {
              const Icon = item.icon;
              const isActive = kind === item.value;
              return (
                <Button
                  key={item.value}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  variant={isActive ? "secondary" : "ghost"}
                  size="sm"
                  onClick={() => setKind(item.value)}
                  className="flex-1 gap-1.5 sm:flex-initial"
                >
                  <Icon aria-hidden="true" className="size-4" />
                  {item.label}
                </Button>
              );
            })}
          </div>
        </div>

        <PlatformPermissionGate
          permission={
            kind === "authors"
              ? PLATFORM_PERMISSION_KEYS.BLOG_AUTHORS
              : PLATFORM_PERMISSION_KEYS.BLOG_TAXONOMY
          }
        >
          <Terms key={kind} kind={kind} />
        </PlatformPermissionGate>
      </div>
    </PlatformPermissionGate>
  );
}

function Terms({ kind }: { kind: TermKind }) {
  const [pagination, setPagination] = useState({ page: 1 });
  const client = useQueryClient();
  const { data: staff } = usePlatformMe();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState<Term | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [batchPending, setBatchPending] = useState(false);
  const [filters, setFilters] = useState<{
    search: string;
    status: "all" | "active" | "inactive";
  }>({
    search: "",
    status: "all",
  });
  const { confirm, confirmationDialog } = useConfirmation();

  const query = useQuery({
    queryKey: ["blog-admin", kind, pagination.page],
    queryFn: ({ signal }) => getTerms(kind, signal, pagination.page),
  });
  const mediaQuery = useQuery({
    queryKey: ["blog-admin", "media"],
    queryFn: ({ signal }) => getMedia(signal),
    enabled: kind === "authors",
  });

  const emptyDefaults: TaxonomyFormValues = {
    name: "",
    slug: "",
    description: "",
    isActive: true,
    seoTitle: "",
    metaDescription: "",
    displayOrder: "0",
    staffId: null,
    avatarMediaId: "none",
    jobTitle: "",
    website: "",
    linkedin: "",
    x: "",
  };

  const methods = useForm<TaxonomyFormValues>({
    resolver: zodResolver(TAXONOMY_FORM_SCHEMA),
    defaultValues: emptyDefaults,
  });

  const currentStaffId = useWatch({ control: methods.control, name: "staffId" });
  const currentAvatarMediaId = useWatch({ control: methods.control, name: "avatarMediaId" });
  const labels = TERM_LABELS[kind];

  const openCreate = () => {
    setEditing(null);
    methods.reset(emptyDefaults);
    setDrawerOpen(true);
  };

  const openEdit = (term: Term) => {
    setEditing(term);
    methods.reset({
      name: term.name,
      slug: term.slug,
      description: term.description ?? "",
      isActive: term.isActive,
      seoTitle: term.seoTitle ?? "",
      metaDescription: term.metaDescription ?? "",
      displayOrder: String(term.displayOrder ?? 0),
      staffId: term.staffId ?? null,
      avatarMediaId: term.avatarMediaId ?? "none",
      jobTitle: term.jobTitle ?? "",
      website: term.links?.website ?? "",
      linkedin: term.links?.linkedin ?? "",
      x: term.links?.x ?? "",
    });
    setDrawerOpen(true);
  };

  const closeDrawer = () => {
    setDrawerOpen(false);
  };

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/platform/blog/${kind}/${id}`),
    onSuccess: (_data, deletedId) => {
      if (editing?.id === deletedId) closeDrawer();
      toast.success(`Deleted ${labels.singular}.`);
      void client.invalidateQueries({ queryKey: ["blog-admin", kind] });
    },
    onError: (err) => {
      toast.error(getErrorMessage(err, `Failed to delete ${labels.singular}`));
    },
  });

  const filteredTerms = useMemo(() => {
    const q = filters.search.trim().toLowerCase();
    return (query.data ?? []).filter((term) => {
      if (filters.status === "active" && !term.isActive) return false;
      if (filters.status === "inactive" && term.isActive) return false;
      if (!q) return true;
      return (
        term.name.toLowerCase().includes(q) ||
        term.slug.toLowerCase().includes(q) ||
        (term.jobTitle?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [query.data, filters]);

  const mutation = useMutation({
    mutationFn: (input: TaxonomyFormValues) => {
      const payload =
        kind === "authors"
          ? {
              name: input.name,
              slug: input.slug,
              description: input.description,
              isActive: input.isActive,
              staffId: input.staffId ?? null,
              avatarMediaId:
                input.avatarMediaId && input.avatarMediaId !== "none" ? input.avatarMediaId : null,
              jobTitle: input.jobTitle?.trim() ?? "",
              links: {
                website: input.website?.trim() ?? "",
                linkedin: input.linkedin?.trim() ?? "",
                x: input.x?.trim() ?? "",
              },
            }
          : kind === "categories"
            ? {
                name: input.name,
                slug: input.slug,
                description: input.description,
                isActive: input.isActive,
                seoTitle: input.seoTitle ?? "",
                metaDescription: input.metaDescription ?? "",
                displayOrder: Number(input.displayOrder || "0"),
              }
            : {
                name: input.name,
                slug: input.slug,
                description: input.description,
                isActive: input.isActive,
              };
      return editing
        ? api.patch(`/platform/blog/${kind}/${editing.id}`, payload)
        : api.post(`/platform/blog/${kind}`, payload);
    },
    onSuccess: () => {
      const wasEditing = Boolean(editing);
      closeDrawer();
      toast.success(wasEditing ? `Updated ${labels.singular}.` : `Created ${labels.singular}.`);
      void client.invalidateQueries({ queryKey: ["blog-admin", kind] });
    },
  });

  const activeCount = (query.data ?? []).filter((t) => t.isActive).length;
  const selectedTerms = useMemo(() => {
    const selectedSet = new Set(selectedIds);
    return filteredTerms.filter((term) => selectedSet.has(term.id));
  }, [filteredTerms, selectedIds]);
  const allFilteredSelected =
    filteredTerms.length > 0 && selectedTerms.length === filteredTerms.length;

  function toggleSelection(id: string, checked: boolean) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (checked) next.add(id);
      else next.delete(id);
      return [...next];
    });
  }

  async function runBatchToggleActive(nextActive: boolean) {
    const targets = selectedTerms.filter((term) => term.isActive !== nextActive);
    if (targets.length === 0) {
      toast.info(
        nextActive
          ? `All selected ${labels.plural} are already active`
          : `All selected ${labels.plural} are already inactive`,
      );
      return;
    }

    setBatchPending(true);
    try {
      const results = await Promise.allSettled(
        targets.map((term) =>
          api.patch(
            `/platform/blog/${kind}/${term.id}`,
            buildTermActivePayload(kind, term, nextActive),
          ),
        ),
      );
      const succeeded = results.filter((r) => r.status === "fulfilled").length;
      const failed = results.length - succeeded;
      void client.invalidateQueries({ queryKey: ["blog-admin", kind] });
      setSelectedIds([]);
      const verb = nextActive ? "Activated" : "Deactivated";
      if (failed === 0) {
        toast.success(`${verb} ${succeeded} ${succeeded === 1 ? labels.singular : labels.plural}`);
      } else if (succeeded > 0) {
        toast.warning(`${verb} ${succeeded} ${labels.plural}; ${failed} failed`);
      } else {
        toast.error(`Unable to update selected ${labels.plural}`);
      }
    } finally {
      setBatchPending(false);
    }
  }

  async function runBatchDelete() {
    if (kind === "authors" || selectedTerms.length === 0) return;
    setBatchPending(true);
    try {
      const results = await Promise.allSettled(
        selectedTerms.map((term) => api.delete(`/platform/blog/${kind}/${term.id}`)),
      );
      const succeeded = results.filter((r) => r.status === "fulfilled").length;
      const failed = results.length - succeeded;
      void client.invalidateQueries({ queryKey: ["blog-admin", kind] });
      setSelectedIds([]);
      if (failed === 0) {
        toast.success(`Deleted ${succeeded} ${succeeded === 1 ? labels.singular : labels.plural}`);
      } else if (succeeded > 0) {
        toast.warning(
          `Deleted ${succeeded} ${labels.plural}; ${failed} in use could not be deleted`,
        );
      } else {
        toast.error(`Could not delete selected ${labels.plural} (they may still be referenced)`);
      }
    } finally {
      setBatchPending(false);
    }
  }

  return (
    <div className="space-y-5">
      {/* Responsive Toolbar */}
      <div className="bg-card border-border/80 flex flex-col gap-3 rounded-2xl border p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <SearchIcon className="text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2" />
            <Input
              aria-label={`Search ${labels.plural}`}
              placeholder={`Search ${labels.plural}…`}
              value={filters.search}
              onChange={(event) =>
                setFilters((prev) => ({ ...prev, search: event?.target?.value ?? "" }))
              }
              className="pr-9 pl-9"
            />
            {filters.search && (
              <button
                type="button"
                aria-label={`Clear ${labels.singular} search`}
                onClick={() => setFilters((prev) => ({ ...prev, search: "" }))}
                className="text-muted-foreground hover:text-foreground absolute top-1/2 right-3 -translate-y-1/2"
              >
                <XIcon className="size-4" />
              </button>
            )}
          </div>
          <Select
            value={filters.status}
            onValueChange={(value) =>
              setFilters((prev) => ({
                ...prev,
                status: value as "all" | "active" | "inactive",
              }))
            }
          >
            <SelectTrigger
              aria-label={`Filter ${labels.plural} by status`}
              className="w-full sm:w-40"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="inactive">Inactive</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center justify-between gap-3 sm:justify-end">
          {filteredTerms.length > 0 && (
            <label className="text-muted-foreground hover:text-foreground inline-flex cursor-pointer items-center gap-2 text-xs font-medium">
              <Checkbox
                checked={allFilteredSelected}
                onCheckedChange={(checked) =>
                  setSelectedIds(checked === true ? filteredTerms.map((term) => term.id) : [])
                }
                aria-label={`Select all visible ${labels.plural}`}
              />
              <span>Select all</span>
            </label>
          )}
          <Typography variant="help" as="span" className="hidden md:inline">
            {activeCount} active of {(query.data ?? []).length}
          </Typography>
          <Button type="button" onClick={openCreate} className="w-full gap-1.5 sm:w-auto">
            <PlusIcon aria-hidden="true" className="size-4" />
            Create {labels.singular}
          </Button>
        </div>
      </div>

      {selectedTerms.length > 0 && (
        <div className="bg-muted/40 border-border/80 flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-3">
          <Typography variant="small" as="p" role="status" className="font-medium tabular-nums">
            {selectedTerms.length} {selectedTerms.length === 1 ? labels.singular : labels.plural}{" "}
            selected
          </Typography>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="sm"
              disabled={batchPending || mutation.isPending}
              onClick={() => void runBatchToggleActive(true)}
            >
              Activate
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={batchPending || mutation.isPending}
              onClick={() => void runBatchToggleActive(false)}
            >
              Deactivate
            </Button>
            {kind !== "authors" && (
              <Button
                type="button"
                variant="destructive"
                size="sm"
                disabled={batchPending || deleteMutation.isPending}
                onClick={() => {
                  void confirm(
                    `Delete ${selectedTerms.length} selected ${selectedTerms.length === 1 ? labels.singular : labels.plural}? Items currently referenced by blog posts will be skipped.`,
                  ).then((ok) => {
                    if (ok) void runBatchDelete();
                  });
                }}
              >
                <Trash2Icon className="mr-1.5 size-3.5" />
                Delete
              </Button>
            )}
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={batchPending}
              onClick={() => setSelectedIds([])}
            >
              Clear selection
            </Button>
          </div>
        </div>
      )}

      <div className="space-y-4">
        {query.isPending ? (
          <div
            className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
            role="status"
            aria-label={`Loading ${labels.plural}`}
          >
            {Array.from({ length: 6 }).map((_, index) => (
              <Skeleton key={index} className="h-32 w-full rounded-2xl" />
            ))}
          </div>
        ) : query.isError ? (
          <ErrorState message={getErrorMessage(query.error)} onRetry={() => void query.refetch()} />
        ) : (query.data ?? []).length === 0 ? (
          <EmptyState
            icon={
              kind === "categories" ? (
                <FolderTreeIcon />
              ) : kind === "authors" ? (
                <UserRoundIcon />
              ) : (
                <TagsIcon />
              )
            }
            title={`No ${labels.plural} yet`}
            description={`Create your first ${labels.singular} to organize blog articles.`}
            action={
              <Button type="button" size="sm" onClick={openCreate}>
                Create {labels.singular}
              </Button>
            }
          />
        ) : filteredTerms.length === 0 ? (
          <EmptyState
            icon={<SearchIcon />}
            title={`No matching ${labels.plural}`}
            description="Try clearing your search or status filter."
            action={
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setFilters({ search: "", status: "all" })}
              >
                Reset filters
              </Button>
            }
          />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {filteredTerms.map((term) => {
              const hasSeo = Boolean(term.seoTitle?.trim() || term.metaDescription?.trim());
              const initials = term.name
                .split(/\s+/)
                .map((part) => part[0] ?? "")
                .join("")
                .slice(0, 2)
                .toUpperCase();
              const linkCount = [term.links?.website, term.links?.linkedin, term.links?.x].filter(
                Boolean,
              ).length;

              return (
                <article
                  key={term.id}
                  className="bg-card border-border/80 flex flex-col justify-between gap-4 rounded-2xl border p-4 shadow-xs transition-shadow hover:shadow-sm"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-start gap-3">
                        <Checkbox
                          checked={selectedIds.includes(term.id)}
                          onCheckedChange={(checked) => toggleSelection(term.id, checked === true)}
                          aria-label={`Select ${labels.singular} ${term.name}`}
                          className="mt-2 shrink-0"
                        />
                        {kind === "authors" ? (
                          term.avatarMediaId ? (
                            <Image
                              unoptimized
                              src={`/api/blog/media/${term.avatarMediaId}?preview=1`}
                              alt={term.name}
                              width={40}
                              height={40}
                              className="border-border/80 size-10 shrink-0 rounded-full border object-cover"
                            />
                          ) : (
                            <span className="bg-primary/10 text-primary border-primary/20 flex size-10 shrink-0 items-center justify-center rounded-full border text-xs font-semibold">
                              {initials || "AU"}
                            </span>
                          )
                        ) : (
                          <span className="bg-primary/10 text-primary flex size-9 shrink-0 items-center justify-center rounded-xl">
                            {kind === "categories" ? (
                              <FolderTreeIcon aria-hidden="true" className="size-4" />
                            ) : (
                              <TagsIcon aria-hidden="true" className="size-4" />
                            )}
                          </span>
                        )}

                        <div className="min-w-0 flex-1 space-y-0.5">
                          <Typography variant="small" weight="semibold" as="p" className="truncate">
                            {term.name} · {term.isActive ? "Active" : "Inactive"}
                          </Typography>
                          <Typography variant="help" as="span" className="block truncate font-mono">
                            /{term.slug}
                          </Typography>
                        </div>
                      </div>

                      <StatusBadge
                        tone={term.isActive ? "success" : "neutral"}
                        label={term.isActive ? "Active" : "Inactive"}
                      />
                    </div>

                    {kind === "authors" && term.jobTitle && (
                      <Typography
                        variant="help"
                        as="span"
                        className="text-foreground/80 block font-medium"
                      >
                        {term.jobTitle}
                      </Typography>
                    )}

                    {term.description && (
                      <Typography
                        variant="muted"
                        as="p"
                        className="line-clamp-2 text-xs leading-relaxed"
                      >
                        {term.description}
                      </Typography>
                    )}

                    <div className="flex flex-wrap gap-1.5">
                      {kind === "categories" && (
                        <>
                          <Badge variant="outline" className="font-mono text-xs">
                            Order #{term.displayOrder ?? 0}
                          </Badge>
                          <Badge variant={hasSeo ? "info" : "neutral"} className="text-xs">
                            {hasSeo ? "SEO configured" : "Default SEO"}
                          </Badge>
                        </>
                      )}
                      {kind === "authors" && (
                        <>
                          {term.staffId && (
                            <Badge variant="info" className="text-xs">
                              Linked staff
                            </Badge>
                          )}
                          {linkCount > 0 && (
                            <Badge variant="outline" className="gap-1 text-xs">
                              <GlobeIcon aria-hidden="true" className="size-3" />
                              {linkCount} {linkCount === 1 ? "link" : "links"}
                            </Badge>
                          )}
                        </>
                      )}
                    </div>
                  </div>

                  <div className="border-border/70 flex items-center justify-between gap-2 border-t pt-3">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => openEdit(term)}
                      className={cn("gap-1.5", kind === "authors" ? "w-full" : "flex-1")}
                    >
                      <PencilIcon aria-hidden="true" className="size-3.5" />
                      Edit
                    </Button>
                    {kind !== "authors" && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={deleteMutation.isPending}
                        aria-label={`Delete ${term.name}`}
                        className="text-destructive hover:bg-destructive/10 hover:text-destructive shrink-0"
                        onClick={() => {
                          void confirm(
                            `Delete "${term.name}"? Items currently referenced by blog posts cannot be deleted.`,
                          ).then((ok) => {
                            if (ok) deleteMutation.mutate(term.id);
                          });
                        }}
                      >
                        <Trash2Icon className="size-4" />
                      </Button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}

        <div className="border-border/70 flex items-center justify-between gap-3 border-t pt-4">
          <Typography variant="help" as="span">
            Page {pagination.page}
          </Typography>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={pagination.page === 1 || query.isFetching}
              onClick={() => setPagination((p) => ({ page: p.page - 1 }))}
            >
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={(query.data?.length ?? 0) < 50 || query.isFetching}
              onClick={() => setPagination((p) => ({ page: p.page + 1 }))}
            >
              Next
            </Button>
          </div>
        </div>
      </div>

      <Sheet
        open={drawerOpen}
        onOpenChange={(open) => {
          if (!open) closeDrawer();
          else setDrawerOpen(true);
        }}
      >
        <SheetContent side="right" className="w-full overflow-y-auto p-6 sm:max-w-lg">
          <SheetHeader className="p-0">
            <SheetTitle>
              {editing ? "Edit" : "Create"} {labels.singular}
            </SheetTitle>
            <SheetDescription>
              {kind === "categories"
                ? "Configure category details, ordering, and search metadata."
                : kind === "authors"
                  ? "Configure public author profile, avatar, and social links."
                  : "Configure tag details and URL slug."}
            </SheetDescription>
          </SheetHeader>

          <FormWrapper
            methods={methods}
            onSubmit={(input) => mutation.mutate(input)}
            className="mt-5 space-y-5"
          >
            <div className="bg-muted/30 border-border/70 space-y-4 rounded-2xl border p-4">
              <ControlledInput
                name="name"
                label="Name"
                required
                handleChange={(event) => {
                  if (!editing && !methods.getFieldState("slug").isDirty) {
                    methods.setValue("slug", suggestPostSlug(event?.target?.value ?? ""), {
                      shouldValidate: false,
                    });
                  }
                }}
              />
              <ControlledInput name="slug" label="URL slug" required />
              <ControlledTextarea
                name="description"
                label={kind === "authors" ? "Public biography" : "Description"}
              />
            </div>

            {kind === "categories" && (
              <div className="bg-muted/30 border-border/70 space-y-4 rounded-2xl border p-4">
                <Typography variant="small" weight="semibold" as="span" className="block">
                  Ordering &amp; Search Metadata
                </Typography>
                <ControlledInput name="displayOrder" label="Display order" inputMode="numeric" />
                <ControlledInput name="seoTitle" label="SEO title" />
                <ControlledTextarea name="metaDescription" label="Meta description" />
              </div>
            )}

            {kind === "authors" && (
              <div className="bg-muted/30 border-border/70 space-y-4 rounded-2xl border p-4">
                <Typography variant="small" weight="semibold" as="span" className="block">
                  Profile &amp; Links
                </Typography>
                <ControlledInput name="jobTitle" label="Job title (optional)" />
                <ControlledSelect
                  name="avatarMediaId"
                  label="Avatar image (from Media Library)"
                  returnPrimitiveValue
                  options={[
                    { value: "none", label: "No avatar" },
                    ...(mediaQuery.data ?? []).map((item) => ({
                      value: item.id,
                      label: item.filename,
                    })),
                  ]}
                />
                {currentAvatarMediaId && currentAvatarMediaId !== "none" && (
                  <div className="flex items-center gap-3 rounded-xl border p-2.5">
                    <Image
                      unoptimized
                      src={`/api/blog/media/${currentAvatarMediaId}?preview=1`}
                      alt="Selected author avatar"
                      width={40}
                      height={40}
                      className="size-10 rounded-full object-cover"
                    />
                    <Typography variant="help" as="span">
                      Avatar preview
                    </Typography>
                  </div>
                )}
                <ControlledInput name="website" label="Website URL (optional)" />
                <ControlledInput name="linkedin" label="LinkedIn URL (optional)" />
                <ControlledInput name="x" label="X / Twitter URL (optional)" />
                {staff?.id && (
                  <div className="bg-background flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-xs">
                    <span>
                      {currentStaffId === staff.id
                        ? "Linked to your staff account"
                        : "Link this author to your staff account"}
                    </span>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        methods.setValue("staffId", currentStaffId === staff.id ? null : staff.id)
                      }
                    >
                      {currentStaffId === staff.id ? "Unlink" : "Link me"}
                    </Button>
                  </div>
                )}
              </div>
            )}

            <ControlledSwitch name="isActive" label="Active" />
            {mutation.isError && (
              <Alert variant="destructive">
                <AlertDescription>{getErrorMessage(mutation.error)}</AlertDescription>
              </Alert>
            )}
            <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row">
              <Button
                type="button"
                variant="outline"
                disabled={mutation.isPending}
                onClick={closeDrawer}
                className="w-full sm:w-auto"
              >
                Cancel
              </Button>
              <Button disabled={mutation.isPending} type="submit" className="w-full sm:w-auto">
                {mutation.isPending ? "Saving…" : "Save"}
              </Button>
            </div>
          </FormWrapper>
        </SheetContent>
      </Sheet>
      {confirmationDialog}
    </div>
  );
}
