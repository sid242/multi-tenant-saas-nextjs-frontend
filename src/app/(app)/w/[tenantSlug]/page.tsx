import { redirect } from "next/navigation";

/** Renders the tenant root page component. */
export default async function TenantRootPage({
  params,
}: {
  params: Promise<{ tenantSlug: string }>;
}) {
  const { tenantSlug } = await params;
  redirect(`/w/${tenantSlug}/dashboard`);
}
