import type { Metadata } from "next";

import {
  ActiveSessionsCard,
  ChangePasswordCard,
  LoginHistoryCard,
  TwoFactorSettingsCard,
} from "@/features/auth";
import { TenantSupportApprovals } from "@/features/support-approvals";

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
