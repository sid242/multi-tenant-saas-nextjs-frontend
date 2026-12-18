"use client";

import Link from "next/link";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { LogOutIcon, SettingsIcon, UserIcon } from "lucide-react";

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
import { useCapabilities } from "@/lib/auth/capabilities";
import { initials } from "@/lib/format";
import { resolveStorageUrl } from "@/lib/storage";
import { resetAllStores } from "@/lib/stores/reset";
import { useTenantHref } from "@/lib/tenancy/use-tenant-href";

import { logout } from "../api";

/** Renders the user menu component. */
export function UserMenu({
  user,
}: {
  user: {
    name?: string | null;
    email?: string | null;
    firstName?: string | null;
    lastName?: string | null;
    avatarUrl?: string | null;
  };
}) {
  const queryClient = useQueryClient();
  const tenantHref = useTenantHref();
  const { data: capabilities } = useCapabilities();
  const roleLabel = capabilities?.roles?.[0];

  const signOut = useMutation({
    mutationFn: logout,
    // A failure shows the default global error toast.
    onSuccess: () => {
      queryClient.clear(); // never leave one user's cached data around for the next
      resetAllStores(); // ...and abort/clear client stores (e.g. in-flight uploads)
      const destination = tenantHref("/login");
      window.location.assign(destination);
    },
  });

  const displayName =
    [user?.firstName, user?.lastName].filter(Boolean).join(" ") ||
    user?.name ||
    user?.email ||
    "User";

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="rounded-full"
          aria-label={`Account menu ${initials(displayName)}`}
        >
          <Avatar aria-hidden="true" className="size-8">
            {user?.avatarUrl ? (
              <AvatarImage src={resolveStorageUrl(user.avatarUrl)} alt={displayName} />
            ) : null}
            <AvatarFallback className="text-xs font-semibold">
              {initials(displayName)}
            </AvatarFallback>
          </Avatar>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56 shadow-lg">
        <DropdownMenuLabel className="grid gap-1">
          <div className="flex items-center justify-between gap-2">
            <span className="truncate font-semibold">{displayName}</span>
            {roleLabel ? (
              <Badge variant="secondary" className="shrink-0 font-mono text-xs uppercase">
                {roleLabel}
              </Badge>
            ) : null}
          </div>
          <span className="text-muted-foreground truncate text-xs font-normal">{user.email}</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href={tenantHref("/settings")} className="flex items-center gap-2">
            <UserIcon className="size-4" /> Profile
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href={tenantHref("/settings")} className="flex items-center gap-2">
            <SettingsIcon className="size-4" /> Settings
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          variant="destructive"
          disabled={signOut.isPending}
          onSelect={() => signOut.mutate()}
          className="text-destructive focus:text-destructive flex items-center gap-2"
        >
          <LogOutIcon className="size-4" /> Log out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
