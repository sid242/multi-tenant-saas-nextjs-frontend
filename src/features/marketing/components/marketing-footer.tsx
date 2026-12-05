import Link from "next/link";

import { ROUTES } from "@/config/routes";
import { siteConfig } from "@/config/site";

export function MarketingFooter() {
  return (
    <footer className="border-border/80 border-t">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div>
          <p className="font-semibold">{siteConfig.name}</p>
          <p className="text-muted-foreground mt-1 text-sm">
            Workspace tools for teams and administrators.
          </p>
        </div>
        <nav aria-label="Footer" className="flex flex-wrap gap-5 text-sm">
          <Link href={ROUTES.AUTH.PRICING}>Pricing</Link>
          <Link href={ROUTES.MARKETING.BLOG}>Insights</Link>
          <Link href={ROUTES.AUTH.LOGIN}>Sign in</Link>
          <Link href={ROUTES.AUTH.REGISTER}>Create account</Link>
        </nav>
        <p className="text-muted-foreground text-xs">
          © {new Date().getFullYear()} {siteConfig.name}
        </p>
      </div>
    </footer>
  );
}
