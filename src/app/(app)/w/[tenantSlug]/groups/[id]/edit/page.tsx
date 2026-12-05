"use client";

import { useParams } from "next/navigation";

import { GroupFormPage } from "@/features/access/user-groups";

/** Renders the edit tenant group page component. */
export default function EditTenantGroupPage() {
  const params = useParams<{ id: string }>();
  const groupId = params?.id ?? "";

  return <GroupFormPage scope="TENANT" groupId={groupId} />;
}
