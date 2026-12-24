import Link from "next/link";
import { Layers } from "lucide-react";

import { MobileNavigation } from "@/components/molecules/mobile-navigation";
import { ThemeToggle } from "@/components/molecules/theme-toggle";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/config/routes";
import { siteConfig } from "@/config/site";

export function MarketingHeader() {
  return (
    <header className="bg-background/85 border-border/80 sticky top-0 z-40 border-b backdrop-blur-md">
      <div className="mx-auto flex min-h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link
          href={ROUTES.MARKETING.HOME}
          className="inline-flex items-center gap-2.5 text-lg font-semibold tracking-tight"
        >
          <span className="bg-primary text-primary-foreground flex size-8 items-center justify-center rounded-xl shadow-xs">
            <Layers aria-hidden="true" className="size-4" />
          </span>
          <span>{siteConfig.name}</span>
        </Link>
        <nav aria-label="Main navigation" className="hidden items-center gap-6 text-sm md:flex">
          <Link
            href={`${ROUTES.MARKETING.HOME}#platform`}
            className="text-muted-foreground hover:text-foreground transition-colors"
          >
            Architecture
          </Link>
          <Link
            href={`${ROUTES.MARKETING.HOME}#how-it-works`}
            className="text-muted-foreground hover:text-foreground transition-colors"
          >
            Lifecycle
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
            Blog
          </Link>
          <Link
            href={`${ROUTES.MARKETING.HOME}#faq`}
            className="text-muted-foreground hover:text-foreground transition-colors"
          >
            FAQ
          </Link>
        </nav>
        <div className="flex items-center gap-1.5 sm:gap-2">
          <ThemeToggle />
          <MobileNavigation
            items={[
              { href: `${ROUTES.MARKETING.HOME}#platform`, label: "Architecture" },
              { href: `${ROUTES.MARKETING.HOME}#how-it-works`, label: "Lifecycle" },
              { href: ROUTES.AUTH.PRICING, label: "Pricing" },
              { href: ROUTES.MARKETING.BLOG, label: "Blog" },
              { href: `${ROUTES.MARKETING.HOME}#faq`, label: "FAQ" },
              { href: ROUTES.AUTH.LOGIN, label: "Sign in" },
              { href: ROUTES.AUTH.REGISTER, label: "Create account" },
            ]}
          />
          <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex">
            <Link href={ROUTES.AUTH.LOGIN}>Sign in</Link>
          </Button>
          <Button asChild size="sm" className="hidden sm:inline-flex">
            <Link href={ROUTES.AUTH.REGISTER}>Create account</Link>
          </Button>
          <Button asChild size="sm" className="px-2.5 sm:hidden">
            <Link href={ROUTES.AUTH.REGISTER}>Start</Link>
          </Button>
        </div>
      </div>
    </header>
  );
}
