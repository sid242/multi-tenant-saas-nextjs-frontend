import type { Metadata } from "next";

import { PLATFORM_PERMISSION_KEYS } from "@/config/permissions";
import { PlatformPermissionGate, TenantInspector } from "@/features/platform";

export const metadata: Metadata = {
  title: "Workspace Inspector | Platform Operator Portal",
  description: "Detailed tenant organization profile, database pool, and subscription allocation.",
};

interface TenantDetailPageProps {
  params: Promise<{ id: string }>;
}

/** Renders the tenant detail page component. */
export default async function TenantDetailPage({ params }: TenantDetailPageProps) {
  const { id } = await params;

  return (
    <PlatformPermissionGate permission={PLATFORM_PERMISSION_KEYS.TENANTS_READ}>
      <TenantInspector tenantId={id} />
    </PlatformPermissionGate>
  );
}
