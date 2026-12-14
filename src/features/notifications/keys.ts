export const notificationKeys = {
  all: ["notifications"] as const,
  inbox: (
    status: "all" | "unread" | "archived",
    scope: "tenant" | "platform" = "tenant",
    type = "",
  ) => [...notificationKeys.all, "inbox", scope, status, type] as const,
  list: (scope: "tenant" | "platform" = "tenant") =>
    [...notificationKeys.all, "list", scope] as const,
  unreadCount: (scope: "tenant" | "platform" = "tenant") =>
    [...notificationKeys.all, "unread-count", scope] as const,
  preferences: () => [...notificationKeys.all, "preferences"] as const,
  pushPublicKey: (scope: "tenant" | "platform") =>
    [...notificationKeys.all, "push-public-key", scope] as const,
  pushDevices: (scope: "tenant" | "platform") =>
    [...notificationKeys.all, "push-devices", scope] as const,
};
