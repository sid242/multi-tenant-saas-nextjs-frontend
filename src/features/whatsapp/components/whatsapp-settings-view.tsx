"use client";

import { useQuery } from "@tanstack/react-query";
import {
  BarChart3Icon,
  InboxIcon,
  LayoutDashboardIcon,
  MegaphoneIcon,
  MessageSquareIcon,
  PhoneCallIcon,
  Settings2Icon,
  UsersIcon,
} from "lucide-react";

import { AccessRestrictedState } from "@/components/molecules/access-restricted-state";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  WHATSAPP_SETTINGS_PERMISSIONS,
  WHATSAPP_TAB_PERMISSIONS,
  type WhatsAppTab,
} from "@/config/permissions";
import { hasTenantPermission, TenantPermissionGate, useTenantContext } from "@/features/tenants";
import { useCan } from "@/lib/auth/capabilities";
import { usePersistedTab } from "@/lib/hooks";
import { useTranslation } from "@/lib/i18n";

import { whatsAppOverviewQueryOptions } from "../queries";
import { WhatsAppAccountTab } from "./whatsapp-account-tab";
import { WhatsAppCampaignsTab } from "./whatsapp-campaigns-tab";
import { WhatsAppContactsTab } from "./whatsapp-contacts-tab";
import { WhatsAppConversationsTab } from "./whatsapp-conversations-tab";
import { WhatsAppMessagesTab } from "./whatsapp-messages-tab";
import { WhatsAppOverviewTab } from "./whatsapp-overview-tab";
import { WhatsAppPhoneNumbersTab } from "./whatsapp-phone-numbers-tab";
import { WhatsAppTemplatesTab } from "./whatsapp-templates-tab";
import { WhatsAppUsageTab } from "./whatsapp-usage-tab";

const tabs = [
  { id: "overview", label: "whatsapp.overview", icon: LayoutDashboardIcon },
  { id: "account", label: "whatsapp.account", icon: Settings2Icon, Content: WhatsAppAccountTab },
  {
    id: "phone-numbers",
    label: "whatsapp.phoneNumbers",
    icon: PhoneCallIcon,
    Content: WhatsAppPhoneNumbersTab,
  },
  {
    id: "templates",
    label: "whatsapp.templates",
    icon: MessageSquareIcon,
    Content: WhatsAppTemplatesTab,
  },
  {
    id: "conversations",
    label: "whatsapp.inbox",
    icon: InboxIcon,
    Content: WhatsAppConversationsTab,
  },
  {
    id: "messages",
    label: "whatsapp.composeLogs",
    icon: MessageSquareIcon,
    Content: WhatsAppMessagesTab,
  },
  {
    id: "campaigns",
    label: "whatsapp.campaigns",
    icon: MegaphoneIcon,
    Content: WhatsAppCampaignsTab,
  },
  { id: "contacts", label: "whatsapp.contacts", icon: UsersIcon, Content: WhatsAppContactsTab },
  { id: "usage", label: "whatsapp.usageBilling", icon: BarChart3Icon, Content: WhatsAppUsageTab },
] as const;

/** Renders the WhatsApp settings view component. */
export function WhatsAppSettingsView() {
  return (
    <TenantPermissionGate permission={WHATSAPP_SETTINGS_PERMISSIONS}>
      <WhatsAppSettingsTabs />
    </TenantPermissionGate>
  );
}

function WhatsAppSettingsTabs() {
  const { t } = useTranslation();
  const { data: context } = useTenantContext();
  const templatesAllowed = useCan("whatsapp-templates", "read");
  const campaignsAllowed = useCan("whatsapp-campaigns", "read");
  const conversationsAllowed = useCan("whatsapp-conversations", "read");
  const usageAllowed = useCan("whatsapp-usage", "read");
  const accountsAllowed = useCan("whatsapp-accounts", "read");
  const policyAllows = (tab: WhatsAppTab) =>
    tab === "templates"
      ? templatesAllowed
      : tab === "campaigns"
        ? campaignsAllowed
        : tab === "conversations" || tab === "messages"
          ? conversationsAllowed
          : tab === "usage"
            ? usageAllowed
            : tab === "account" || tab === "overview" || tab === "phone-numbers"
              ? accountsAllowed
              : true;
  const canAccess = (tab: WhatsAppTab) =>
    hasTenantPermission(context?.permissions, WHATSAPP_TAB_PERMISSIONS[tab]) && policyAllows(tab);
  const visibleTabs = tabs.filter((tab) => canAccess(tab?.id));
  const { data: inbox } = useQuery({
    ...whatsAppOverviewQueryOptions(),
    enabled: canAccess("conversations"),
  });
  const allowedTabIds = visibleTabs.map((t) => t.id);

  const [activeTab, setActiveTab] = usePersistedTab<WhatsAppTab>({
    paramName: "tab",
    defaultTab: "overview",
    allowedTabs: allowedTabIds,
    storageKey: "whatsapp_active_tab",
  });

  const navigate = (value: string) => {
    setActiveTab(value as WhatsAppTab);
  };

  if (!activeTab || visibleTabs.length === 0)
    return (
      <AccessRestrictedState description="No WhatsApp sections are available for your current permissions." />
    );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{t("whatsapp.title")}</h1>
        <p className="text-muted-foreground text-sm">{t("whatsapp.description")}</p>
      </div>
      <Tabs
        value={activeTab}
        onValueChange={navigate}
        orientation="vertical"
        className="gap-6 md:flex-row"
      >
        <TabsList
          aria-label={t("whatsapp.title")}
          className="bg-muted/60 h-auto w-full shrink-0 flex-col items-stretch gap-1 overflow-visible p-2 md:w-56"
        >
          {[
            { label: "Operations", ids: ["overview", "conversations", "campaigns", "contacts"] },
            {
              label: "Assets & Setup",
              ids: ["templates", "messages", "phone-numbers", "account", "usage"],
            },
          ].map((group) => {
            const groupTabs = visibleTabs.filter((tab) => group.ids.includes(tab.id));
            if (groupTabs.length === 0) return null;
            return (
              <div
                key={group.label}
                role="group"
                aria-label={group.label}
                className="flex flex-col gap-1"
              >
                <span
                  aria-hidden="true"
                  className="text-muted-foreground px-3 pt-2 text-xs font-semibold"
                >
                  {group.label}
                </span>
                {groupTabs.map(({ id, label, icon: Icon }) => (
                  <TabsTrigger
                    key={id}
                    value={id}
                    className="data-[state=active]:bg-background justify-start gap-1.5"
                  >
                    <Icon aria-hidden="true" className="size-4 shrink-0" />
                    <span>{t(label)}</span>
                    {id === "conversations" && (inbox?.unreadCount ?? 0) > 0 && (
                      <span
                        className="bg-destructive text-destructive-foreground ml-auto rounded-full px-2 text-xs tabular-nums"
                        aria-label={`${inbox?.unreadCount} unread messages`}
                      >
                        {inbox?.unreadCount}
                      </span>
                    )}
                  </TabsTrigger>
                ))}
              </div>
            );
          })}
        </TabsList>
        {visibleTabs.map((tab) => (
          <TabsContent key={tab?.id} value={tab?.id}>
            {"Content" in tab ? (
              <tab.Content />
            ) : (
              <WhatsAppOverviewTab onNavigate={navigate} canAccess={canAccess} />
            )}
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}
