"use client";

import { type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BellRing,
  ExternalLink,
  KeyRound,
  Lock,
  LogOut,
  Shield,
  User,
  UserCog,
} from "lucide-react";

import { type SearchItem } from "@/components/molecules/global-search";
import { StatusBadge } from "@/components/molecules/status-badge";
import { AppShell } from "@/components/organisms/app-shell";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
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
import { useSidebar } from "@/lib/context/sidebar-context";
import { resolveStorageUrl } from "@/lib/storage";
import { cn } from "@/lib/utils";

import { PLATFORM_NAV_GROUPS, type NavGroup } from "../constants";
import { hasPlatformPermission, PLATFORM_PERMISSION_KEYS } from "../permissions";
import { usePlatformLogout, usePlatformMe, useSupportSessions } from "../queries";

function PlatformNavigation({
  groups,
  activeSupportCount,
}: {
  groups: NavGroup[];
  activeSupportCount: number;
}) {
  const pathname = usePathname();
  const { collapsed, isMobile, toggle } = useSidebar();

  const allHrefs = groups.flatMap((group) => group.items.map((item) => item.href));
  const bestMatchHref = allHrefs
    .filter(
      (href) =>
        pathname === href ||
        (href === PLATFORM_ROUTES.DASHBOARD
          ? pathname === PLATFORM_ROUTES.ROOT
          : pathname?.startsWith(href + "/")),
    )
    .sort((a, b) => b.length - a.length)[0];

  return (
    <nav aria-label="Platform navigation" className="space-y-4">
      {groups.map((group) => (
        <div key={group.title} className="space-y-1" role="group" aria-label={group.title}>
          {!collapsed && (
            <p className="text-sidebar-muted px-2 text-xs font-semibold">{group.title}</p>
          )}
          {group.items.map((item) => {
            const active = item.href === bestMatchHref;
            const live = item.href === PLATFORM_ROUTES.SUPPORT_SESSIONS && activeSupportCount > 0;
            const Icon = item.icon;
            const link = (
              <Link
                href={item.href}
                onClick={isMobile ? toggle : undefined}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-sidebar-foreground flex h-10 items-center gap-2 rounded-lg text-sm focus-visible:ring-2 focus-visible:ring-inset",
                  collapsed ? "justify-center" : "px-2.5",
                  active
                    ? "bg-sidebar-accent text-sidebar-accent-foreground font-semibold"
                    : "text-sidebar-foreground",
                )}
              >
                <Icon aria-hidden="true" className="size-4 shrink-0" />
                <span className={collapsed ? "sr-only" : "truncate"}>{item.label}</span>
                {live && (
                  <StatusBadge
                    tone="success"
                    label={activeSupportCount + " live"}
                    className={collapsed ? "sr-only" : "ml-auto"}
                  />
                )}
              </Link>
            );

            return collapsed ? (
              <Tooltip key={item.href}>
                <TooltipTrigger asChild>{link}</TooltipTrigger>
                <TooltipContent side="right">
                  {item.label}
                  {live ? " · " + activeSupportCount + " live" : ""}
                </TooltipContent>
              </Tooltip>
            ) : (
              <div key={item.href}>{link}</div>
            );
          })}
        </div>
      ))}
    </nav>
  );
}

function CustomerWorkspaceLink() {
  const { collapsed, isMobile, toggle } = useSidebar();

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
      <span className={collapsed ? "sr-only" : "truncate"}>Customer workspaces</span>
    </Link>
  );
}

const accountLinks = [
  { href: PLATFORM_ROUTES.ACCOUNT, label: "Edit Profile", icon: UserCog },
  { href: PLATFORM_ROUTES.ACCOUNT + "?tab=security", label: "Change Password", icon: Lock },
  { href: PLATFORM_ROUTES.ACCOUNT + "?tab=2fa", label: "Security & 2FA", icon: KeyRound },
  {
    href: PLATFORM_ROUTES.NOTIFICATIONS,
    label: "Notification inbox",
    icon: BellRing,
  },
];

export function PlatformShell({ children }: { children: ReactNode }) {
  const { data: staff } = usePlatformMe();
  const { mutate: logout, isPending: loggingOut } = usePlatformLogout();
  const visibleGroups = PLATFORM_NAV_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter((item) => hasPlatformPermission(staff, item.permission)),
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
  const pages = visibleGroups.flatMap((group) => group.items);
  const searchItems: SearchItem[] = pages.map((item) => ({
    id: item.href,
    href: item.href,
    title: item.label,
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

  const userMenu = (
    <div className="flex shrink-0 items-center gap-1.5">
      <Button
        variant="outline"
        size="sm"
        className="hidden md:inline-flex"
        loading={loggingOut}
        onClick={() => logout()}
      >
        {!loggingOut && <LogOut aria-hidden="true" />} Sign Out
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
        <DropdownMenuContent align="end" className="w-60">
          <DropdownMenuLabel>
            <p className="truncate">{staff?.displayName ?? "Platform staff"}</p>
            <p className="text-muted-foreground truncate text-xs font-normal">{staff?.email}</p>
            <p className="text-muted-foreground mt-1 text-xs font-normal">
              {staff?.roleName ?? staff?.roleKey}
            </p>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          {accountLinks.map(({ href, label, icon: Icon }) => (
            <DropdownMenuItem asChild key={href}>
              <Link href={href}>
                <Icon aria-hidden="true" className="size-4" />
                {label}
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
      breadcrumbLinks={[...pages.map((item) => item.href), PLATFORM_ROUTES.ACCOUNT]}
      userMenu={userMenu}
      userProfile={<CustomerWorkspaceLink />}
      sidebarHeaderSlot={
        <div className="flex min-w-0 items-center gap-2 pr-1">
          <div className="bg-primary text-primary-foreground flex size-8 shrink-0 items-center justify-center rounded-lg">
            <Shield aria-hidden="true" className="size-4" />
          </div>
          <span className="truncate text-sm font-semibold">Platform Console</span>
        </div>
      }
      navigationSlot={
        <PlatformNavigation groups={visibleGroups} activeSupportCount={activeSupportCount} />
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
