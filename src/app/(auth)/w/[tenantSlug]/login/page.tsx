import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, Building2, Lock } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card";
import { Typography } from "@/components/ui/typography";
import { AUTH_ROUTES } from "@/config/routes";
import { LoginForm } from "@/features/identity/auth";
import { TenantLogo, TenantThemeProvider } from "@/features/tenants";
import { resolveTenantBySlug } from "@/lib/tenancy/resolve";

/** Handles generate metadata. */
export async function generateMetadata({
  params,
}: {
  params: Promise<{ tenantSlug: string }>;
}): Promise<Metadata> {
  const { tenantSlug } = await params;
  const resolved = await resolveTenantBySlug(tenantSlug);
  const tenantName = resolved?.branding?.companyName || resolved?.tenant?.name || "Workspace";
  return {
    title: `Sign in to ${tenantName}`,
    description: `Access your dedicated ${tenantName} workspace.`,
  };
}

/** Renders the tenant login page component. */
export default async function TenantLoginPage({
  params,
  searchParams,
}: {
  params: Promise<{ tenantSlug: string }>;
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  const { tenantSlug } = await params;
  const { next } = await searchParams;

  const resolved = await resolveTenantBySlug(tenantSlug);
  if (!resolved || resolved.kind !== "tenant") {
    notFound();
  }

  if (resolved.status === "SUSPENDED" || resolved.status === "DEACTIVATED") {
    redirect(AUTH_ROUTES.TENANT_SUSPENDED);
  }

  const tenantName = resolved.branding?.companyName || resolved.tenant?.name || resolved.name;
  const headline: string =
    (resolved.branding?.authHeadline as string | undefined) ||
    (tenantName ? `Sign in to ${tenantName}` : "Welcome back");
  const description: string =
    (resolved.branding?.authSubtitle as string | undefined) ||
    "Enter your workspace credentials to continue.";

  const primaryColor = resolved.branding?.primaryColor || undefined;

  return (
    <TenantThemeProvider overrideBranding={resolved?.branding ?? null}>
      <div className="motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2 w-full duration-500">
        <Card className="border-border/80 bg-card/95 shadow-specular overflow-hidden rounded-3xl border shadow-xl backdrop-blur-md">
          <div
            aria-hidden="true"
            className="h-1 w-full"
            style={{ backgroundColor: primaryColor || "var(--primary)" }}
          />

          <CardHeader className="space-y-3 px-6 pt-4 pb-2 sm:px-7">
            {/* Compact Workspace Navigation & Verified Slug Pill */}
            <div className="flex items-center justify-between gap-2 text-xs">
              <Link
                href={AUTH_ROUTES.SELECT_WORKSPACE}
                className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1.5 font-medium transition-colors"
              >
                <ArrowLeft className="size-3.5" />
                <span>Switch workspace</span>
              </Link>
              <Badge
                variant="outline"
                className="bg-muted/50 border-border/80 gap-1.5 rounded-full px-2.5 py-0.5 font-mono text-xs"
              >
                <span className="bg-success size-1.5 rounded-full motion-safe:animate-pulse" />
                {resolved.tenant?.slug}
              </Badge>
            </div>

            {/* Compact Centered Brand & Heading */}
            <div className="flex flex-col items-center space-y-2 pt-1 text-center">
              {resolved.branding?.logoUrl ? (
                <TenantLogo
                  variant="full"
                  branding={resolved.branding}
                  tenant={resolved.tenant}
                  showName={false}
                  className="h-10 w-auto max-w-44 object-contain"
                />
              ) : (
                <div
                  className="shadow-specular text-primary-foreground flex size-10 items-center justify-center rounded-xl shadow-sm"
                  style={{
                    backgroundColor: primaryColor || "var(--primary)",
                  }}
                >
                  <Building2 className="text-primary-foreground size-5" />
                </div>
              )}

              <div className="space-y-1">
                <Typography
                  variant="h1"
                  weight="bold"
                  className="text-xl tracking-tight text-balance sm:text-2xl lg:text-2xl"
                >
                  {headline}
                </Typography>
                <CardDescription className="mx-auto max-w-xs text-xs leading-relaxed">
                  {description}
                </CardDescription>
              </div>
            </div>
          </CardHeader>

          <CardContent className="px-6 pt-2 pb-5 sm:px-7">
            <LoginForm
              next={typeof next === "string" ? next : undefined}
              targetTenant={resolved.tenant}
              hideWorkspaceSwitcher
            />
          </CardContent>

          <div className="bg-muted/35 border-border/60 text-muted-foreground flex items-center justify-center gap-2 border-t px-6 py-2.5 text-center font-mono text-xs">
            <Lock className="size-3" />
            <span>Tenant Isolated &bull; Encrypted Session</span>
          </div>
        </Card>
      </div>
    </TenantThemeProvider>
  );
}
