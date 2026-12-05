"use client";

import { useParams } from "next/navigation";

import { PLATFORM_PERMISSION_KEYS } from "@/config/permissions";
import { GroupDetailsPage } from "@/features/access/user-groups";
import { PlatformPermissionGate } from "@/features/platform";

/** Renders the platform group details route component. */
export default function PlatformGroupDetailsRoute() {
  const params = useParams<{ id: string }>();
  const groupId = params?.id ?? "";

  return (
    <PlatformPermissionGate permission={PLATFORM_PERMISSION_KEYS.GROUPS_READ}>
      <GroupDetailsPage scope="PLATFORM" groupId={groupId} />
    </PlatformPermissionGate>
  );
}
