"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FolderTreeIcon, PlusIcon, TagsIcon, UserRoundIcon } from "lucide-react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { EmptyState } from "@/components/molecules/empty-state";
import {
  ControlledInput,
  ControlledSelect,
  ControlledSwitch,
  ControlledTextarea,
  FormWrapper,
} from "@/components/molecules/forms";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { PLATFORM_PERMISSION_KEYS } from "@/config/permissions";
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
        <h1 className="text-2xl font-bold">Categories, tags and authors</h1>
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
    setEditing(null);
    methods.reset(emptyDefaults);
  };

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
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: ["blog-admin", kind] });
      toast.success(editing ? `Updated ${labels.singular}.` : `Created ${labels.singular}.`);
      closeDrawer();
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
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {query.data?.map((term) => (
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
                <Button type="button" variant="outline" size="sm" onClick={() => openEdit(term)}>
                  Edit
                </Button>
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
    </div>
  );
}
