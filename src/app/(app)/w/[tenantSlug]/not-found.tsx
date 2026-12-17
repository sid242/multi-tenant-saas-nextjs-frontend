"use client";

import Link from "next/link";
import { useParams } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Typography } from "@/components/ui/typography";
import { AUTH_ROUTES, ROUTES } from "@/config/routes";

/** Workspace-scoped 404 fallback that keeps users inside their active workspace shell. */
export default function TenantNotFound() {
  const params = useParams<{ tenantSlug?: string }>();
  const dashboardHref = params?.tenantSlug
    ? ROUTES.tenant(params.tenantSlug).DASHBOARD
    : AUTH_ROUTES.SELECT_WORKSPACE;

  return (
    <main id="main" className="grid min-h-[60dvh] place-items-center p-6 text-center">
      <div className="grid gap-4">
        <Typography variant="small" color="muted">
          404
        </Typography>
        <Typography variant="h1" className="text-2xl font-semibold tracking-tight lg:text-2xl">
          Page not found
        </Typography>
        <Typography variant="muted" className="text-base">
          The workspace resource you asked for does not exist or may have moved.
        </Typography>
        <div>
          <Button asChild>
            <Link href={dashboardHref}>Back to workspace</Link>
          </Button>
        </div>
      </div>
    </main>
  );
}
