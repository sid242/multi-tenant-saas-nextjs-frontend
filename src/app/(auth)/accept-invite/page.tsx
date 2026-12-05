import type { Metadata } from "next";

import { AcceptInviteForm } from "@/features/identity/auth";

export const metadata: Metadata = { title: "Accept Invitation" };

/** Renders the accept invite page component. */
export default function AcceptInvitePage() {
  return (
    <div className="flex min-h-[70vh] items-center justify-center p-4">
      <AcceptInviteForm />
    </div>
  );
}
