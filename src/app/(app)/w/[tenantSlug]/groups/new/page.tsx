import type { Metadata } from "next";

import { GroupFormPage } from "@/features/access/user-groups";

export const metadata: Metadata = {
  title: "Create User Group | Workspace Console",
  description: "Define a new user group for organizing members, bulk assignment, and workflows.",
};

/** Renders the new tenant group page component. */
export default function NewTenantGroupPage() {
  return <GroupFormPage scope="TENANT" />;
}
