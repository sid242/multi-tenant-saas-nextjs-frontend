import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { AUTH_ROUTES } from "@/config/routes";
import type { Tenant } from "@/features/tenants/schemas";
import { ACCESS_COOKIE } from "@/lib/auth/constants";
import { backendJson } from "@/lib/query/server";

export default async function UnprefixedSettingsRedirectPage({
  params,
}: {
  params: Promise<{ slug?: string[] }>;
}) {
  const { slug } = await params;
  const suffix = slug && slug.length > 0 ? `/${slug.join("/")}` : "";
  const cookieStore = await cookies();
  const accessToken = cookieStore.get(ACCESS_COOKIE)?.value;

  if (!accessToken) {
    redirect(`${AUTH_ROUTES.LOGIN}?next=${encodeURIComponent(`/settings${suffix}`)}`);
  }

  let tenants: Tenant[] = [];
  try {
    const list = await backendJson<Tenant[]>("/tenants", accessToken);
    tenants = Array.isArray(list) ? list : [];
  } catch {
    tenants = [];
  }

  const targetTenant = tenants.find((t) => Boolean(t.slug)) ?? tenants[0];
  if (targetTenant?.slug) {
    redirect(`/w/${targetTenant.slug}/settings${suffix}`);
  }

  redirect(tenants.length > 0 ? AUTH_ROUTES.SELECT_WORKSPACE : AUTH_ROUTES.CREATE_WORKSPACE);
}
