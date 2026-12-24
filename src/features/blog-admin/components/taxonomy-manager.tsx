"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  FolderTreeIcon,
  PlusIcon,
  SearchIcon,
  TagsIcon,
  Trash2Icon,
  UserRoundIcon,
} from "lucide-react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { useConfirmation } from "@/components/molecules/confirmation";
import { EmptyState } from "@/components/molecules/empty-state";
import {
  ControlledInput,
  ControlledSelect,
  ControlledSwitch,
  ControlledTextarea,
  FormWrapper,
} from "@/components/molecules/forms";
import { Button } from "@/components/ui/button";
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

import { getMedia } from "../media";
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

const TERM_LABELS: Record<TermKind, { singular: string; plural: string }> = {
  categories: { singular: "category", plural: "categories" },
  tags: { singular: "tag", plural: "tags" },
  authors: { singular: "author", plural: "authors" },
};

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
          { value: "categories" as const, label: "Categories" },
          { value: "tags" as const, label: "Tags" },
        ]
      : []),
    ...(canAuthors ? [{ value: "authors" as const, label: "Authors" }] : []),
  ];

  return (
    <PlatformPermissionGate
      permission={[PLATFORM_PERMISSION_KEYS.BLOG_TAXONOMY, PLATFORM_PERMISSION_KEYS.BLOG_AUTHORS]}
    >
      <div className="space-y-6">
        <div>
          <Button asChild variant="ghost" size="sm">
            <Link href={ROUTES.PLATFORM.BLOG}>
              <ArrowLeft aria-hidden="true" className="size-4" /> Back to blog
            </Link>
          </Button>
        </div>
        <Typography variant="h1" weight="bold" className="text-2xl">
          Categories, tags and authors
        </Typography>
        <div className="flex flex-wrap gap-3">
          {tabs.map((item) => (
            <Button
              key={item.value}
              variant={kind === item.value ? "default" : "outline"}
              onClick={() => setKind(item.value)}
            >
              {item.label}
            </Button>
          ))}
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
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");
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
    const q = searchQuery.trim().toLowerCase();
    return (query.data ?? []).filter((term) => {
      if (statusFilter === "active" && !term.isActive) return false;
      if (statusFilter === "inactive" && term.isActive) return false;
      if (!q) return true;
      return term.name.toLowerCase().includes(q) || term.slug.toLowerCase().includes(q);
    });
  }, [query.data, searchQuery, statusFilter]);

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

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-muted-foreground text-sm">
          Manage {labels.plural} used across published blog posts.
        </p>
        <Button type="button" onClick={openCreate} className="gap-1.5">
          <PlusIcon className="size-4" />
          Create {labels.singular}
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-52 flex-1">
          <SearchIcon className="text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2" />
          <Input
            aria-label={`Search ${labels.plural}`}
            placeholder={`Search ${labels.plural}…`}
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            className="pl-9"
          />
        </div>
        <Select
          value={statusFilter}
          onValueChange={(value) => setStatusFilter(value as "all" | "active" | "inactive")}
        >
          <SelectTrigger aria-label={`Filter ${labels.plural} by status`} className="w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="inactive">Inactive</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-3">
        {query.isPending ? (
          <div className="space-y-2" role="status" aria-label={`Loading ${labels.plural}`}>
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton key={index} className="h-14 w-full rounded-lg" />
            ))}
          </div>
        ) : query.isError ? (
          <p role="alert">{getErrorMessage(query.error)}</p>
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
          <div className="text-muted-foreground rounded-xl border border-dashed p-6 text-center text-sm">
            No {labels.plural} match your filter.
          </div>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {filteredTerms.map((term) => (
              <div
                key={term.id}
                className="flex items-center justify-between gap-3 rounded-xl border p-4"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium">
                    {term.name} · {term.isActive ? "Active" : "Inactive"}
                  </p>
                  <p className="text-muted-foreground truncate text-xs">/{term.slug}</p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <Button type="button" variant="outline" size="sm" onClick={() => openEdit(term)}>
                    Edit
                  </Button>
                  {kind !== "authors" && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={deleteMutation.isPending}
                      aria-label={`Delete ${term.name}`}
                      className="text-destructive hover:text-destructive"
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
              </div>
            ))}
          </div>
        )}

        <div className="mt-4 flex items-center gap-3">
          <Button
            variant="outline"
            disabled={pagination.page === 1 || query.isFetching}
            onClick={() => setPagination((p) => ({ page: p.page - 1 }))}
          >
            Previous
          </Button>
          <span className="text-sm">Page {pagination.page}</span>
          <Button
            variant="outline"
            disabled={(query.data?.length ?? 0) < 50 || query.isFetching}
            onClick={() => setPagination((p) => ({ page: p.page + 1 }))}
          >
            Next
          </Button>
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
            className="mt-4 space-y-4"
          >
            <ControlledInput name="name" label="Name" />
            <ControlledInput name="slug" label="URL slug" />
            <ControlledTextarea
              name="description"
              label={kind === "authors" ? "Public biography" : "Description"}
            />

            {kind === "categories" && (
              <>
                <ControlledInput name="displayOrder" label="Display order" inputMode="numeric" />
                <ControlledInput name="seoTitle" label="SEO title" />
                <ControlledTextarea name="metaDescription" label="Meta description" />
              </>
            )}

            {kind === "authors" && (
              <>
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
                <ControlledInput name="website" label="Website URL (optional)" />
                <ControlledInput name="linkedin" label="LinkedIn URL (optional)" />
                <ControlledInput name="x" label="X / Twitter URL (optional)" />
                {staff?.id && (
                  <div className="flex items-center justify-between rounded-lg border px-3 py-2 text-xs">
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
              </>
            )}

            <ControlledSwitch name="isActive" label="Active" />
            {mutation.isError && (
              <p role="alert" className="text-destructive text-sm">
                {getErrorMessage(mutation.error)}
              </p>
            )}
            <div className="flex gap-2 pt-2">
              <Button disabled={mutation.isPending} type="submit">
                {mutation.isPending ? "Saving…" : "Save"}
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={mutation.isPending}
                onClick={closeDrawer}
              >
                Cancel
              </Button>
            </div>
          </FormWrapper>
        </SheetContent>
      </Sheet>
      {confirmationDialog}
    </div>
  );
}
