"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { PLATFORM_PERMISSION_KEYS } from "@/config/permissions";
import { ROUTES } from "@/config/routes";
import { PlatformPermissionGate } from "@/features/platform";
import { getErrorMessage } from "@/lib/api/errors";
import { api } from "@/lib/api/http";

import type { BlogPost } from "../schemas";

export function EditorialTools({
  post,
  busy,
  onAction,
}: {
  post: BlogPost;
  busy: boolean;
  onAction: (action: string) => void;
}) {
  const [historyOpen, setHistoryOpen] = useState(false);
  const history = useQuery({
    queryKey: ["blog-admin", "history", post.id, post.version],
    enabled: historyOpen,
    queryFn: async ({ signal }) =>
      z
        .array(z.object({ slug: z.string(), isCurrent: z.boolean() }))
        .parse(await api.get<unknown>(`/platform/blog/posts/${post.id}/slug-history`, { signal })),
  });
  return (
    <div className="w-full space-y-3">
      <div className="flex flex-wrap gap-2">
        <Button asChild variant="outline">
          <Link href={ROUTES.PLATFORM.BLOG_PREVIEW(post.id)}>Preview</Link>
        </Button>
        <Button variant="outline" onClick={() => setHistoryOpen((value) => !value)}>
          URL history
        </Button>
        <PlatformPermissionGate
          permission={PLATFORM_PERMISSION_KEYS.BLOG_CREATE}
          hideInsteadOfBanner
        >
          <Button variant="outline" disabled={busy} onClick={() => onAction("duplicate")}>
            Duplicate draft
          </Button>
        </PlatformPermissionGate>
        {post.status === "draft" && (
          <PlatformPermissionGate
            permission={PLATFORM_PERMISSION_KEYS.BLOG_UPDATE}
            hideInsteadOfBanner
          >
            <Button variant="outline" disabled={busy} onClick={() => onAction("submit-review")}>
              Submit for review
            </Button>
          </PlatformPermissionGate>
        )}
        {post.status === "in_review" && (
          <PlatformPermissionGate
            permission={PLATFORM_PERMISSION_KEYS.BLOG_REVIEW}
            hideInsteadOfBanner
          >
            <Button disabled={busy} onClick={() => onAction("approve")}>
              Approve
            </Button>
            <Button variant="outline" disabled={busy} onClick={() => onAction("request-changes")}>
              Request changes
            </Button>
          </PlatformPermissionGate>
        )}
        <PlatformPermissionGate
          permission={PLATFORM_PERMISSION_KEYS.BLOG_DELETE}
          hideInsteadOfBanner
        >
          <DeletePost busy={busy} onDelete={() => onAction("delete")} />
        </PlatformPermissionGate>
      </div>
      {historyOpen &&
        (history.isPending ? (
          <p role="status">Loading history…</p>
        ) : history.isError ? (
          <p role="alert">{getErrorMessage(history.error)}</p>
        ) : (
          <ul className="text-muted-foreground text-sm">
            {history.data?.map((row) => (
              <li key={row.slug}>
                {row.slug}
                {row.isCurrent ? " (current)" : " (historical)"}
              </li>
            ))}
          </ul>
        ))}
    </div>
  );
}
function DeletePost({ busy, onDelete }: { busy: boolean; onDelete: () => void }) {
  const [confirm, setConfirm] = useState(false);
  return confirm ? (
    <div className="flex items-center gap-2">
      <span className="text-sm">Delete this post?</span>
      <Button variant="destructive" disabled={busy} onClick={onDelete}>
        Confirm deletion
      </Button>
      <Button variant="outline" onClick={() => setConfirm(false)}>
        Cancel
      </Button>
    </div>
  ) : (
    <Button variant="destructive" onClick={() => setConfirm(true)}>
      Delete
    </Button>
  );
}
