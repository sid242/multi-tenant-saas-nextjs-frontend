"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FolderTreeIcon, ImageIcon, LayoutGrid, List, PlusIcon, Trash2Icon } from "lucide-react";
import { toast } from "sonner";

import { useConfirmation } from "@/components/molecules/confirmation";
import { EmptyState } from "@/components/molecules/empty-state";
import { ErrorState } from "@/components/molecules/error-state";
import { StatusBadge } from "@/components/molecules/status-badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
import { Typography } from "@/components/ui/typography";
import { PLATFORM_PERMISSION_KEYS } from "@/config/permissions";
import { ROUTES } from "@/config/routes";
import { hasPlatformPermission, PlatformPermissionGate, usePlatformMe } from "@/features/platform";
import { getErrorMessage } from "@/lib/api/errors";
import { formatDateOnly } from "@/lib/format";
import { cn } from "@/lib/utils";

import { transitionPost } from "../api";
import { blogKeys } from "../keys";
import { postsOptions } from "../queries";
import { BlogFilters, initialBlogFilters } from "./blog-filters";
import { EditorialTools } from "./editorial-tools";
import { SchedulePost } from "./schedule-post";

export function BlogManager() {
  return (
    <PlatformPermissionGate permission={PLATFORM_PERMISSION_KEYS.BLOG_READ}>
      <BlogList />
    </PlatformPermissionGate>
  );
}

