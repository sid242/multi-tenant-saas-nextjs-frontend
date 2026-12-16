import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Typography } from "@/components/ui/typography";

/** Renders the not found component. */
export default function NotFound() {
  return (
    <main id="main" className="grid min-h-dvh place-items-center p-6 text-center">
      <div className="grid gap-4">
        <Typography variant="small" color="muted">
          404
        </Typography>
        <Typography variant="h1" className="text-2xl font-semibold tracking-tight lg:text-2xl">
          Page not found
        </Typography>
        <Typography variant="muted" className="text-base">
          The page you&apos;re looking for doesn&apos;t exist or was moved.
        </Typography>
        <div>
          <Button asChild>
            <Link href="/">Back to home</Link>
          </Button>
        </div>
      </div>
    </main>
  );
}
