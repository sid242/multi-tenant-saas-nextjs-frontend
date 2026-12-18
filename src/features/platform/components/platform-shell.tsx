"use client";

import { Suspense, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import {
  BellRing,
  ChevronDown,
  ExternalLink,
  KeyRound,
  Lock,
  LogOut,
  Settings,
  Shield,
  User,
  UserCog,
} from "lucide-react";

import { type SearchItem } from "@/components/molecules/global-search";
import { StatusBadge } from "@/components/molecules/status-badge";
import { AppShell } from "@/components/organisms/app-shell";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { AUTH_ROUTES, PLATFORM_ROUTES } from "@/config/routes";
import { NotificationBell } from "@/features/notifications";
import { useSidebar } from "@/lib/context/sidebar-context";
import { useTranslation } from "@/lib/i18n";
import { resolveStorageUrl } from "@/lib/storage";
import { cn } from "@/lib/utils";

import { PLATFORM_NAV_GROUPS, type NavGroup, type NavItemConfig } from "../constants";
import { hasPlatformPermission, PLATFORM_PERMISSION_KEYS } from "../permissions";
import { usePlatformLogout, usePlatformMe, useSupportSessions } from "../queries";

const PLATFORM_LABEL_KEYS: Record<string, string> = {
  "Core & Telemetry": "platformNav.coreTelemetry",
  Overview: "platformNav.overview",
  Workspaces: "platformNav.workspaces",
  "Team Chat": "platformNav.teamChat",
  Tasks: "platformNav.tasks",
  Calendar: "platformNav.calendar",
  "Database Operations": "platformNav.databaseOps",
  "Plans & Tiers": "platformNav.plansTiers",
  "Geo Data": "platformNav.geoData",
  "Billing & Revenue": "platformNav.billingRevenue",
  "Payments & Refunds": "platformNav.paymentsRefunds",
  Invoices: "platformNav.invoices",
  Coupons: "platformNav.coupons",
  Subscriptions: "platformNav.subscriptions",
  CMS: "platformNav.cms",
  Blog: "platformNav.blog",
  "Blog Posts": "platformNav.blogPosts",
  "Media Library": "platformNav.mediaLibrary",
  Categories: "platformNav.categories",
  Tags: "platformNav.tags",
  Authors: "platformNav.authors",
  "Dynamic FAQs": "platformNav.dynamicFaqs",
  Announcements: "platformNav.announcements",
  "Messaging & Templates": "platformNav.messagingTemplates",
  "Email Templates": "platformNav.emailTemplates",
  "WhatsApp Business": "platformNav.whatsapp",
  "Governance & Access": "platformNav.governanceAccess",
  "Staff Directory": "platformNav.staffDirectory",
  "Staff Groups": "platformNav.staffGroups",
  "User Accounts": "platformNav.userAccounts",
  "Roles & Matrix": "platformNav.rolesMatrix",
  "Access Policies": "platformNav.accessPolicies",
  "Customer Support": "platformNav.customerSupport",
  "Support & Feedback": "platformNav.supportFeedback",
  "Support Sessions": "platformNav.supportSessions",
  "Security & Auditing": "platformNav.securityAuditing",
  "Audit Trail": "platformNav.auditTrail",
  "Customer workspaces": "platformNav.customerWorkspaces",
  "Sign Out": "platformNav.signOut",
  "Profile & Identity": "platformNav.accountProfile",
  "Password & Security": "platformNav.accountSecurity",
  "Two-Factor Auth": "platformNav.accountTwoFactor",
  "Notification Settings": "platformNav.notificationSettings",
  "Notification Inbox": "platformNav.notificationInbox",
  "Platform Console": "nav.platform",
};

function isPlatformHrefMatch(href: string, pathname: string, tabParam: string | null): boolean {
  const [basePath, queryStr] = href.split("?");
  const pathMatch =
    pathname === basePath ||
    (basePath === PLATFORM_ROUTES.DASHBOARD
      ? pathname === PLATFORM_ROUTES.ROOT
      : pathname?.startsWith(`${basePath}/`));
  if (!pathMatch) return false;
  if (!queryStr) return true;
  const expectedTab = new URLSearchParams(queryStr).get("tab");
  if (!expectedTab) return true;
  return (tabParam ?? "categories") === expectedTab;
}

function PlatformNavigation({
  groups,
  activeSupportCount,
}: {
  groups: NavGroup[];
  activeSupportCount: number;
}) {
  const { t } = useTranslation();
  const translateLabel = (label: string) =>
    PLATFORM_LABEL_KEYS[label] ? t(PLATFORM_LABEL_KEYS[label]) : label;
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const tabParam = searchParams.get("tab");
  const { collapsed, isMobile, toggle } = useSidebar();
  const [toggledItems, setToggledItems] = useState<Record<string, boolean>>({});

  const allLeafHrefs = groups.flatMap((group) =>
    group.items.flatMap((item) =>
      item.items && item.items.length > 0 ? item.items.map((child) => child.href) : [item.href],
    ),
  );
  const bestMatchHref = allLeafHrefs
    .filter((href) => isPlatformHrefMatch(href, pathname, tabParam))
    .sort((a, b) => b.length - a.length)[0];

  const renderLeafLink = (item: NavItemConfig, isChild = false) => {
    const active = item.href === bestMatchHref;
    const live = item.href === PLATFORM_ROUTES.SUPPORT_SESSIONS && activeSupportCount > 0;
    const Icon = item.icon;
    const translatedLabel = translateLabel(item.label);
    const link = (
      <Link
        href={item.href}
        onClick={isMobile ? toggle : undefined}
        aria-current={active ? "page" : undefined}
        className={cn(
          "hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-sidebar-foreground flex items-center gap-2 rounded-lg text-sm focus-visible:ring-2 focus-visible:ring-inset",
          isChild ? "h-9 px-2.5" : "h-10",
          !isChild && (collapsed ? "justify-center" : "px-2.5"),
          active
            ? "bg-sidebar-accent text-sidebar-accent-foreground font-semibold"
            : "text-sidebar-foreground",
        )}
      >
        <Icon aria-hidden="true" className="size-4 shrink-0" />
        <span className={collapsed && !isChild ? "sr-only" : "truncate"}>{translatedLabel}</span>
        {live && (
          <StatusBadge
            tone="success"
            label={activeSupportCount + " live"}
            className={collapsed ? "sr-only" : "ml-auto"}
          />
        )}
      </Link>
    );

    return collapsed && !isChild ? (
      <Tooltip key={item.href}>
        <TooltipTrigger asChild>{link}</TooltipTrigger>
        <TooltipContent side="right">
          {translatedLabel}
          {live ? " · " + activeSupportCount + " live" : ""}
        </TooltipContent>
      </Tooltip>
    ) : (
      <div key={item.href}>{link}</div>
    );
  };

  return (
    <nav aria-label="Platform navigation" className="space-y-4">
      {groups.map((group) => (
        <div
          key={group.title}
          className="space-y-1"
          role="group"
          aria-label={translateLabel(group.title)}
        >
          {!collapsed && (
            <p className="text-sidebar-muted px-2 text-xs font-semibold">
              {translateLabel(group.title)}
            </p>
          )}
          {group.items.map((item) => {
            if (!item.items || item.items.length === 0) {
              return renderLeafLink(item);
            }

            const hasActiveChild = item.items.some((child) => child.href === bestMatchHref);
            const isOpen = toggledItems[item.label] ?? hasActiveChild;
            const Icon = item.icon;
            const translatedItemLabel = translateLabel(item.label);

            if (collapsed) {
              return (
                <DropdownMenu key={item.label}>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <DropdownMenuTrigger asChild>
                        <button
                          type="button"
                          aria-label={translatedItemLabel}
                          className={cn(
                            "hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-sidebar-foreground flex h-10 w-full items-center justify-center rounded-lg text-sm focus-visible:ring-2 focus-visible:ring-inset",
                            hasActiveChild
                              ? "bg-sidebar-accent text-sidebar-accent-foreground font-semibold"
                              : "text-sidebar-foreground",
                          )}
                        >
                          <Icon aria-hidden="true" className="size-4 shrink-0" />
                        </button>
                      </DropdownMenuTrigger>
                    </TooltipTrigger>
                    <TooltipContent side="right">{translatedItemLabel}</TooltipContent>
                  </Tooltip>
                  <DropdownMenuContent side="right" align="start" className="w-48">
                    <DropdownMenuLabel>{translatedItemLabel}</DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    {item.items.map((child) => {
                      const ChildIcon = child.icon;
                      return (
                        <DropdownMenuItem asChild key={child.href}>
                          <Link href={child.href} onClick={isMobile ? toggle : undefined}>
                            <ChildIcon aria-hidden="true" className="size-4" />
                            {translateLabel(child.label)}
                          </Link>
                        </DropdownMenuItem>
                      );
                    })}
                  </DropdownMenuContent>
                </DropdownMenu>
              );
            }

            return (
              <div key={item.label} className="space-y-1">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setToggledItems((prev) => ({ ...prev, [item.label]: !isOpen }))}
                  className={cn(
                    "hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-sidebar-foreground flex h-10 w-full items-center gap-2 rounded-lg px-2.5 text-sm focus-visible:ring-2 focus-visible:ring-inset",
                    hasActiveChild
                      ? "text-sidebar-accent-foreground font-semibold"
                      : "text-sidebar-foreground",
                  )}
                >
                  <Icon aria-hidden="true" className="size-4 shrink-0" />
                  <span className="flex-1 truncate text-left">{translatedItemLabel}</span>
                  <ChevronDown
                    aria-hidden="true"
                    className={cn(
                      "size-4 shrink-0 transition-transform",
                      isOpen ? "rotate-180" : "",
                    )}
                  />
                </button>
                {isOpen && (
                  <div className="border-sidebar-border ml-4 space-y-1 border-l pl-2">
                    {item.items.map((child) => renderLeafLink(child, true))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ))}
    </nav>
  );
}

function CustomerWorkspaceLink() {
  const { collapsed, isMobile, toggle } = useSidebar();
  const { t } = useTranslation();

  return (
    <Link
      href={AUTH_ROUTES.SELECT_WORKSPACE}
      onClick={isMobile ? toggle : undefined}
      className={cn(
        "hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-sidebar-foreground flex h-10 items-center gap-2 rounded-lg text-sm focus-visible:ring-2 focus-visible:ring-inset",
        collapsed ? "justify-center" : "px-2.5",
      )}
    >
      <ExternalLink aria-hidden="true" className="size-4 shrink-0" />
      <span className={collapsed ? "sr-only" : "truncate"}>
        {t("platformNav.customerWorkspaces")}
      </span>
    </Link>
  );
}

const accountLinks = [
  { href: PLATFORM_ROUTES.ACCOUNT, label: "Profile & Identity", icon: UserCog },
  { href: PLATFORM_ROUTES.ACCOUNT + "?tab=security", label: "Password & Security", icon: Lock },
  { href: PLATFORM_ROUTES.ACCOUNT + "?tab=2fa", label: "Two-Factor Auth", icon: KeyRound },
  {
    href: PLATFORM_ROUTES.SETTINGS_NOTIFICATIONS,
    label: "Notification Settings",
    icon: Settings,
  },
  {
    href: PLATFORM_ROUTES.NOTIFICATIONS,
    label: "Notification Inbox",
    icon: BellRing,
  },
];

export function PlatformShell({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const translateLabel = (label: string) =>
    PLATFORM_LABEL_KEYS[label] ? t(PLATFORM_LABEL_KEYS[label]) : label;
  const { data: staff } = usePlatformMe();
  const { mutate: logout, isPending: loggingOut } = usePlatformLogout();
  const visibleGroups = PLATFORM_NAV_GROUPS.map((group) => ({
    ...group,
    items: group.items
      .filter((item) => hasPlatformPermission(staff, item.permission))
      .map((item) =>
        item.items
          ? {
              ...item,
              items: item.items.filter((child) => hasPlatformPermission(staff, child.permission)),
            }
          : item,
      )
      .filter((item) => !item.items || item.items.length > 0),
  })).filter((group) => group.items.length > 0);

  const canInspectSupport = hasPlatformPermission(staff, [
    PLATFORM_PERMISSION_KEYS.SUPPORT_START,
    PLATFORM_PERMISSION_KEYS.SUPPORT_END,
  ]);
  const { data: sessions } = useSupportSessions(
    { page: 1, limit: 10 },
    { enabled: canInspectSupport },
  );
  const activeSupportCount = canInspectSupport
    ? (sessions?.items ?? []).filter((session) => session?.status === "ACTIVE").length
    : 0;
  const pages = visibleGroups.flatMap((group) =>
    group.items.flatMap((item) => (item.items && item.items.length > 0 ? item.items : [item])),
  );
  const searchItems: SearchItem[] = pages.map((item) => ({
    id: item.href,
    href: item.href,
    title: translateLabel(item.label),
    subtitle: item.description,
    category: "Pages",
  }));

  if (hasPlatformPermission(staff, PLATFORM_PERMISSION_KEYS.TENANTS_MANAGE)) {
    searchItems.push({
      id: PLATFORM_ROUTES.TENANT_NEW,
      href: PLATFORM_ROUTES.TENANT_NEW,
      title: "Provision workspace",
      category: "Actions",
    });
  }
  if (hasPlatformPermission(staff, PLATFORM_PERMISSION_KEYS.SUPPORT_START)) {
    searchItems.push({
      id: PLATFORM_ROUTES.SUPPORT_SESSION_NEW,
      href: PLATFORM_ROUTES.SUPPORT_SESSION_NEW,
      title: "Start support session",
      category: "Actions",
    });
  }
  searchItems.push(
    {
      id: PLATFORM_ROUTES.ACCOUNT,
      href: PLATFORM_ROUTES.ACCOUNT,
      title: "Profile & Account Settings",
      subtitle: "Identity, password & two-factor authentication",
      category: "Pages",
    },
    {
      id: PLATFORM_ROUTES.SETTINGS_NOTIFICATIONS,
      href: PLATFORM_ROUTES.SETTINGS_NOTIFICATIONS,
      title: "Notification Settings",
      subtitle: "Web Push alerts & registered devices",
      category: "Pages",
    },
  );

  const userMenu = (
    <div className="flex shrink-0 items-center gap-1.5">
      <Button
        variant="outline"
        size="sm"
        className="hidden md:inline-flex"
        loading={loggingOut}
        onClick={() => logout()}
      >
        {!loggingOut && <LogOut aria-hidden="true" />} {t("platformNav.signOut")}
      </Button>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button size="icon-sm" variant="ghost" aria-label="Platform staff account">
            <Avatar aria-hidden="true" className="size-7">
              {staff?.avatarUrl && <AvatarImage src={resolveStorageUrl(staff.avatarUrl)} alt="" />}
              <AvatarFallback className="bg-primary text-primary-foreground">
                {staff?.displayName?.charAt(0).toUpperCase() || (
                  <User aria-hidden="true" className="size-4" />
                )}
              </AvatarFallback>
            </Avatar>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-64">
          <DropdownMenuLabel className="space-y-1">
            <p className="truncate font-semibold">{staff?.displayName ?? "Platform staff"}</p>
            <p className="text-muted-foreground truncate text-xs font-normal">{staff?.email}</p>
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <Badge variant="secondary" className="text-[11px] font-medium">
                {staff?.roleName ?? staff?.roleKey ?? "Operator"}
              </Badge>
              {staff?.jobTitle ? (
                <span className="text-muted-foreground truncate text-xs font-normal">
                  {staff.jobTitle}
                </span>
              ) : null}
            </div>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          {accountLinks.map(({ href, label, icon: Icon }) => (
            <DropdownMenuItem asChild key={href}>
              <Link href={href}>
                <Icon aria-hidden="true" className="size-4" />
                {translateLabel(label)}
              </Link>
            </DropdownMenuItem>
          ))}
          <DropdownMenuSeparator />
          <DropdownMenuItem
            disabled={loggingOut}
            onSelect={() => logout()}
            className="text-destructive"
          >
            <LogOut aria-hidden="true" className="size-4" />
            {loggingOut ? "Signing out…" : "Sign Out of Platform"}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );

  return (
    <AppShell
      surface="platform"
      searchScope={staff?.id}
      platformSearchItems={searchItems}
      breadcrumbLinks={[
        ...pages.map((item) => item.href.split("?")[0] ?? item.href),
        PLATFORM_ROUTES.ACCOUNT,
        PLATFORM_ROUTES.NOTIFICATIONS,
        PLATFORM_ROUTES.SETTINGS_NOTIFICATIONS,
      ]}
      notifications={<NotificationBell scope="platform" />}
      userMenu={userMenu}
      userProfile={<CustomerWorkspaceLink />}
      sidebarHeaderSlot={
        <div className="flex min-w-0 items-center gap-2 pr-1">
          <div className="bg-primary text-primary-foreground flex size-8 shrink-0 items-center justify-center rounded-lg">
            <Shield aria-hidden="true" className="size-4" />
          </div>
          <span className="truncate text-sm font-semibold">{t("nav.platform")}</span>
        </div>
      }
      navigationSlot={
        <Suspense fallback={null}>
          <PlatformNavigation groups={visibleGroups} activeSupportCount={activeSupportCount} />
        </Suspense>
      }
      headerSlot={
        activeSupportCount > 0 ? (
          <StatusBadge tone="success" label={activeSupportCount + " live support sessions"} />
        ) : undefined
      }
    >
      {children}
    </AppShell>
  );
}
