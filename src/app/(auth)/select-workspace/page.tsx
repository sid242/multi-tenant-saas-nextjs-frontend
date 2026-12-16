"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import {
  AlertCircleIcon,
  ArrowRightIcon,
  Building2Icon,
  Loader2Icon,
  PlusIcon,
  RotateCwIcon,
  SearchIcon,
  ShieldAlertIcon,
  ShieldCheckIcon,
} from "lucide-react";
import { toast } from "sonner";

import { EmptyState } from "@/components/molecules/empty-state";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Typography } from "@/components/ui/typography";
import { AUTH_ROUTES, PLATFORM_ROUTES } from "@/config/routes";
import { logout } from "@/features/identity/auth";
import { useTenants, type Tenant } from "@/features/tenants";
import { resolveStorageUrl } from "@/lib/storage";
import { resetAllStores } from "@/lib/stores/reset";
import { switchWorkspaceOrHandoff } from "@/lib/tenancy/handoff";

function WorkspacePolicyAlert() {
  const searchParams = useSearchParams();
  const blocked = searchParams.get("blocked");
  const tenant = searchParams.get("tenant");
  const reason = searchParams.get("reason");
  if (!blocked && !reason) return null;

  return (
    <Alert variant="destructive">
      <ShieldAlertIcon aria-hidden="true" className="size-4" />
      <AlertTitle>
        {tenant ? `Access blocked for "${tenant}"` : "Workspace access blocked"}
      </AlertTitle>
      <AlertDescription>
        {reason || "Your workspace security policy blocked direct entry to this workspace."}
      </AlertDescription>
    </Alert>
  );
}

