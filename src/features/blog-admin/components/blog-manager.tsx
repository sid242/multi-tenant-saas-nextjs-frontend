"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { EmptyState } from "@/components/molecules/empty-state";
import { ErrorState } from "@/components/molecules/error-state";
import { StatusBadge } from "@/components/molecules/status-badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { PLATFORM_PERMISSION_KEYS } from "@/config/permissions";
import { ROUTES } from "@/config/routes";
import { PlatformPermissionGate } from "@/features/platform";
import { getErrorMessage } from "@/lib/api/errors";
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
  const query = useQuery(postsOptions(pagination.page, pagination.filters));
  const client = useQueryClient();
  const mutation = useMutation({
    mutationFn: ({ id, version, action }: { id: string; version: number; action: string }) =>
      transitionPost(id, version, action),
    onSuccess: () => client.invalidateQueries({ queryKey: blogKeys.all }),
  });
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold text-balance">Blog management</h1>
        <PlatformPermissionGate
          permission={PLATFORM_PERMISSION_KEYS.BLOG_MEDIA}
          hideInsteadOfBanner
        >
          <Button asChild variant="outline">
            <Link href={ROUTES.PLATFORM.BLOG_MEDIA}>Media</Link>
          </Button>
        </PlatformPermissionGate>
        <PlatformPermissionGate
          permission={[
            PLATFORM_PERMISSION_KEYS.BLOG_TAXONOMY,
            PLATFORM_PERMISSION_KEYS.BLOG_AUTHORS,
          ]}
          hideInsteadOfBanner
        >
          <Button asChild variant="outline">
            <Link href={ROUTES.PLATFORM.BLOG_TAXONOMY}>Categories, tags and authors</Link>
          </Button>
        </PlatformPermissionGate>
        <PlatformPermissionGate
          permission={PLATFORM_PERMISSION_KEYS.BLOG_CREATE}
          hideInsteadOfBanner
        >
          <Button asChild>
            <Link href={ROUTES.PLATFORM.BLOG_NEW}>Create draft</Link>
          </Button>
        </PlatformPermissionGate>
      </div>
      <div role="group" aria-label="Post layout" className="flex gap-2">
        {["list", "grid"].map((layout) => (
          <Button
            key={layout}
            variant="outline"
            size="sm"
            aria-pressed={pagination.layout === layout}
            onClick={() => setPagination((previous) => ({ ...previous, layout }))}
          >
            {layout === "list" ? "List" : "Grid"}
          </Button>
        ))}
      </div>
      <BlogFilters
        onApply={(filters) => setPagination((previous) => ({ ...previous, page: 1, filters }))}
      />
      {query.isPending ? (
        <div role="status" aria-label="Loading posts" className="space-y-3">
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-32 w-full" />
        </div>
      ) : query.isError ? (
        <ErrorState message={getErrorMessage(query.error)} onRetry={() => void query.refetch()} />
      ) : (
        <div className={cn("grid gap-3", pagination.layout === "grid" && "lg:grid-cols-2")}>
          {!query.data?.length && (
            <EmptyState
              title="No posts found"
              description="Try adjusting your filters or create a draft to start writing."
            />
          )}
          {query.data?.map((post) => (
            <article
              key={post.id}
              className="bg-card border-border/80 flex flex-wrap items-center justify-between gap-4 rounded-2xl border p-5 shadow-xs"
            >
              <div>
                <h2 className="font-semibold">{post.title}</h2>
                <p className="text-muted-foreground mt-1 text-sm">
                  <StatusBadge
                    tone={
                      post.status === "published"
                        ? "success"
                        : post.status === "in_review" || post.status === "scheduled"
                          ? "warning"
                          : "neutral"
                    }
                    label={post.status.replaceAll("_", " ")}
                  />{" "}
                  <span className="ml-2">{post.slug}</span>
                </p>
              </div>
              <p className="text-muted-foreground w-full text-xs">
                {post.author?.displayName ?? "No author"} ·{" "}
                {post.categories?.map((term) => term.name).join(", ") || "Uncategorized"}
                {post.publishedAt && (
                  <> · Published {new Date(post.publishedAt).toLocaleDateString()}</>
                )}
                {post.updatedAt && <> · Updated {new Date(post.updatedAt).toLocaleDateString()}</>}
              </p>
              <div className="flex flex-wrap gap-2">
                <PlatformPermissionGate
                  permission={PLATFORM_PERMISSION_KEYS.BLOG_UPDATE}
                  hideInsteadOfBanner
                >
                  {post.status !== "published" && post.status !== "scheduled" && (
                    <Button asChild variant="outline">
                      <Link href={ROUTES.PLATFORM.BLOG_EDIT(post.id)}>Edit</Link>
                    </Button>
                  )}
                </PlatformPermissionGate>
                <PlatformPermissionGate
                  permission={PLATFORM_PERMISSION_KEYS.BLOG_PUBLISH}
                  hideInsteadOfBanner
                >
                  <Button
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
                    disabled={mutation.isPending || post.status === "in_review"}
                    onClick={() =>
                      mutation.mutate({ id: post.id, version: post.version, action: "archive" })
                    }
                  >
                    Archive
                  </Button>
                </PlatformPermissionGate>
              </div>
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
            </article>
          ))}
        </div>
      )}
      {mutation.isError && <p role="alert">{getErrorMessage(mutation.error)}</p>}
      <div className="flex items-center gap-3">
        <Button
          variant="outline"
          disabled={pagination.page === 1 || query.isFetching}
          onClick={() => setPagination((p) => ({ ...p, page: p.page - 1 }))}
        >
          Previous
        </Button>
        <span>Page {pagination.page}</span>
        <Button
          variant="outline"
          disabled={(query.data?.length ?? 0) < 20 || query.isFetching}
          onClick={() => setPagination((p) => ({ ...p, page: p.page + 1 }))}
        >
          Next
        </Button>
      </div>
    </div>
  );
}
