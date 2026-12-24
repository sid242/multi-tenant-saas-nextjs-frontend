import Link from "next/link";
import { Layers } from "lucide-react";

import { Typography } from "@/components/ui/typography";
import { ROUTES } from "@/config/routes";
import { siteConfig } from "@/config/site";

export function MarketingFooter() {
  return (
    <footer className="border-border/80 bg-muted/30 border-t">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-12 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2">
            <span className="bg-primary text-primary-foreground flex size-7 items-center justify-center rounded-lg">
              <Layers aria-hidden="true" className="size-3.5" />
            </span>
            <Typography variant="small" weight="semibold" as="span">
              {siteConfig.name}
            </Typography>
          </div>
          <Typography variant="muted" as="p" className="text-xs sm:text-sm">
            Multi-tenant workspace architecture, access boundaries, and everyday operations.
          </Typography>
        </div>
        <nav aria-label="Footer" className="flex flex-wrap gap-5 text-sm">
          <Link
            href={`${ROUTES.MARKETING.HOME}#platform`}
            className="text-muted-foreground hover:text-foreground transition-colors"
          >
            Architecture
          </Link>
          <Link
            href={ROUTES.AUTH.PRICING}
            className="text-muted-foreground hover:text-foreground transition-colors"
          >
            Pricing
          </Link>
          <Link
            href={ROUTES.MARKETING.BLOG}
            className="text-muted-foreground hover:text-foreground transition-colors"
          >
            Insights
          </Link>
          <Link
            href={ROUTES.AUTH.LOGIN}
            className="text-muted-foreground hover:text-foreground transition-colors"
          >
            Sign in
          </Link>
          <Link
            href={ROUTES.AUTH.REGISTER}
            className="text-muted-foreground hover:text-foreground transition-colors"
          >
            Create account
          </Link>
        </nav>
        <Typography variant="help" as="span">
          © {new Date().getFullYear()} {siteConfig.name}
        </Typography>
      </div>
    </footer>
  );
}
