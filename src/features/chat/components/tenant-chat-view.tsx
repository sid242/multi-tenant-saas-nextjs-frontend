"use client";

import { PageHeader } from "@/components/molecules/page-header";
import {
  hasTenantPermission,
  TENANT_PERMISSIONS,
  TenantPermissionGate,
  useActiveTenant,
  useTenantContext,
} from "@/features/tenants";
import { useCan } from "@/lib/auth/capabilities";

import { ChatWorkspace } from "./chat-workspace";

interface TenantChatViewProps {
  currentUserId: string;
  initialChannelId?: string | null;
}

/** Renders the tenant chat view component. */
export function TenantChatView({ currentUserId, initialChannelId }: TenantChatViewProps) {
  const { activeTenant } = useActiveTenant();
  const { data: context } = useTenantContext(activeTenant?.id);

  const canReadPolicy = useCan("chat", "read", activeTenant?.id);
  const canWritePolicy = useCan("chat", "write", activeTenant?.id);
  const canCreatePolicy = useCan("chat", "create", activeTenant?.id);
  const canUpdatePolicy = useCan("chat", "update", activeTenant?.id);

  const canWrite =
    hasTenantPermission(context?.permissions, TENANT_PERMISSIONS.CHAT_WRITE) && canWritePolicy;
  const canManage =
    hasTenantPermission(context?.permissions, TENANT_PERMISSIONS.CHAT_MANAGE) &&
    (canCreatePolicy || canUpdatePolicy);

  return (
    <TenantPermissionGate permission={TENANT_PERMISSIONS.CHAT_READ}>
      <div className="space-y-4">
        <PageHeader
          title="Team Chat"
          description={`Real-time channels and direct messages for ${activeTenant?.name ?? "your workspace"}.`}
        />

        {activeTenant?.id && !canReadPolicy ? (
          <div className="text-muted-foreground bg-card rounded-xl border p-8 text-center text-sm">
            Your workspace policy does not grant read access to team chat.
          </div>
        ) : null}

        {activeTenant?.id && canReadPolicy && (
          <ChatWorkspace
            scope="tenant"
            scopeId={activeTenant.id}
            currentActorId={currentUserId}
            canWrite={canWrite}
            canManage={canManage}
            initialChannelId={initialChannelId}
          />
        )}
      </div>
    </TenantPermissionGate>
  );
}
