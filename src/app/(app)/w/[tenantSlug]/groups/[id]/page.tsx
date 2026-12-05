"use client";

import { useParams } from "next/navigation";

import { GroupDetailsPage } from "@/features/access/user-groups";

/** Renders the tenant group details route component. */
export default function TenantGroupDetailsRoute() {
  const params = useParams<{ id: string }>();
  const groupId = params?.id ?? "";

  return <GroupDetailsPage scope="TENANT" groupId={groupId} />;
}
