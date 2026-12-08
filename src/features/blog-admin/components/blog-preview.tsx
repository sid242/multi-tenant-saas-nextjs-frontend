"use client";

import { useQuery } from "@tanstack/react-query";

import { BlogArticle } from "@/components/organisms/blog-article";
import { PLATFORM_PERMISSION_KEYS } from "@/config/permissions";
import { PlatformPermissionGate } from "@/features/platform";
import { getErrorMessage } from "@/lib/api/errors";

import { postOptions } from "../queries";

export function BlogPreview({ id }: { id: string }) {
  return (
    <PlatformPermissionGate permission={PLATFORM_PERMISSION_KEYS.BLOG_READ}>
      <PreviewContent id={id} />
    </PlatformPermissionGate>
  );
}
function PreviewContent({ id }: { id: string }) {
  const query = useQuery(postOptions(id));
  if (query.isPending) return <p role="status">Loading preview…</p>;
  if (query.isError) return <p role="alert">{getErrorMessage(query.error)}</p>;
  const words = (query.data?.body?.paragraphs ?? [])
    .join(" ")
    .split(/\s+/)
    .filter(Boolean).length;
  const readingMinutes = words > 0 ? Math.max(1, Math.round(words / 200)) : undefined;
  return (
    <>
      <p className="text-muted-foreground text-sm">Editorial preview · {query.data?.status}</p>
      <BlogArticle
        title={query.data?.title ?? ""}
        excerpt={query.data?.excerpt}
        paragraphs={query.data?.body?.paragraphs ?? []}
        html={query.data?.body?.html}
        date={query.data?.publishedAt ?? query.data?.updatedAt}
        readingMinutes={readingMinutes}
        coverUrl={query.data?.coverUrl}
        coverAlt={query.data?.coverAlt}
        preview
      />
    </>
  );
}
