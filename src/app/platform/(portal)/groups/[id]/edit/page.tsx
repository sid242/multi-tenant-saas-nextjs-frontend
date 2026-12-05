"use client";

import { useParams } from "next/navigation";

import { PLATFORM_PERMISSION_KEYS } from "@/config/permissions";
import { GroupFormPage } from "@/features/access/user-groups";
import { PlatformPermissionGate } from "@/features/platform";

/** Renders the edit platform group page component. */
export default function EditPlatformGroupPage() {
  const params = useParams<{ id: string }>();
  const groupId = params?.id ?? "";

  return (
    <PlatformPermissionGate permission={PLATFORM_PERMISSION_KEYS.GROUPS_UPDATE}>
      <GroupFormPage scope="PLATFORM" groupId={groupId} />
    </PlatformPermissionGate>
  );
}
