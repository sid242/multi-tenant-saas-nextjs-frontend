import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Typography } from "@/components/ui/typography";

export const metadata = { title: "Workspace Suspended" };

/** Renders the tenant suspended page component. */
export default function TenantSuspendedPage() {
  return (
    <main id="main" className="grid min-h-dvh place-items-center p-6 text-center">
      <div className="grid gap-4">
        <Typography variant="h1" className="text-2xl font-semibold tracking-tight lg:text-2xl">
          Workspace suspended
        </Typography>
        <Typography variant="muted" className="text-base">
          This workspace has been temporarily suspended.
        </Typography>
        <Typography variant="muted">
          Please contact the workspace administrator or our support team for assistance.
        </Typography>
        <div>
          <Button asChild>
            <Link href="/">Go to main site</Link>
          </Button>
        </div>
      </div>
    </main>
  );
}