function BlogList() {
  const [pagination, setPagination] = useState({
    page: 1,
    filters: initialBlogFilters,
    layout: "list",
  });
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [batchPending, setBatchPending] = useState(false);
  const { data: staff } = usePlatformMe();
  const canPublish = hasPlatformPermission(staff, PLATFORM_PERMISSION_KEYS.BLOG_PUBLISH);
  const canDelete = hasPlatformPermission(staff, PLATFORM_PERMISSION_KEYS.BLOG_DELETE);
  const canBatch = canPublish || canDelete;

  const query = useQuery(postsOptions(pagination.page, pagination.filters));
  const client = useQueryClient();
  const { confirm, confirmationDialog } = useConfirmation();
  const mutation = useMutation({
    mutationFn: ({ id, version, action }: { id: string; version: number; action: string }) =>
      transitionPost(id, version, action),
    onSuccess: () => client.invalidateQueries({ queryKey: blogKeys.all }),
  });

  const posts = useMemo(() => query.data ?? [], [query.data]);
  const selectedPosts = useMemo(() => {
    const selectedSet = new Set(selectedIds);
    return posts.filter((post) => selectedSet.has(post.id));
  }, [posts, selectedIds]);
  const allOnPageSelected = posts.length > 0 && selectedPosts.length === posts.length;

  function togglePostSelection(postId: string, checked: boolean) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (checked) next.add(postId);
      else next.delete(postId);
      return [...next];
    });
  }

  function toggleAllOnPage(checked: boolean) {
    setSelectedIds(checked ? posts.map((post) => post.id) : []);
  }

  async function runBatchTransition(action: "publish" | "unpublish" | "archive" | "delete") {
    const targets = selectedPosts.filter((post) => {
      if (action === "publish") return post.status !== "published" && post.status !== "in_review";
      if (action === "unpublish") return post.status === "published" || post.status === "scheduled";
      if (action === "archive") return post.status !== "in_review";
      return true;
    });

    if (targets.length === 0) {
      toast.info("None of the selected posts are eligible for that action");
      return;
    }

    setBatchPending(true);
    try {
      const results = await Promise.allSettled(
        targets.map((post) => transitionPost(post.id, post.version, action)),
      );
      const succeeded = results.filter((r) => r.status === "fulfilled").length;
      const failed = results.length - succeeded;
      await client.invalidateQueries({ queryKey: blogKeys.all });
      setSelectedIds([]);

      const labelMap = {
        publish: "Published",
        unpublish: "Unpublished",
        archive: "Archived",
        delete: "Deleted",
      } as const;
      if (failed === 0) {
        toast.success(`${labelMap[action]} ${succeeded} ${succeeded === 1 ? "post" : "posts"}`);
      } else if (succeeded > 0) {
        toast.warning(`${labelMap[action]} ${succeeded} posts; ${failed} failed`);
      } else {
        toast.error(`Unable to ${action} the selected posts`);
      }
    } finally {
      setBatchPending(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header with grouped management actions */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Typography variant="h1" weight="bold" className="text-2xl tracking-tight text-balance">
            Blog management
          </Typography>
          <Typography variant="muted" as="p" className="mt-1 text-sm">
            Draft, review, schedule, and publish articles alongside media and taxonomy.
          </Typography>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <PlatformPermissionGate
            permission={PLATFORM_PERMISSION_KEYS.BLOG_MEDIA}
            hideInsteadOfBanner
          >
            <Button asChild variant="outline" size="sm" className="gap-1.5">
              <Link href={ROUTES.PLATFORM.BLOG_MEDIA}>
                <ImageIcon aria-hidden="true" className="size-4" />
                Media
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
              <Link href={`${ROUTES.PLATFORM.BLOG_TAXONOMY}?tab=categories`}>
                <FolderTreeIcon aria-hidden="true" className="size-4" />
                Categories
              </Link>
            </Button>
          </PlatformPermissionGate>
          <PlatformPermissionGate
            permission={PLATFORM_PERMISSION_KEYS.BLOG_CREATE}
            hideInsteadOfBanner
          >
            <Button asChild size="sm" className="gap-1.5">
              <Link href={ROUTES.PLATFORM.BLOG_NEW}>
                <PlusIcon aria-hidden="true" className="size-4" />
                Create draft
              </Link>
            </Button>
          </PlatformPermissionGate>
        </div>
      </div>

      {/* Filters */}
      <BlogFilters
        onApply={(filters) => setPagination((previous) => ({ ...previous, page: 1, filters }))}
      />

      {/* Toolbar: count + select all + layout toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          {canBatch && posts.length > 0 && (
            <label className="text-muted-foreground hover:text-foreground inline-flex cursor-pointer items-center gap-2 text-xs font-medium">
              <Checkbox
                checked={allOnPageSelected}
                onCheckedChange={(checked) => toggleAllOnPage(checked === true)}
                aria-label="Select all posts on page"
              />
              <span>Select all</span>
            </label>
          )}
          <Typography variant="help" as="span">
            {query.data
              ? `${query.data.length} ${query.data.length === 1 ? "post" : "posts"} on page ${pagination.page}`
              : "Loading posts…"}
          </Typography>
        </div>
        <div
          role="group"
          aria-label="Post layout"
          className="bg-muted/60 border-border/80 inline-flex items-center gap-1 rounded-xl border p-1"
        >
          {[
            { id: "list", label: "List", icon: List },
            { id: "grid", label: "Grid", icon: LayoutGrid },
          ].map(({ id, label, icon: Icon }) => {
            const active = pagination.layout === id;
            return (
              <Button
                key={id}
                variant={active ? "secondary" : "ghost"}
                size="sm"
                className="h-7 gap-1.5 px-2.5 text-xs"
                aria-pressed={active}
                onClick={() => setPagination((previous) => ({ ...previous, layout: id }))}
              >
                <Icon aria-hidden="true" className="size-3.5" />
                {label}
              </Button>
            );
          })}
        </div>
      </div>

      {canBatch && selectedPosts.length > 0 && (
        <div className="bg-muted/40 border-border/80 flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-3">
          <Typography variant="small" as="p" role="status" className="font-medium tabular-nums">
            {selectedPosts.length} {selectedPosts.length === 1 ? "post" : "posts"} selected
          </Typography>
          <div className="flex flex-wrap items-center gap-2">
            {canPublish && (
              <>
                <Button
                  type="button"
                  size="sm"
                  disabled={batchPending || mutation.isPending}
                  onClick={() => void runBatchTransition("publish")}
                >
                  Publish
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={batchPending || mutation.isPending}
                  onClick={() => void runBatchTransition("unpublish")}
                >
                  Unpublish
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={batchPending || mutation.isPending}
                  onClick={() => void runBatchTransition("archive")}
                >
                  Archive
                </Button>
              </>
            )}
            {canDelete && (
              <Button
                type="button"
                variant="destructive"
                size="sm"
                disabled={batchPending || mutation.isPending}
                onClick={() => {
                  void confirm(
                    `Delete ${selectedPosts.length} selected ${selectedPosts.length === 1 ? "post" : "posts"}? This action cannot be undone.`,
                  ).then((ok) => {
                    if (ok) void runBatchTransition("delete");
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

      {mutation.isError && (
        <Alert variant="destructive">
          <AlertDescription>{getErrorMessage(mutation.error)}</AlertDescription>
        </Alert>
      )}

      {query.isPending ? (
        <div role="status" aria-label="Loading posts" className="space-y-3">
          <Skeleton className="h-32 w-full rounded-2xl" />
          <Skeleton className="h-32 w-full rounded-2xl" />
          <Skeleton className="h-32 w-full rounded-2xl" />
        </div>
      ) : query.isError ? (
        <ErrorState message={getErrorMessage(query.error)} onRetry={() => void query.refetch()} />
      ) : (
        <div className={cn("grid gap-4", pagination.layout === "grid" && "lg:grid-cols-2")}>
          {!query.data?.length && (
            <div className="col-span-full">
              <EmptyState
                title="No posts found"
                description="Try adjusting your filters or create a draft to start writing."
              />
            </div>
          )}
          {query.data?.map((post) => (
            <article
              key={post.id}
              className="bg-card border-border/80 flex flex-col justify-between gap-4 rounded-2xl border p-5 shadow-xs transition-shadow hover:shadow-sm"
            >
              <div className="space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex min-w-0 flex-1 items-start gap-3">
                    {canBatch && (
                      <Checkbox
                        checked={selectedIds.includes(post.id)}
                        onCheckedChange={(checked) =>
                          togglePostSelection(post.id, checked === true)
                        }
                        aria-label={`Select post ${post.title}`}
                        className="mt-1 shrink-0"
                      />
                    )}
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusBadge
                          tone={
                            post.status === "published"
                              ? "success"
                              : post.status === "in_review" || post.status === "scheduled"
                                ? "warning"
                                : "neutral"
                          }
                          label={post.status.replaceAll("_", " ")}
                        />
                        {post.featured && <Badge variant="info">Featured</Badge>}
                        <Typography variant="code" as="span" className="text-xs font-normal">
                          /{post.slug}
                        </Typography>
                      </div>
                      <Typography variant="h2" className="text-base font-semibold lg:text-lg">
                        {post.title}
                      </Typography>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <PlatformPermissionGate
                      permission={PLATFORM_PERMISSION_KEYS.BLOG_UPDATE}
                      hideInsteadOfBanner
                    >
                      <Button asChild variant="outline" size="sm">
                        <Link href={ROUTES.PLATFORM.BLOG_EDIT(post.id)}>Edit</Link>
                      </Button>
                    </PlatformPermissionGate>
                    <PlatformPermissionGate
                      permission={PLATFORM_PERMISSION_KEYS.BLOG_PUBLISH}
                      hideInsteadOfBanner
                    >
                      <Button
                        size="sm"
                        disabled={mutation.isPending || post.status === "in_review"}
                        onClick={() =>
                          mutation.mutate({
                            id: post.id,
                            version: post.version,
                            action:
                              post.status === "published" || post.status === "scheduled"
                                ? "unpublish"
                                : "publish",
                          })
                        }
                      >
                        {post.status === "published"
                          ? "Unpublish"
                          : post.status === "scheduled"
                            ? "Cancel schedule"
                            : "Publish"}
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={mutation.isPending || post.status === "in_review"}
                        onClick={() =>
                          mutation.mutate({ id: post.id, version: post.version, action: "archive" })
                        }
                      >
                        Archive
                      </Button>
                    </PlatformPermissionGate>
                  </div>
                </div>

                <Typography variant="help" as="div" className="flex flex-wrap items-center gap-1.5">
                  <span>{post.author?.displayName ?? "No author"}</span>
                  <span>·</span>
                  <span>
                    {post.categories?.map((term) => term.name).join(", ") || "Uncategorized"}
                  </span>
                  {post.publishedAt && (
                    <>
                      <span>·</span>
                      <span>Published {formatDateOnly(post.publishedAt)}</span>
                    </>
                  )}
                  {post.updatedAt && (
                    <>
                      <span>·</span>
                      <span>Updated {formatDateOnly(post.updatedAt)}</span>
                    </>
                  )}
                </Typography>
              </div>

              <div className="border-border/70 space-y-3 border-t pt-3">
                {post.status !== "published" && (
                  <PlatformPermissionGate
                    permission={PLATFORM_PERMISSION_KEYS.BLOG_SCHEDULE}
                    hideInsteadOfBanner
                  >
                    <SchedulePost id={post.id} version={post.version} />
                  </PlatformPermissionGate>
                )}
                <EditorialTools
                  post={post}
                  busy={mutation.isPending}
                  onAction={(action) =>
                    mutation.mutate({ id: post.id, version: post.version, action })
                  }
                />
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Pagination */}
      <div className="border-border/70 flex items-center justify-between gap-3 border-t pt-4">
        <Typography variant="help" as="span">
          Page {pagination.page}
        </Typography>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={pagination.page === 1 || query.isFetching}
            onClick={() => setPagination((p) => ({ ...p, page: p.page - 1 }))}
          >
            Previous
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={(query.data?.length ?? 0) < 20 || query.isFetching}
            onClick={() => setPagination((p) => ({ ...p, page: p.page + 1 }))}
          >
            Next
          </Button>
        </div>
      </div>
      {confirmationDialog}
    </div>
  );
}
