import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { RegisterForm } from "@/features/identity/auth";
import { readPlanHintFromSearchParams } from "@/lib/plans/plan-hint";
import { resolveTenantBySlug } from "@/lib/tenancy/resolve";

export const metadata: Metadata = { title: "Create account" };

/** Renders the tenant register page component. */
export default async function TenantRegisterPage({
  params,
  searchParams,
}: {
  params: Promise<{ tenantSlug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { tenantSlug } = await params;
  const query = await searchParams;
  const planHint = readPlanHintFromSearchParams({
    get: (name) => (typeof query[name] === "string" ? query[name] : null),
  });

  const resolved = await resolveTenantBySlug(tenantSlug);
  if (!resolved || resolved.kind !== "tenant") {
    notFound();
  }

  if (resolved.status === "SUSPENDED" || resolved.status === "DEACTIVATED") {
    redirect("/tenant-suspended");
  }

  const tenantName = resolved.branding?.companyName || resolved.tenant?.name || resolved.name;
  const headline: string =
    (resolved.branding?.authHeadline as string | undefined) ||
    (tenantName ? `Join ${tenantName}` : "Create your account");
  const description: string =
    (resolved.branding?.authSubtitle as string | undefined) ||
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
        <RegisterForm targetTenant={resolved.tenant} initialPlanHint={planHint} />
      </CardContent>
    </Card>
  );
}
