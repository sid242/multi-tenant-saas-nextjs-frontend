import type { Metadata } from "next";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ResetPasswordForm } from "@/features/identity/auth";

export const metadata: Metadata = { title: "Set New Password" };

/** Renders the reset password page component. */
export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string | string[] }>;
}) {
  const { token } = await searchParams;
  const tokenString = typeof token === "string" ? token : "";

  return (
    <Card className="border-border/60 shadow-xs">
      <CardHeader>
        <CardTitle className="text-xl">Set a new password</CardTitle>
        <CardDescription>
          Must be at least 8 characters long and different from previous passwords.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ResetPasswordForm token={tokenString} />
      </CardContent>
    </Card>
  );
}
