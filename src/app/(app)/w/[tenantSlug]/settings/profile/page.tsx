import type { Metadata } from "next";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { AddressBook } from "@/features/addresses";
import { ProfileForm } from "@/features/identity/users";
import { DataPrivacyCard } from "@/features/privacy";
import { requireUser } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Profile & Account Settings",
};

/** Renders the profile settings page component. */
export default async function ProfileSettingsPage() {
  const user = await requireUser();

  return (
    <div className="space-y-6">
      <Card className="border-border/60 shadow-xs">
        <CardHeader>
          <CardTitle className="text-base font-semibold">User Profile</CardTitle>
          <CardDescription className="text-xs">
            Manage your personal profile display name and credentials.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ProfileForm user={user} />
        </CardContent>
      </Card>

      <AddressBook
        scope={{ kind: "me" }}
        title="Personal Addresses"
        description="Manage your personal residential and delivery addresses."
      />

      <DataPrivacyCard />
    </div>
  );
}
