"use client";

import { useState } from "react";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FolderTreeIcon, TagsIcon, UserRoundIcon } from "lucide-react";
import { useForm } from "react-hook-form";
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
import { PLATFORM_PERMISSION_KEYS } from "@/config/permissions";
import { ROUTES } from "@/config/routes";
import { hasPlatformPermission, PlatformPermissionGate, usePlatformMe } from "@/features/platform";
import { getErrorMessage } from "@/lib/api/errors";
import { api } from "@/lib/api/http";

import { getMedia } from "../media";
import { getTerms, termFormSchema, type Term, type TermKind } from "../taxonomy";

export function TaxonomyManager() {
  const [selectedKind, setKind] = useState<TermKind>("categories");
  const { data: staff } = usePlatformMe();
  const kind = hasPlatformPermission(staff, PLATFORM_PERMISSION_KEYS.BLOG_TAXONOMY)
    ? selectedKind
    : "authors";
  return (
    <PlatformPermissionGate
      permission={[PLATFORM_PERMISSION_KEYS.BLOG_TAXONOMY, PLATFORM_PERMISSION_KEYS.BLOG_AUTHORS]}
    >
      <div className="space-y-6">
        <h1 className="text-2xl font-bold">Categories, tags and authors</h1>
        <div className="flex gap-3">
          <PlatformPermissionGate
            permission={PLATFORM_PERMISSION_KEYS.BLOG_TAXONOMY}
            hideInsteadOfBanner
          >
            <Button
              variant={kind === "categories" ? "default" : "outline"}
              onClick={() => setKind("categories")}
            >
              Categories
            </Button>
            <Button
              variant={kind === "tags" ? "default" : "outline"}
              onClick={() => setKind("tags")}
            >
              Tags
            </Button>
          </PlatformPermissionGate>
          <PlatformPermissionGate
            permission={PLATFORM_PERMISSION_KEYS.BLOG_AUTHORS}
            hideInsteadOfBanner
          >
            <Button
              variant={kind === "authors" ? "default" : "outline"}
              onClick={() => setKind("authors")}
            >
              Authors
            </Button>
          </PlatformPermissionGate>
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
  const emptyDefaults: z.infer<typeof termFormSchema> = {
    name: "",
    slug: "",
    description: "",
    isActive: true,
    staffId: null,
    avatarMediaId: "none",
    jobTitle: "",
    website: "",
    linkedin: "",
    x: "",
  };
  const methods = useForm<z.infer<typeof termFormSchema>>({
    resolver: zodResolver(termFormSchema),
    defaultValues: emptyDefaults,
  });
  const mutation = useMutation({
    mutationFn: (input: z.infer<typeof termFormSchema>) => {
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
      setEditing(null);
      methods.reset(emptyDefaults);
    },
  });
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="space-y-3">
        {query.isPending ? (
          <p role="status">Loading…</p>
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
            title={
              kind === "categories"
                ? "No categories yet"
                : kind === "authors"
                  ? "No authors yet"
                  : "No tags yet"
            }
            description={
              kind === "categories"
                ? "Create your first category to organize blog articles."
                : kind === "authors"
                  ? "Add an author profile using the form on the right."
                  : "Add a tag using the form on the right."
            }
            action={
              kind === "categories" ? (
                <Button asChild size="sm">
                  <Link href={ROUTES.PLATFORM.BLOG_CATEGORY_NEW}>Create category</Link>
                </Button>
              ) : undefined
            }
          />
        ) : (
          query.data?.map((term) => (
            <div key={term.id} className="rounded-xl border p-4">
              <p>
                {term.name} · {term.isActive ? "Active" : "Inactive"}
              </p>
              {kind === "categories" ? (
                <Button asChild variant="outline">
                  <Link href={ROUTES.PLATFORM.BLOG_CATEGORY_EDIT(term.id)}>Edit</Link>
                </Button>
              ) : (
                <Button
                  variant="outline"
                  onClick={() => {
                    setEditing(term);
                    methods.reset({
                      name: term.name,
                      slug: term.slug,
                      description: term.description ?? "",
                      isActive: term.isActive,
                      staffId: term.staffId ?? null,
                      avatarMediaId: term.avatarMediaId ?? "none",
                      jobTitle: term.jobTitle ?? "",
                      website: term.links?.website ?? "",
                      linkedin: term.links?.linkedin ?? "",
                      x: term.links?.x ?? "",
                    });
                  }}
                >
                  Edit
                </Button>
              )}
            </div>
          ))
        )}
        <div className="mt-4 flex gap-3">
          <Button
            variant="outline"
            disabled={pagination.page === 1 || query.isFetching}
            onClick={() => setPagination((p) => ({ page: p.page - 1 }))}
          >
            Previous
          </Button>
          <span>Page {pagination.page}</span>
          <Button
            variant="outline"
            disabled={(query.data?.length ?? 0) < 50 || query.isFetching}
            onClick={() => setPagination((p) => ({ page: p.page + 1 }))}
          >
            Next
          </Button>
        </div>
      </div>
      {kind === "categories" ? (
        <div>
          <Button asChild>
            <Link href={ROUTES.PLATFORM.BLOG_CATEGORY_NEW}>Create category</Link>
          </Button>
        </div>
      ) : (
        <FormWrapper
          methods={methods}
          onSubmit={(input) => mutation.mutate(input)}
          className="space-y-4 rounded-2xl border p-6"
        >
          <h2 className="font-semibold">
            {editing ? "Edit" : "Create"} {kind === "authors" ? "author" : "tag"}
          </h2>
          <ControlledInput name="name" label="Name" />
          <ControlledInput name="slug" label="URL slug" />
          <ControlledTextarea
            name="description"
            label={kind === "authors" ? "Public biography" : "Description"}
          />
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
                    {methods.watch("staffId") === staff.id
                      ? "Linked to your staff account"
                      : "Link this author to your staff account"}
                  </span>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      methods.setValue(
                        "staffId",
                        methods.watch("staffId") === staff.id ? null : staff.id,
                      )
                    }
                  >
                    {methods.watch("staffId") === staff.id ? "Unlink" : "Link me"}
                  </Button>
                </div>
              )}
            </>
          )}
          <ControlledSwitch name="isActive" label="Active" />
          {mutation.isError && <p role="alert">{getErrorMessage(mutation.error)}</p>}
          <Button disabled={mutation.isPending} type="submit">
            Save
          </Button>
        </FormWrapper>
      )}
    </div>
  );
}
