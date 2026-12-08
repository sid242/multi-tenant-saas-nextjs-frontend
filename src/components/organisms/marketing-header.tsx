import Link from "next/link";

import { MobileNavigation } from "@/components/molecules/mobile-navigation";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/config/routes";
import { siteConfig } from "@/config/site";

export function MarketingHeader() {
  return (
    <header className="bg-background/90 border-border/80 sticky top-0 z-40 border-b backdrop-blur-md">
      <div className="mx-auto flex min-h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href={ROUTES.MARKETING.HOME} className="text-lg font-semibold tracking-tight">
          {siteConfig.name}
        </Link>
        <nav aria-label="Main navigation" className="hidden items-center gap-6 text-sm md:flex">
          <Link href={`${ROUTES.MARKETING.HOME}#platform`}>Platform</Link>
          <Link href={`${ROUTES.MARKETING.HOME}#how-it-works`}>How it works</Link>
          <Link href={ROUTES.AUTH.PRICING}>Pricing</Link>
          <Link href={ROUTES.MARKETING.BLOG}>Blog</Link>
          <Link href={`${ROUTES.MARKETING.HOME}#faq`}>FAQ</Link>
        </nav>
        <div className="flex items-center gap-2">
          <MobileNavigation
            items={[
              { href: `${ROUTES.MARKETING.HOME}#platform`, label: "Platform" },
              { href: `${ROUTES.MARKETING.HOME}#how-it-works`, label: "How it works" },
              { href: ROUTES.AUTH.PRICING, label: "Pricing" },
              { href: ROUTES.MARKETING.BLOG, label: "Blog" },
              { href: `${ROUTES.MARKETING.HOME}#faq`, label: "FAQ" },
              { href: ROUTES.AUTH.LOGIN, label: "Sign in" },
            ]}
          />
          <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex">
            <Link href={ROUTES.AUTH.LOGIN}>Sign in</Link>
          </Button>
          <Button asChild size="sm">
            <Link href={ROUTES.AUTH.REGISTER}>Create account</Link>
          </Button>
        </div>
      </div>
    </header>
  );
}
