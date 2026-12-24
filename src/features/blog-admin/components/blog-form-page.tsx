"use client";

import { useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, ExternalLink, FolderTreeIcon, ImageIcon, RefreshCwIcon } from "lucide-react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";

import {
  ControlledCheckbox,
  ControlledInput,
  ControlledRichTextEditor,
  ControlledSelect,
  ControlledSwitch,
  ControlledTextarea,
  FormWrapper,
} from "@/components/molecules/forms";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Typography } from "@/components/ui/typography";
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

  const selectedCoverUrl = useWatch({ control: methods.control, name: "coverUrl" });
  const selectedCoverAlt = useWatch({ control: methods.control, name: "coverAlt" });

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
      toast.success(postId ? "Post saved" : "Draft created");
      router.replace(ROUTES.PLATFORM.BLOG);
    },
  });

  const handleRefreshOptions = async () => {
    await Promise.all([
      client.invalidateQueries({ queryKey: ["blog-admin", "categories"] }),
      client.invalidateQueries({ queryKey: ["blog-admin", "tags"] }),
      client.invalidateQueries({ queryKey: ["blog-admin", "authors"] }),
      client.invalidateQueries({ queryKey: ["blog-admin", "media"] }),
    ]);
    toast.success("Media, authors, categories, and tags refreshed");
  };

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

  if (postId && query.isError) {
    return (
      <Alert variant="destructive" className="mx-auto max-w-4xl">
        <AlertDescription>{getErrorMessage(query.error)}</AlertDescription>
      </Alert>
    );
  }

  const activeCategories =
    categories.data?.filter(
      (term) => term.isActive || query.data?.categoryIds?.includes(term.id),
    ) ?? [];
  const activeTags =
    tags.data?.filter((term) => term.isActive || query.data?.tagIds?.includes(term.id)) ?? [];

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Top navigation & quick-access asset links */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button asChild variant="ghost" size="sm">
          <Link href={ROUTES.PLATFORM.BLOG}>
            <ArrowLeft aria-hidden="true" className="size-4" /> Back to blog
          </Link>
        </Button>

        <div className="flex flex-wrap items-center gap-2">
          <PlatformPermissionGate
            permission={PLATFORM_PERMISSION_KEYS.BLOG_MEDIA}
            hideInsteadOfBanner
          >
            <Button asChild variant="outline" size="sm" className="gap-1.5">
              <Link href={ROUTES.PLATFORM.BLOG_MEDIA} target="_blank" rel="noopener noreferrer">
                <ImageIcon aria-hidden="true" className="size-3.5" />
                Media library
                <ExternalLink aria-hidden="true" className="text-muted-foreground size-3" />
              </Link>
            </Button>
          </PlatformPermissionGate>
          <PlatformPermissionGate
            permission={[
              PLATFORM_PERMISSION_KEYS.BLOG_TAXONOMY,
              PLATFORM_PERMISSION_KEYS.BLOG_AUTHORS,
            ]}
            hideInsteadOfBanner
          >
            <Button asChild variant="outline" size="sm" className="gap-1.5">
              <Link href={ROUTES.PLATFORM.BLOG_TAXONOMY} target="_blank" rel="noopener noreferrer">
                <FolderTreeIcon aria-hidden="true" className="size-3.5" />
                Categories &amp; tags
                <ExternalLink aria-hidden="true" className="text-muted-foreground size-3" />
              </Link>
            </Button>
          </PlatformPermissionGate>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => void handleRefreshOptions()}
            className="gap-1.5"
            title="Reload media, authors, categories, and tags"
          >
            <RefreshCwIcon aria-hidden="true" className="size-3.5" />
            Refresh lists
          </Button>
        </div>
      </div>

      <div>
        <Typography variant="h1" weight="bold" className="text-2xl text-balance">
          {postId ? "Edit post" : "Create draft"}
        </Typography>
        <Typography variant="muted" as="p" className="mt-1.5 text-sm">
          Write the article, choose its author and images, and configure search metadata.
        </Typography>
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
          <legend className="px-2 text-sm font-semibold">Article</legend>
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

          <div className="space-y-1.5">
            <div className="flex items-center justify-end">
              <PlatformPermissionGate
                permission={PLATFORM_PERMISSION_KEYS.BLOG_AUTHORS}
                hideInsteadOfBanner
              >
                <Link
                  href={`${ROUTES.PLATFORM.BLOG_TAXONOMY}?tab=authors`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary inline-flex items-center gap-1 text-xs hover:underline"
                >
                  Manage authors <ExternalLink aria-hidden="true" className="size-3" />
                </Link>
              </PlatformPermissionGate>
            </div>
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
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-end">
              <PlatformPermissionGate
                permission={PLATFORM_PERMISSION_KEYS.BLOG_MEDIA}
                hideInsteadOfBanner
              >
                <Link
                  href={ROUTES.PLATFORM.BLOG_MEDIA}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary inline-flex items-center gap-1 text-xs hover:underline"
                >
                  Upload in media library <ExternalLink aria-hidden="true" className="size-3" />
                </Link>
              </PlatformPermissionGate>
            </div>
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
            {selectedCoverUrl && selectedCoverUrl !== "none" && (
              <div className="bg-muted/40 border-border/80 flex items-center gap-4 rounded-xl border p-3">
                <Image
                  unoptimized
                  src={`${selectedCoverUrl}?preview=1`}
                  alt={selectedCoverAlt || "Selected cover preview"}
                  width={120}
                  height={68}
                  className="bg-background aspect-video w-30 shrink-0 rounded-lg object-cover"
                />
                <div className="min-w-0">
                  <Typography variant="small" weight="medium" as="span" className="block">
                    Selected cover preview
                  </Typography>
                  <Typography variant="help" as="span" className="block truncate font-mono">
                    {selectedCoverUrl}
                  </Typography>
                </div>
              </div>
            )}
          </div>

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
          <legend className="px-2 text-sm font-semibold">Search metadata</legend>
          <ControlledInput name="seoTitle" label="SEO title" />
          <ControlledTextarea name="metaDescription" label="Meta description" />
          <ControlledInput name="ogTitle" label="Social title" />
          <ControlledTextarea name="ogDescription" label="Social description" />
          <ControlledSwitch name="robotsIndex" label="Allow search indexing" />
          <ControlledSwitch name="robotsFollow" label="Allow search engines to follow links" />
        </fieldset>

        <fieldset
          disabled={mutation.isPending}
          className="bg-card border-border/80 space-y-4 rounded-2xl border p-6 shadow-xs"
        >
          <legend className="px-2 text-sm font-semibold">Categories and tags</legend>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Typography variant="muted" as="p" className="text-xs">
              Assign one or more categories and tags for public archive pages.
            </Typography>
            <PlatformPermissionGate
              permission={PLATFORM_PERMISSION_KEYS.BLOG_TAXONOMY}
              hideInsteadOfBanner
            >
              <Link
                href={ROUTES.PLATFORM.BLOG_TAXONOMY}
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary inline-flex items-center gap-1 text-xs font-medium hover:underline"
              >
                Manage categories &amp; tags <ExternalLink aria-hidden="true" className="size-3" />
              </Link>
            </PlatformPermissionGate>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <div className="bg-muted/30 border-border/70 space-y-3 rounded-xl border p-4">
              <div className="flex items-center justify-between">
                <Typography variant="small" weight="semibold" as="span">
                  Categories
                </Typography>
                <Badge variant="outline" className="font-mono text-xs">
                  {activeCategories.length}
                </Badge>
              </div>
              {activeCategories.length === 0 ? (
                <Typography variant="help" as="p">
                  No active categories yet.
                </Typography>
              ) : (
                <div className="grid gap-2">
                  {activeCategories.map((term) => (
                    <ControlledCheckbox
                      key={term.id}
                      name={`categorySelection.${term.id}`}
                      label={term.name}
                    />
                  ))}
                </div>
              )}
            </div>

            <div className="bg-muted/30 border-border/70 space-y-3 rounded-xl border p-4">
              <div className="flex items-center justify-between">
                <Typography variant="small" weight="semibold" as="span">
                  Tags
                </Typography>
                <Badge variant="outline" className="font-mono text-xs">
                  {activeTags.length}
                </Badge>
              </div>
              {activeTags.length === 0 ? (
                <Typography variant="help" as="p">
                  No active tags yet.
                </Typography>
              ) : (
                <div className="grid gap-2">
                  {activeTags.map((term) => (
                    <ControlledCheckbox
                      key={term.id}
                      name={`tagSelection.${term.id}`}
                      label={term.name}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>

          {(categories.isError || tags.isError) && (
            <Alert variant="destructive">
              <AlertDescription>
                Unable to load categories or tags. Retry before saving.
              </AlertDescription>
            </Alert>
          )}
        </fieldset>

        {Object.keys(methods.formState.errors).length > 0 && (
          <Alert variant="destructive">
            <AlertDescription>
              Please fix the highlighted fields above before saving.
            </AlertDescription>
          </Alert>
        )}
        {mutation.isError && (
          <Alert variant="destructive">
            <AlertDescription>{getErrorMessage(mutation.error)}</AlertDescription>
          </Alert>
        )}

        <div className="flex flex-wrap gap-3">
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
