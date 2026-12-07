import type { ReactNode } from "react";
import type { Metadata } from "next";

import { PageHeader } from "@/components/molecules/page-header";
import { requireUser } from "@/lib/auth/session";

import { SettingsNav } from "./settings-nav";

export const metadata: Metadata = {
  title: "Settings",
  description:
    "Manage your profile credentials, workspace configuration, SMTP email server, and security sessions.",
};

/** Renders the settings layout component. */
export default async function SettingsLayout({ children }: { children: ReactNode }) {
  await requireUser();

  return (
    <div className="grid min-w-0 gap-6">
      <PageHeader
        title="Settings"
        description="Manage your profile credentials, workspace configuration, SMTP email server, and security sessions."
      />

      <div className="grid min-w-0 gap-6 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-3">
          <SettingsNav />
        </div>
        <div className="min-w-0 lg:col-span-9">{children}</div>
      </div>
    </div>
  );
}
