"use client";

import { queryOptions, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  archiveNotification,
  deleteNotification,
  getNotificationPreferences,
  getNotifications,
  getPushPublicKey,
  getUnreadCount,
  listPushDevices,
  markAllNotificationsRead,
  markNotificationRead,
  removePushDevice,
  sendTestPush,
  updateNotificationPreferences,
  type PushScope,
} from "./api";
import { notificationKeys } from "./keys";
import { disableBrowserPush, enableBrowserPush } from "./push-client";
import type { NotificationItem, NotificationPreference } from "./schemas";

/** Handles notifications query options. */
export const notificationsQueryOptions = (scope: PushScope = "tenant") =>
  queryOptions({
    queryKey: notificationKeys.list(scope),
    queryFn: ({ signal }) => getNotifications(signal, scope),
    staleTime: 30 * 1000,
  });

/** Handles unread count query options. */
export const unreadCountQueryOptions = (scope: PushScope = "tenant") =>
  queryOptions({
    queryKey: notificationKeys.unreadCount(scope),
    queryFn: ({ signal }) => getUnreadCount(signal, scope),
    staleTime: 15 * 1000,
  });

/** Handles notification preferences query options. */
export const notificationPreferencesQueryOptions = () =>
  queryOptions({
    queryKey: notificationKeys.preferences(),
    queryFn: ({ signal }) => getNotificationPreferences(signal),
    staleTime: 60 * 1000,
  });

/** React hook for notifications. */
export function useNotifications(scope: PushScope = "tenant") {
  return useQuery(notificationsQueryOptions(scope));
}

/** React hook for unread count. */
export function useUnreadCount(scope: PushScope = "tenant") {
  return useQuery(unreadCountQueryOptions(scope));
}

/** React hook for notification preferences. */
export function useNotificationPreferences() {
  return useQuery(notificationPreferencesQueryOptions());
}

/** React hook for mark notification read. */
export function useMarkNotificationRead(scope: PushScope = "tenant") {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => markNotificationRead(id, scope),
    onSuccess: (_, id) => {
      if (scope === "platform") {
        void queryClient.invalidateQueries({ queryKey: notificationKeys.all });
        return;
      }
      queryClient.setQueryData<NotificationItem[]>(notificationKeys.list(), (old = []) =>
        old.map((n) => (n.id === id ? { ...n, read: true, readAt: new Date().toISOString() } : n)),
      );
      void queryClient.invalidateQueries({ queryKey: notificationKeys.unreadCount() });
    },
  });
}

/** React hook for mark all notifications read. */
export function useMarkAllNotificationsRead(scope: PushScope = "tenant") {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (category?: string) => markAllNotificationsRead(category, scope),
    onSuccess: () => {
      if (scope === "platform") {
        void queryClient.invalidateQueries({ queryKey: notificationKeys.all });
        return;
      }
      queryClient.setQueryData<NotificationItem[]>(notificationKeys.list(), (old = []) =>
        old.map((n) => ({ ...n, read: true, readAt: new Date().toISOString() })),
      );
      void queryClient.invalidateQueries({ queryKey: notificationKeys.unreadCount() });
    },
  });
}

/** React hook for archive notification. */
export function useArchiveNotification(scope: PushScope = "tenant") {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => archiveNotification(id, scope),
    onSuccess: (_, id) => {
      if (scope === "platform") {
        void queryClient.invalidateQueries({ queryKey: notificationKeys.all });
        return;
      }
      queryClient.setQueryData<NotificationItem[]>(notificationKeys.list(), (old = []) =>
        old.filter((n) => n.id !== id),
      );
      void queryClient.invalidateQueries({ queryKey: notificationKeys.unreadCount() });
    },
  });
}

/** React hook for delete notification. */
export function useDeleteNotification() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => deleteNotification(id),
    onSuccess: (_, id) => {
      queryClient.setQueryData<NotificationItem[]>(notificationKeys.list(), (old = []) =>
        old.filter((n) => n.id !== id),
      );
      void queryClient.invalidateQueries({ queryKey: notificationKeys.unreadCount() });
    },
  });
}

/** React hook for update notification preferences. */
export function useUpdateNotificationPreferences() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (prefs: NotificationPreference[]) => updateNotificationPreferences(prefs),
    onSuccess: (data) => {
      queryClient.setQueryData(notificationKeys.preferences(), data);
    },
  });
}

/**
 * React hook for push public key.
 */
export function usePushPublicKey(scope: PushScope = "tenant") {
  return useQuery({
    queryKey: notificationKeys.pushPublicKey(scope),
    queryFn: ({ signal }) => getPushPublicKey(scope, signal),
    staleTime: 5 * 60 * 1000,
  });
}

/**
 * React hook for push devices.
 */
export function usePushDevices(scope: PushScope = "tenant") {
  return useQuery({
    queryKey: notificationKeys.pushDevices(scope),
    queryFn: ({ signal }) => listPushDevices(scope, signal),
    staleTime: 30 * 1000,
  });
}

/**
 * React hook for enable browser push.
 */
export function useEnableBrowserPush(scope: PushScope = "tenant") {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => enableBrowserPush(scope),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: notificationKeys.pushDevices(scope) });
    },
  });
}

/**
 * React hook for disable browser push.
 */
export function useDisableBrowserPush(scope: PushScope = "tenant") {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => disableBrowserPush(scope),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: notificationKeys.pushDevices(scope) });
    },
  });
}

/**
 * React hook for remove push device.
 */
export function useRemovePushDevice(scope: PushScope = "tenant") {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (deviceId: string) => removePushDevice(scope, deviceId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: notificationKeys.pushDevices(scope) });
    },
  });
}

/**
 * React hook for send test push.
 */
export function useSendTestPush(scope: PushScope = "tenant") {
  return useMutation({
    mutationFn: () => sendTestPush(scope),
  });
}
