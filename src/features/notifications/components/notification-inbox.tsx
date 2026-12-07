"use client";

import { useState } from "react";
import Link from "next/link";
import { useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { AccessRestrictedState } from "@/components/molecules/access-restricted-state";
import { EmptyState } from "@/components/molecules/empty-state";
import { ErrorState } from "@/components/molecules/error-state";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ROUTES } from "@/config/routes";
import { useSocketEvent } from "@/features/realtime";
import { isApiError } from "@/lib/api/errors";
import { formatDate } from "@/lib/format";
import { useTenantHref } from "@/lib/tenancy/use-tenant-href";

import { getNotificationPage } from "../api";
import { notificationKeys } from "../keys";
import {
  useArchiveNotification,
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
} from "../queries";

export function NotificationInbox() {
  const [filter, setFilter] = useState<"all" | "unread" | "archived">("all");
  const tenantHref = useTenantHref();
  const queryClient = useQueryClient();
  const inboxKey = notificationKeys.inbox(filter);
  const query = useInfiniteQuery({
    queryKey: inboxKey,
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam, signal }) => getNotificationPage(filter, pageParam, signal),
    getNextPageParam: (page) => page.nextCursor,
  });
  const archive = useArchiveNotification();
  const markRead = useMarkNotificationRead();
  const markAll = useMarkAllNotificationsRead();
  const refresh = () => void queryClient.invalidateQueries({ queryKey: notificationKeys.all });
  useSocketEvent("notification:new", refresh);
  const items = query.data?.pages?.flatMap((page) => page?.items ?? []) ?? [];
  const mutationError = () => toast.error("Could not update notifications. Please try again.");
  if (isApiError(query.error, 403))
    return (
      <AccessRestrictedState description="You do not have access to workspace notifications." />
    );
  return (
    <section className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-balance">Notifications</h1>
          <p className="text-muted-foreground text-sm">Your workspace activity and updates.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline">
            <Link href={tenantHref(ROUTES.TENANT_PATHS.SETTINGS_NOTIFICATIONS)}>Preferences</Link>
          </Button>
          <Button
            variant="outline"
            disabled={markAll.isPending}
            onClick={() =>
              markAll.mutate(undefined, { onSuccess: refresh, onError: mutationError })
            }
          >
            Mark all read
          </Button>
        </div>
      </header>
      <Tabs
        value={filter}
        onValueChange={(value) => {
          if (value === "all" || value === "unread" || value === "archived") setFilter(value);
        }}
      >
        <TabsList aria-label="Notification filters">
          <TabsTrigger value="all">All</TabsTrigger>
          <TabsTrigger value="unread">Unread</TabsTrigger>
          <TabsTrigger value="archived">Archived</TabsTrigger>
        </TabsList>
      </Tabs>
      {query.isPending ? (
        <Skeleton className="h-40 w-full" />
      ) : query.isError ? (
        <ErrorState message="Could not load notifications." onRetry={() => void query.refetch()} />
      ) : (
        <>
          {items.length === 0 ? (
            <EmptyState title="No notifications" />
          ) : (
            <ul className="divide-border overflow-hidden rounded-2xl border">
              {items.map((item) => (
                <li key={item.id} className="flex flex-wrap items-start justify-between gap-3 p-4">
                  <div className="min-w-0 space-y-1">
                    <p className="font-semibold">
                      {item.title}
                      {!item.readAt && !item.archivedAt ? " · Unread" : ""}
                    </p>
                    <p className="text-muted-foreground text-sm">{item.body}</p>
                    <p className="text-muted-foreground text-xs">{formatDate(item.createdAt)}</p>
                    {item.link && (
                      <Link className="text-primary text-sm underline" href={item.link}>
                        Open
                      </Link>
                    )}
                  </div>
                  <div className="flex gap-2">
                    {!item.readAt && (
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={markRead.isPending}
                        onClick={() =>
                          markRead.mutate(item.id, { onSuccess: refresh, onError: mutationError })
                        }
                      >
                        Mark read
                      </Button>
                    )}
                    {!item.archivedAt && (
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={archive.isPending}
                        onClick={() =>
                          archive.mutate(item.id, { onSuccess: refresh, onError: mutationError })
                        }
                      >
                        Archive
                      </Button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
          {query.hasNextPage && (
            <Button
              variant="outline"
              disabled={query.isFetchingNextPage}
              onClick={() => void query.fetchNextPage()}
            >
              Load more
            </Button>
          )}
        </>
      )}
    </section>
  );
}