/** Renders the select workspace page component. */
export default function SelectWorkspacePage() {
  const { data: tenants, isLoading, isError, refetch } = useTenants();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [search, setSearch] = useState("");
  const queryClient = useQueryClient();
  const term = search.trim().toLowerCase();
  const matches = (tenants ?? []).filter(
    (tenant) =>
      tenant?.name?.toLowerCase().includes(term) || tenant?.slug?.toLowerCase().includes(term),
  );

  const handleSelect = async (tenant: Tenant) => {
    if (!tenant?.id) return;
    setSelectedId(tenant.id);
    try {
      await switchWorkspaceOrHandoff({
        tenant,
        onLocalNavigate: (destination) => {
          resetAllStores();
          window.location.replace(destination);
        },
      });
    } catch {
      toast.error("Could not open the workspace. Try again.");
    } finally {
      setSelectedId(null);
    }
  };

  const handleSignOut = async () => {
    try {
      setIsSigningOut(true);
      await logout();
    } catch {
      // Best-effort logout; clear local session state regardless
    } finally {
      queryClient.clear();
      resetAllStores();
      window.location.replace(AUTH_ROUTES.LOGIN);
    }
  };

  const renderWorkspaceContent = () => {
    if (isLoading) {
      return (
        <div className="text-muted-foreground flex flex-col items-center justify-center py-12">
          <Loader2Icon className="text-primary size-8 animate-spin" />
          <Typography variant="muted" className="mt-3">
            Loading your workspaces…
          </Typography>
        </div>
      );
    }

    if (isError) {
      return (
        <div className="text-muted-foreground flex flex-col items-center justify-center py-8 text-center">
          <AlertCircleIcon className="text-destructive mb-2 size-8" />
          <Typography variant="small" className="leading-normal font-medium">
            Failed to load workspaces
          </Typography>
          <Typography variant="help" className="mt-1">
            An error occurred while fetching your workspaces. Please try again.
          </Typography>
          <Button variant="outline" size="sm" onClick={() => refetch()} className="mt-4 gap-2">
            <RotateCwIcon className="size-3.5" />
            Retry
          </Button>
        </div>
      );
    }

    if (tenants && (tenants?.length ?? 0) > 0) {
      return (
        <div className="space-y-3">
          <div className="relative">
            <SearchIcon
              aria-hidden="true"
              className="text-muted-foreground absolute top-3 left-3 size-4"
            />
            <Input
              type="search"
              aria-label="Search workspaces"
              placeholder="Search by name or slug"
              className="pl-9"
              value={search}
              onChange={(event) => setSearch(event?.target?.value ?? "")}
            />
          </div>
          {matches.length === 0 && (
            <EmptyState
              title="No matching workspaces"
              action={
                <Button variant="outline" size="sm" onClick={() => setSearch("")}>
                  Clear search
                </Button>
              }
            />
          )}
          {matches.map((tenant) => {
            const isSelected = selectedId === tenant?.id;
            return (
              <div
                key={tenant.id}
                className="border-border/80 flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <Avatar className="size-10 rounded-lg">
                    {tenant?.logoUrl && (
                      <AvatarImage src={resolveStorageUrl(tenant.logoUrl)} alt="" />
                    )}
                    <AvatarFallback className="rounded-lg uppercase">
                      {tenant?.name?.slice(0, 2) ?? "WS"}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0">
                    <Typography
                      variant="small"
                      as="p"
                      className="truncate leading-normal font-semibold whitespace-nowrap"
                    >
                      {tenant?.name}
                    </Typography>
                    <Typography variant="help" className="truncate whitespace-nowrap">
                      {tenant?.slug}
                    </Typography>
                  </div>
                </div>
                <div className="ml-auto flex items-center gap-2">
                  <Badge variant="neutral" className="uppercase">
                    {tenant?.plan}
                  </Badge>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    aria-label={`Launch workspace ${tenant.name}`}
                    loading={isSelected}
                    disabled={Boolean(selectedId) || isSigningOut}
                    onClick={() => void handleSelect(tenant)}
                  >
                    Launch Workspace
                    {!isSelected && <ArrowRightIcon aria-hidden="true" />}
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      );
    }

    return (
      <div className="space-y-4 py-6 text-center text-sm">
        <Typography variant="muted">
          You do not have access to any customer workspaces yet.
        </Typography>
        <div className="border-primary/20 bg-primary/5 rounded-xl border p-4 text-left">
          <div className="text-foreground flex items-center gap-2 text-xs font-semibold">
            <ShieldCheckIcon className="text-primary size-4" />
            Are you an internal Platform Staff member?
          </div>
          <Typography variant="help" className="mt-1">
            Platform staff and Super Admins manage infrastructure, subscriptions, and audited tenant
            support sessions through the dedicated Platform Console.
          </Typography>
          <Button variant="default" size="sm" className="mt-3 w-full gap-2" asChild>
            <Link href={PLATFORM_ROUTES.ROOT}>
              <ShieldCheckIcon className="size-3.5" />
              Go to Platform Console
            </Link>
          </Button>
        </div>
      </div>
    );
  };

  return (
    <div className="flex items-center justify-center">
      <Card className="w-full">
        <CardHeader className="text-center">
          <div className="bg-primary/10 text-primary mx-auto mb-3 flex size-12 items-center justify-center rounded-xl">
            <Building2Icon className="size-6" />
          </div>
          <CardTitle className="text-2xl font-bold tracking-tight">Select Workspace</CardTitle>
          <CardDescription>Choose which workspace you want to open to continue.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Suspense fallback={null}>
            <WorkspacePolicyAlert />
          </Suspense>
          {renderWorkspaceContent()}

          <div className="flex items-center justify-between border-t pt-4">
            <Button variant="outline" asChild size="sm">
              <Link href="/onboarding/create-workspace">
                <PlusIcon className="mr-2 size-4" />
                New Workspace
              </Link>
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleSignOut}
              disabled={isSigningOut || Boolean(selectedId)}
            >
              {isSigningOut ? <Loader2Icon className="mr-2 size-4 animate-spin" /> : null}
              Sign Out
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
