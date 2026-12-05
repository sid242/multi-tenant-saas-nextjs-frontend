import type { Metadata } from "next";

import { TenantSupportApprovals } from "@/features/access/support-approvals";
import {
  ActiveSessionsCard,
  ChangePasswordCard,
  LoginHistoryCard,
  TwoFactorSettingsCard,
} from "@/features/identity/auth";

export const metadata: Metadata = {
  title: "Security & Sessions Settings",
};

/** Renders the security settings page component. */
export default function SecuritySettingsPage() {
  return (
    <div className="space-y-6">
      <TwoFactorSettingsCard />
      <ChangePasswordCard />
      <ActiveSessionsCard />
      <LoginHistoryCard />
      <TenantSupportApprovals />
    </div>
  );
}
