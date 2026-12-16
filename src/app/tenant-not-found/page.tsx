import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Typography } from "@/components/ui/typography";

export const metadata = { title: "Workspace Not Found" };

/** Renders the tenant not found page component. */
export default function TenantNotFoundPage() {
  return (
    <main id="main" className="grid min-h-dvh place-items-center p-6 text-center">
      <div className="grid gap-4">
        <Typography variant="small" color="muted">
          404
        </Typography>
        <Typography variant="h1" className="text-2xl font-semibold tracking-tight lg:text-2xl">
          Workspace not found
        </Typography>
        <Typography variant="muted" className="text-base">
          This workspace doesn&apos;t exist or has been removed.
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
