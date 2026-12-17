import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Typography } from "@/components/ui/typography";
import { PLATFORM_ROUTES } from "@/config/routes";

/** Platform-console 404 fallback that returns operators to the Platform Dashboard. */
export default function PlatformNotFound() {
  return (
    <main id="main" className="grid min-h-[60dvh] place-items-center p-6 text-center">
      <div className="grid gap-4">
        <Typography variant="small" color="muted">
          404
        </Typography>
        <Typography variant="h1" className="text-2xl font-semibold tracking-tight lg:text-2xl">
          Page not found
        </Typography>
        <Typography variant="muted" className="text-base">
          The platform resource you asked for does not exist or may have moved.
        </Typography>
        <div>
          <Button asChild>
            <Link href={PLATFORM_ROUTES.DASHBOARD}>Back to Platform Overview</Link>
          </Button>
        </div>
      </div>
    </main>
  );
}
