import type { Metadata } from "next";
import { headers } from "next/headers";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { RegisterForm } from "@/features/identity/auth";
import { readPlanHintFromSearchParams } from "@/lib/plans/plan-hint";
import { resolvePublicTenant } from "@/lib/server/tenant-resolver";

export const metadata: Metadata = { title: "Create account" };

/** Renders the register page component. */
export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const query = await searchParams;
  const { tenant } = query;
  const planHint = readPlanHintFromSearchParams({
    get: (name) => (typeof query[name] === "string" ? query[name] : null),
  });
  const tenantSlug = typeof tenant === "string" ? tenant : undefined;
  const headerList = await headers();
  const host = headerList.get("host") ?? undefined;

  const resolved = await resolvePublicTenant({ host, slug: tenantSlug });
  const tenantName = resolved?.branding?.companyName || resolved?.tenant?.name;
  const headline: string =
    (resolved?.branding?.authHeadline as string | undefined) ||
    (tenantName ? `Join ${tenantName}` : "Create your account");
  const description: string =
    (resolved?.branding?.authSubtitle as string | undefined) ||
    (tenantName
      ? `Get started with your team at ${tenantName}.`
      : "It only takes a minute to get started.");

  return (
    <Card className="border-border/80 shadow-md">
      <CardHeader>
        <CardTitle className="text-xl font-bold tracking-tight">{headline}</CardTitle>
        <CardDescription className="text-xs leading-relaxed">{description}</CardDescription>
      </CardHeader>
      <CardContent>
        <RegisterForm targetTenant={resolved?.tenant} initialPlanHint={planHint} />
      </CardContent>
    </Card>
  );
}
