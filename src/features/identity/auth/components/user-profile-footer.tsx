"use client";

import Link from "next/link";
import { PanelLeftCloseIcon, PanelLeftOpenIcon } from "lucide-react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useCapabilities } from "@/lib/auth/capabilities";
import { useSidebar } from "@/lib/context/sidebar-context";
import { initials } from "@/lib/format";
import { resolveStorageUrl } from "@/lib/storage";
import { useTenantHref } from "@/lib/tenancy/use-tenant-href";

interface UserProfileFooterProps {
  user: {
    name?: string | null;
    email?: string | null;
    firstName?: string | null;
    lastName?: string | null;
    avatarUrl?: string | null;
  };
  collapsed?: boolean;
  onToggleCollapse?: () => void;
}

/** Renders the user profile footer component. */
export function UserProfileFooter({
  user,
  collapsed: propCollapsed,
  onToggleCollapse,
}: UserProfileFooterProps) {
  const sidebar = useSidebar();
  const tenantHref = useTenantHref();
  const { data: capabilities } = useCapabilities();
  const roleLabel = capabilities?.roles?.[0];
  const collapsed = propCollapsed ?? sidebar.collapsed;
  const toggle = onToggleCollapse ?? sidebar.toggle;
  const displayName =
    [user?.firstName, user?.lastName].filter(Boolean).join(" ") ||
    user?.name ||
    user?.email ||
    "User";

  if (collapsed) {
    return (
      <div className="flex flex-col items-center gap-2">
        <Tooltip>
          <TooltipTrigger asChild>
            <Link href={tenantHref("/settings")}>
              <Avatar className="border-sidebar-border size-8 border transition-opacity hover:opacity-80">
                {user?.avatarUrl ? (
                  <AvatarImage src={resolveStorageUrl(user.avatarUrl)} alt={displayName} />
                ) : null}
                <AvatarFallback className="bg-sidebar-accent text-sidebar-foreground text-xs font-semibold">
                  {initials(displayName)}
                </AvatarFallback>
              </Avatar>
            </Link>
          </TooltipTrigger>
          <TooltipContent side="right">
            <p className="font-medium">{displayName}</p>
            <p className="text-muted-foreground text-xs">{user?.email}</p>
          </TooltipContent>
        </Tooltip>

        {toggle && (
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                onClick={toggle}
                aria-label="Expand sidebar"
                className="text-sidebar-foreground/60 hover:text-sidebar-foreground hover:bg-sidebar-accent size-8"
              >
                <PanelLeftOpenIcon className="size-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="right">Expand sidebar</TooltipContent>
          </Tooltip>
        )}
      </div>
    );
  }

  return (
    <div className="border-sidebar-border bg-sidebar-accent/30 flex items-center justify-between gap-2 rounded-lg border p-2">
      <Link
        href={tenantHref("/settings")}
        className="flex min-w-0 flex-1 items-center gap-2.5 transition-opacity hover:opacity-80"
      >
        <Avatar className="border-sidebar-border size-8 shrink-0 border">
          {user?.avatarUrl ? (
            <AvatarImage src={resolveStorageUrl(user.avatarUrl)} alt={displayName} />
          ) : null}
          <AvatarFallback className="bg-sidebar-accent text-sidebar-foreground text-xs font-semibold">
            {initials(displayName)}
          </AvatarFallback>
        </Avatar>
        <div className="grid min-w-0 text-left leading-tight">
          <div className="flex items-center gap-1.5">
            <span className="text-sidebar-foreground truncate text-xs font-semibold">
              {displayName}
            </span>
            {roleLabel ? (
              <Badge variant="secondary" className="h-4 px-1 font-mono text-xs uppercase">
                {roleLabel}
              </Badge>
            ) : null}
          </div>
          <span className="text-sidebar-foreground/60 truncate text-xs">{user?.email}</span>
        </div>
      </Link>

      {toggle && (
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              onClick={toggle}
              aria-label="Collapse sidebar"
              className="text-sidebar-foreground/60 hover:text-sidebar-foreground hover:bg-sidebar-accent size-7 shrink-0"
            >
              <PanelLeftCloseIcon className="size-4" />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="right">Collapse sidebar</TooltipContent>
        </Tooltip>
      )}
    </div>
  );
}
