"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useQueryClient } from "@tanstack/react-query";
import {
  AlertCircleIcon,
  AlertOctagonIcon,
  BellIcon,
  BellRingIcon,
  CheckCheckIcon,
  CheckCircle2Icon,
  InfoIcon,
  SettingsIcon,
} from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { PLATFORM_ROUTES, ROUTES } from "@/config/routes";
import { useSocketEvent } from "@/features/realtime";
import { formatDate } from "@/lib/format";
import { useTenantHref } from "@/lib/tenancy/use-tenant-href";
import { cn } from "@/lib/utils";

import { notificationKeys } from "../keys";
import { getActivePushSubscription, getPushSupportStatus } from "../push-client";
import {
  useEnableBrowserPush,
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotifications,
  usePushPublicKey,
  useUnreadCount,
} from "../queries";
import type { NotificationType } from "../schemas";

const TYPE_ICONS: Record<NotificationType, typeof InfoIcon> = {
  info: InfoIcon,
  success: CheckCircle2Icon,
  warning: AlertCircleIcon,
  error: AlertOctagonIcon,
};

const TYPE_COLORS: Record<NotificationType, string> = {
  info: "text-info bg-info/10",
  success: "text-success bg-success/10",
  warning: "text-warning bg-warning/10",
  error: "text-destructive bg-destructive/10",
};

/** Renders the notification bell component. */
export function NotificationBell({ scope = "tenant" }: { scope?: "tenant" | "platform" }) {
  const queryClient = useQueryClient();
  const tenantHref = useTenantHref();
  const [canQuickEnablePush, setCanQuickEnablePush] = useState(false);

  const notificationsHref =
    scope === "platform"
      ? PLATFORM_ROUTES.NOTIFICATIONS
      : tenantHref(ROUTES.TENANT_PATHS.NOTIFICATIONS);
  const settingsHref =
    scope === "platform"
      ? PLATFORM_ROUTES.SETTINGS_NOTIFICATIONS
      : tenantHref(ROUTES.TENANT_PATHS.SETTINGS_NOTIFICATIONS);

  const { data: notifications = [] } = useNotifications(scope);
  const { data: unreadCount = 0 } = useUnreadCount(scope);
  const { data: pushKey } = usePushPublicKey(scope);
  const enablePush = useEnableBrowserPush(scope);
  const markRead = useMarkNotificationRead(scope);
  const markAllRead = useMarkAllNotificationsRead(scope);

  useEffect(() => {
    let active = true;
    void (async () => {
      const status = getPushSupportStatus();
      if (status !== "default" && status !== "granted") return;
      const sub = await getActivePushSubscription().catch(() => null);
      if (active && !sub) {
        setCanQuickEnablePush(true);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const handleQuickEnablePush = async () => {
    try {
      await enablePush.mutateAsync();
      setCanQuickEnablePush(false);
      toast.success("Browser push notifications enabled.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not enable browser push.");
    }
  };

  useSocketEvent("notification:new", () => {
    void queryClient.invalidateQueries({ queryKey: notificationKeys.all });
  });

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative rounded-full"
          aria-label={
            unreadCount > 0 ? `View notifications, ${unreadCount} unread` : "View notifications"
          }
        >
          <BellIcon className="size-4" />
          {unreadCount > 0 && (
            <span
              aria-hidden="true"
              className="bg-destructive text-destructive-foreground absolute -top-1 -right-1 flex min-h-5 min-w-5 items-center justify-center rounded-full px-1 text-xs font-bold shadow-xs"
            >
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          )}
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-80 p-0 shadow-lg sm:w-96">
        <div className="flex items-center justify-between border-b px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold">Notifications</span>
            {unreadCount > 0 && (
              <Badge variant="secondary" className="h-5 px-1.5 text-xs font-semibold">
                {unreadCount} new
              </Badge>
            )}
          </div>
          {unreadCount > 0 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => markAllRead.mutate()}
              className="text-muted-foreground hover:text-foreground h-auto p-1 text-xs"
            >
              <CheckCheckIcon className="mr-1 size-3.5" />
              Mark all read
            </Button>
          )}
        </div>

        <div className="divide-border/40 max-h-80 divide-y overflow-y-auto">
          {notifications.length === 0 ? (
            <div className="text-muted-foreground p-6 text-center text-sm">
              No notifications yet.
            </div>
          ) : (
            notifications.map((notification) => {
              const Icon = TYPE_ICONS[notification.type] ?? InfoIcon;
              const colorClass = TYPE_COLORS[notification.type] ?? TYPE_COLORS.info;

              const content = (
                <div
                  className={cn(
                    "hover:bg-muted/50 flex cursor-pointer items-start gap-3 p-3 transition-colors",
                    !notification.read && "bg-muted/20",
                  )}
                  onClick={() => {
                    if (!notification.read) markRead.mutate(notification.id);
                  }}
                >
                  <div
                    className={cn(
                      "flex size-7 shrink-0 items-center justify-center rounded-full p-1.5",
                      colorClass,
                    )}
                  >
                    <Icon className="size-full" />
                  </div>

                  <div className="grid flex-1 gap-1 text-left">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={cn(
                          "text-xs leading-tight font-semibold",
                          !notification.read && "text-foreground",
                        )}
                      >
                        {notification.title}
                      </span>
                      {!notification.read && (
                        <span className="bg-info size-2 shrink-0 rounded-full" />
                      )}
                    </div>
                    <p className="text-muted-foreground line-clamp-2 text-xs leading-relaxed">
                      {notification.message}
                    </p>
                    <span className="text-muted-foreground text-xs">
                      {formatDate(notification.createdAt)}
                    </span>
                  </div>
                </div>
              );

              return (
                <div key={notification.id}>
                  {notification.link ? (
                    <DropdownMenuItem asChild className="p-0 focus:bg-transparent">
                      <Link href={notification.link}>{content}</Link>
                    </DropdownMenuItem>
                  ) : (
                    <DropdownMenuItem className="p-0 focus:bg-transparent">
                      {content}
                    </DropdownMenuItem>
                  )}
                </div>
              );
            })
          )}
        </div>

        <div className="bg-muted/30 flex items-center justify-between gap-2 border-t px-3 py-2">
          {pushKey?.enabled && canQuickEnablePush ? (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              className="h-7 gap-1.5 text-xs"
              disabled={enablePush.isPending}
              onClick={() => void handleQuickEnablePush()}
            >
              <BellRingIcon className="h-3.5 w-3.5" />
              {enablePush.isPending ? "Enabling..." : "Enable Push"}
            </Button>
          ) : null}
          <DropdownMenuItem asChild className="p-0 focus:bg-transparent">
            <Link href={notificationsHref} className="px-2 py-1 text-xs font-medium">
              View all
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild className="p-0 focus:bg-transparent">
            <Link
              href={settingsHref}
              className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1.5 px-2 py-1 text-xs font-medium"
            >
              <SettingsIcon className="h-3.5 w-3.5" />
              Notification settings
            </Link>
          </DropdownMenuItem>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
