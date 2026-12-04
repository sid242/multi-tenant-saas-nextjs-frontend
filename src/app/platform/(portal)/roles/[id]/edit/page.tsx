import type { Metadata } from "next";

import { PLATFORM_PERMISSION_KEYS } from "@/config/permissions";
import { PlatformPermissionGate, RoleFormPage } from "@/features/platform";

export const metadata: Metadata = {
  title: "Edit Platform Role | Platform Operator Portal",
  description:
    "Modify name, description, and canonical permission grants for this operational platform role.",
};

interface EditRolePageProps {
  params: Promise<{ id: string }>;
}

/** Renders the edit platform role page component. */
export default async function EditPlatformRolePage({ params }: EditRolePageProps) {
  const { id } = await params;

  return (
    <PlatformPermissionGate permission={PLATFORM_PERMISSION_KEYS.ROLES_MANAGE}>
      <RoleFormPage roleId={id} />
    </PlatformPermissionGate>
  );
}
