import type { Metadata } from "next";
import { headers } from "next/headers";
import { Building2, Lock, ShieldCheck } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card";
import { Typography } from "@/components/ui/typography";
import { LoginForm } from "@/features/identity/auth";
import { resolvePublicTenant } from "@/lib/server/tenant-resolver";

export const metadata: Metadata = { title: "Sign in" };

const LOGIN_ERROR_MESSAGES: Record<string, string> = {
  sso_failed:
    "Sign-in with your identity provider was not completed. Try again, or contact your workspace admin.",
  handoff_failed: "We could not finish signing you in. Please try again.",
};

/** Renders the login page component. */
export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{
    next?: string | string[];
    tenant?: string | string[];
    error?: string | string[];
  }>;
}) {
  const { next, tenant, error } = await searchParams;
  const notice = typeof error === "string" ? LOGIN_ERROR_MESSAGES[error] : undefined;
  const tenantSlug = typeof tenant === "string" ? tenant : undefined;
  const headerList = await headers();
  const host = headerList.get("host") ?? undefined;

  const resolved = await resolvePublicTenant({ host, slug: tenantSlug });
  const tenantName = resolved?.branding?.companyName || resolved?.tenant?.name;
  const headline: string =
    (resolved?.branding?.authHeadline as string | undefined) ||
    (tenantName ? `Sign in to ${tenantName}` : "Welcome back");
  const description: string =
    (resolved?.branding?.authSubtitle as string | undefined) ||
    "Enter your credentials to access your workspace.";

  return (
    <div className="motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2 w-full duration-500">
      <Card className="border-border/80 bg-card/95 shadow-specular overflow-hidden rounded-3xl border shadow-xl backdrop-blur-md">
        <div aria-hidden="true" className="bg-primary h-1 w-full" />
        <CardHeader className="space-y-3 px-6 pt-5 pb-2 text-center sm:px-7">
          <div className="flex justify-center">
            <div className="bg-primary/10 text-primary border-primary/20 flex size-11 items-center justify-center rounded-xl border shadow-xs">
              <Building2 className="size-5" />
            </div>
          </div>
          <div className="space-y-1.5">
            {resolved?.tenant?.slug && (
              <div className="flex justify-center">
                <Badge
                  variant="outline"
                  className="bg-muted/50 border-border/80 gap-1.5 rounded-full px-3 py-0.5 font-mono text-xs"
                >
                  <ShieldCheck className="text-success size-3" />
                  {resolved.tenant.slug}
                </Badge>
              </div>
            )}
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
        </CardHeader>
        <CardContent className="px-6 pt-2 pb-5 sm:px-7">
          <LoginForm
            next={typeof next === "string" ? next : undefined}
            notice={notice}
            targetTenant={resolved?.tenant}
          />
        </CardContent>
        <div className="bg-muted/35 border-border/60 text-muted-foreground flex items-center justify-center gap-2 border-t px-6 py-2.5 text-center font-mono text-xs">
          <Lock className="size-3" />
          <span>End-to-End Encrypted &bull; Tenant Isolation</span>
        </div>
      </Card>
    </div>
  );
}
