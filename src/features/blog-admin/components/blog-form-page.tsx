"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { useForm } from "react-hook-form";

import {
  ControlledCheckbox,
  ControlledInput,
  ControlledRichTextEditor,
  ControlledSelect,
  ControlledSwitch,
  ControlledTextarea,
  FormWrapper,
} from "@/components/molecules/forms";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { PLATFORM_PERMISSION_KEYS } from "@/config/permissions";
import { ROUTES } from "@/config/routes";
import { PlatformPermissionGate, usePlatformMe } from "@/features/platform";
import { getErrorMessage } from "@/lib/api/errors";

import { savePost } from "../api";
import { blogKeys } from "../keys";
import { getMedia } from "../media";
import { postOptions } from "../queries";
import { editorSchema, type EditorValues } from "../schemas";
import { suggestPostSlug } from "../slug.utils";
import { getTerms } from "../taxonomy";

export function BlogFormPage({ postId }: { postId?: string }) {
  return (
    <PlatformPermissionGate
      permission={
        postId ? PLATFORM_PERMISSION_KEYS.BLOG_UPDATE : PLATFORM_PERMISSION_KEYS.BLOG_CREATE
      }
    >
      <Editor postId={postId} />
    </PlatformPermissionGate>
  );
}
function Editor({ postId }: { postId?: string }) {
  const { data: staff } = usePlatformMe();
  const categories = useQuery({
    queryKey: ["blog-admin", "categories"],
    queryFn: ({ signal }) => getTerms("categories", signal),
  });
  const tags = useQuery({
    queryKey: ["blog-admin", "tags"],
    queryFn: ({ signal }) => getTerms("tags", signal),
  });
  const authors = useQuery({
    queryKey: ["blog-admin", "authors"],
    queryFn: ({ signal }) => getTerms("authors", signal),
  });
  const media = useQuery({
    queryKey: ["blog-admin", "media"],
    queryFn: ({ signal }) => getMedia(signal),
  });
  const router = useRouter();
  const client = useQueryClient();
  const query = useQuery(postOptions(postId ?? ""));
  const methods = useForm<EditorValues>({
    resolver: zodResolver(editorSchema),
    defaultValues: {
      title: "",
      slug: "",
      excerpt: "",
      content: "",
      authorId: "none",
      coverUrl: "none",
      coverAlt: "",
      featured: false,
      robotsIndex: true,
      robotsFollow: true,
      ogTitle: "",
      ogDescription: "",
      categorySelection: {},
      tagSelection: {},
      seoTitle: "",
      metaDescription: "",
    },
  });
  useEffect(() => {
    if (!postId && staff?.id && authors.data?.length && methods.getValues("authorId") === "none") {
      const linked = authors.data.find((a) => a.isActive && a.staffId === staff.id);
      if (linked) methods.setValue("authorId", linked.id);
    }
  }, [postId, staff?.id, authors.data, methods]);
  useEffect(() => {
    if (query.data) {
      const p = query.data;
      methods.reset({
        title: p.title,
        authorId: p.authorId ?? "none",
        coverUrl: p.coverUrl ?? "none",
        coverAlt: p.coverAlt ?? "",
        featured: p.featured ?? false,
        robotsIndex: p.robotsIndex ?? true,
        robotsFollow: p.robotsFollow ?? true,
        ogTitle: p.ogTitle ?? "",
        ogDescription: p.ogDescription ?? "",
        categorySelection: Object.fromEntries((p.categoryIds ?? []).map((id) => [id, true])),
        tagSelection: Object.fromEntries((p.tagIds ?? []).map((id) => [id, true])),
        slug: p.slug,
        excerpt: p.excerpt ?? "",
        content:
          p.body?.html ??
          p.body?.paragraphs
            ?.map(
              (text) =>
                `<p>${text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")}</p>`,
            )
            .join("") ??
          "",
        seoTitle: p.seoTitle ?? "",
        metaDescription: p.metaDescription ?? "",
      });
    }
  }, [query.data, methods]);
  const mutation = useMutation({
    mutationFn: (values: EditorValues) =>
      savePost(values, query.data ? { id: query.data.id, version: query.data.version } : undefined),
    onSuccess: (saved) => {
      client.setQueryData(blogKeys.detail(saved.id), saved);
      void client.invalidateQueries({ queryKey: blogKeys.all });
      router.replace(ROUTES.PLATFORM.BLOG);
    },
  });
  if (postId && query.isPending) {
    return (
      <div role="status" aria-label="Loading post" className="mx-auto max-w-4xl space-y-6">
        <span className="sr-only">Loading post…</span>
        <Skeleton className="h-9 w-32 rounded-md" />
        <div className="space-y-2">
          <Skeleton className="h-8 w-40" />
          <Skeleton className="h-4 w-96 max-w-full" />
        </div>
        <div className="bg-card border-border/80 grid gap-5 rounded-2xl border p-6 shadow-xs">
          <Skeleton className="h-5 w-20" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
        <div className="bg-card border-border/80 grid gap-5 rounded-2xl border p-6 shadow-xs">
          <Skeleton className="h-5 w-36" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-20 w-full" />
        </div>
        <Skeleton className="h-10 w-32 rounded-md" />
      </div>
    );
  }
  if (postId && query.isError) return <p role="alert">{getErrorMessage(query.error)}</p>;
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Button asChild variant="ghost">
        <Link href={ROUTES.PLATFORM.BLOG}>
          <ArrowLeft /> Back to blog
        </Link>
      </Button>
      <div>
        <h1 className="text-2xl font-bold text-balance">{postId ? "Edit post" : "Create draft"}</h1>
        <p className="text-muted-foreground mt-2 text-sm">
          Write the article, choose its author and images, and configure search metadata.
        </p>
      </div>
      <FormWrapper
        methods={methods}
        onSubmit={(values) => mutation.mutate(values)}
        className="space-y-6"
      >
        <fieldset
          disabled={mutation.isPending}
          className="bg-card border-border/80 grid gap-5 rounded-2xl border p-6 shadow-xs"
        >
          <legend className="px-2 font-semibold">Article</legend>
          <ControlledInput
            name="title"
            label="Title"
            required
            handleChange={(event) => {
              if (!postId && !methods.getFieldState("slug").isDirty) {
                methods.setValue("slug", suggestPostSlug(event?.target?.value ?? ""), {
                  shouldValidate: true,
                });
              }
            }}
          />
          <ControlledInput name="slug" label="URL slug" required />
          <ControlledTextarea name="excerpt" label="Excerpt" />
          <ControlledSelect
            name="authorId"
            label="Author"
            returnPrimitiveValue
            options={[
              { value: "none", label: "No author" },
              ...(authors.data
                ?.filter((author) => author.isActive || author.id === query.data?.authorId)
                .map((author) => ({ value: author.id, label: author.name })) ?? []),
            ]}
          />
          <ControlledSelect
            name="coverUrl"
            label="Cover image"
            returnPrimitiveValue
            options={[
              { value: "none", label: "No cover image" },
              ...(media.data?.map((image) => ({
                value: `/api/blog/media/${image.id}`,
                label: image.filename,
              })) ?? []),
            ]}
            handleChange={(value) => {
              if (typeof value === "string") {
                const selected = media.data?.find((row) => `/api/blog/media/${row.id}` === value);
                methods.setValue("coverAlt", selected?.alt ?? "");
              }
            }}
          />
          <ControlledInput name="coverAlt" label="Cover image description" />
          <ControlledSwitch name="featured" label="Featured article" />
          <ControlledRichTextEditor
            name="content"
            label="Article content"
            description="For inline images, paste a verified image URL copied from the media library. External and embedded data images are removed when saving."
          />
        </fieldset>
        <fieldset
          disabled={mutation.isPending}
          className="bg-card border-border/80 grid gap-5 rounded-2xl border p-6 shadow-xs"
        >
          <legend className="px-2 font-semibold">Search metadata</legend>
          <ControlledInput name="seoTitle" label="SEO title" />
          <ControlledTextarea name="metaDescription" label="Meta description" />
          <ControlledInput name="ogTitle" label="Social title" />
          <ControlledTextarea name="ogDescription" label="Social description" />
          <ControlledSwitch name="robotsIndex" label="Allow search indexing" />
          <ControlledSwitch name="robotsFollow" label="Allow search engines to follow links" />
        </fieldset>
        <fieldset disabled={mutation.isPending} className="space-y-4 rounded-2xl border p-6">
          <legend>Categories and tags</legend>
          {categories.data
            ?.filter((term) => term.isActive || query.data?.categoryIds?.includes(term.id))
            .map((term) => (
              <ControlledCheckbox
                key={term.id}
                name={`categorySelection.${term.id}`}
                label={term.name}
              />
            ))}
          {tags.data
            ?.filter((term) => term.isActive || query.data?.tagIds?.includes(term.id))
            .map((term) => (
              <ControlledCheckbox
                key={term.id}
                name={`tagSelection.${term.id}`}
                label={term.name}
              />
            ))}
          {(categories.isError || tags.isError) && (
            <p role="alert">Unable to load categories or tags. Retry before saving.</p>
          )}
        </fieldset>
        {Object.keys(methods.formState.errors).length > 0 && (
          <p role="alert" className="text-destructive text-sm">
            Please fix the highlighted fields above before saving.
          </p>
        )}
        {mutation.isError && (
          <p role="alert" className="text-destructive text-sm">
            {getErrorMessage(mutation.error)}
          </p>
        )}
        <div className="flex gap-3">
          <Button type="submit" disabled={mutation.isPending}>
            {mutation.isPending
              ? "Saving…"
              : query.data?.status === "published" || query.data?.status === "scheduled"
                ? "Save changes"
                : "Save draft"}
          </Button>
          <Button asChild variant="outline">
            <Link href={ROUTES.PLATFORM.BLOG}>Cancel</Link>
          </Button>
        </div>
      </FormWrapper>
    </div>
  );
}
