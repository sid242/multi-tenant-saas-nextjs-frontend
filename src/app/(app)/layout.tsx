import { type ReactNode } from "react";
import { cookies, headers } from "next/headers";
import { dehydrate, HydrationBoundary } from "@tanstack/react-query";

import { AppShell } from "@/components/organisms/app-shell";
import { AnnouncementBanner, ChangelogDrawer } from "@/features/announcements";
import { ImpersonationBanner, UserMenu, UserProfileFooter } from "@/features/identity/auth";
import { NotificationBell } from "@/features/notifications";
import { SupportSessionBanner } from "@/features/platform";
import { CookieBanner } from "@/features/privacy";
import { ConnectionStatus, SocketProvider } from "@/features/realtime";
import { TenantSidebarNav, TenantSwitcher, TenantThemeProvider } from "@/features/tenants";
import { tenantKeys } from "@/features/tenants/keys";
import type { Tenant, TenantBranding, TenantContext } from "@/features/tenants/schemas";
import { ACCESS_COOKIE } from "@/lib/auth/constants";
import { tenantSlugFromPath } from "@/lib/auth/paths";
import { isImpersonating, requireUser } from "@/lib/auth/session";
import { backendJson, getServerQueryClient } from "@/lib/query/server";

/** Renders the app layout component. */
export default async function AppLayout({ children }: { children: ReactNode }) {
  const user = await requireUser(); // refreshes the session or redirects to /login
  const impersonating = await isImpersonating();
  const cookieStore = await cookies();
  const headerList = await headers();
  const accessToken = cookieStore.get(ACCESS_COOKIE)?.value;
  const xPathname = headerList.get("x-pathname") ?? "";
  const tenantSlug =
    headerList.get("x-tenant-slug") ?? tenantSlugFromPath(xPathname) ?? undefined;

  const queryClient = getServerQueryClient();
  if (accessToken) {
    let tenants: Tenant[] = [];
    try {
      const list = await backendJson<Tenant[]>("/tenants", accessToken);
      tenants = Array.isArray(list) ? list : [];
      queryClient.setQueryData(tenantKeys.list(), tenants);
    } catch {
      // Let client retry cleanly if backend prefetch fails
    }

    if (tenantSlug) {
      const matched = tenants.find((t) => t.slug === tenantSlug || t.id === tenantSlug);
      const contextPromise = backendJson<TenantContext>(
        `/tenants/${encodeURIComponent(tenantSlug)}/context`,
        accessToken,
      )
        .then((ctx) => {
          queryClient.setQueryData(tenantKeys.context(tenantSlug), ctx);
          if (matched?.id) {
            queryClient.setQueryData(tenantKeys.context(matched.id), ctx);
          }
        })
        .catch(() => {});

      const brandingPromise = matched?.id
        ? backendJson<TenantBranding | null>(
            `/tenants/${encodeURIComponent(matched.id)}/branding`,
            accessToken,
          )
            .then((branding) => {
              queryClient.setQueryData(tenantKeys.branding(matched.id), branding);
            })
            .catch(() => {})
        : Promise.resolve();

      await Promise.all([contextPromise, brandingPromise]);
    }
  }

  const topBanner = (
    <>
      <AnnouncementBanner />
      {user.support ? (
        <SupportSessionBanner
          sessionId={user.support.id}
          tenantSlug={user.support.tenantSlug}
          scope={user.support.scope}
          expiresAt={user.support.expiresAt}
        />
      ) : impersonating ? (
        <ImpersonationBanner userName={`${user.firstName} ${user.lastName}`.trim()} />
      ) : null}
    </>
  );

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <SocketProvider support={Boolean(user.support)}>
        <TenantThemeProvider waitForReady>
          <AppShell
            searchScope={user.support ? user.id + ":" + user.support.id : user.id}
            userMenu={<UserMenu user={user} />}
            userProfile={<UserProfileFooter user={user} />}
            tenantSwitcher={user.support ? undefined : <TenantSwitcher />}
            notifications={<NotificationBell />}
            headerSlot={
              <div className="flex items-center gap-2">
                <ChangelogDrawer />
                <ConnectionStatus />
              </div>
            }
            topBanner={topBanner}
            navigationSlot={<TenantSidebarNav />}
          >
            {children}
            <CookieBanner />
          </AppShell>
        </TenantThemeProvider>
      </SocketProvider>
    </HydrationBoundary>
  );
}
