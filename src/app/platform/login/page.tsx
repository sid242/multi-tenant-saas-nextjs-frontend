import Link from "next/link";
import { ArrowLeft, LockKeyhole, ShieldCheck } from "lucide-react";

import { ThemeToggle } from "@/components/molecules/theme-toggle";
import { Typography } from "@/components/ui/typography";
import { AUTH_ROUTES } from "@/config/routes";
import { PlatformLoginForm } from "@/features/platform";

export const metadata = {
  title: "Platform Console Login | SaaS Operator Access",
  description: "Secure authentication surface for internal SaaS platform operators.",
};

/** Renders the platform login page component. */
export default async function PlatformLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  const { next } = await searchParams;

  return (
    <div className="platform-surface bg-background grid min-h-dvh lg:grid-cols-2">
      {/* Left side: visual emblem, platform context, and quote */}
      <div className="bg-sidebar border-sidebar-border relative hidden flex-col justify-between overflow-hidden border-r p-10 lg:flex">
        <div
          aria-hidden="true"
          className="from-primary/15 via-primary/5 pointer-events-none absolute inset-0 bg-gradient-to-br to-transparent"
        />

        <div className="relative z-10 flex items-center gap-2.5">
          <div className="bg-primary text-primary-foreground flex size-9 items-center justify-center rounded-xl shadow-sm">
            <ShieldCheck className="size-5" />
          </div>
          <div>
            <Typography
              variant="small"
              as="p"
              className="leading-snug font-semibold tracking-tight"
            >
              Platform Control Plane
            </Typography>
            <Typography variant="help">Internal SaaS Operations</Typography>
          </div>
        </div>

        <div className="relative z-10 mx-auto my-auto flex max-w-md flex-col items-center text-center">
          <div className="border-primary/20 bg-primary/10 relative mb-8 flex size-44 items-center justify-center rounded-full border">
            <div className="border-primary/30 bg-background/80 flex size-28 items-center justify-center rounded-3xl border shadow-lg backdrop-blur">
              <LockKeyhole className="text-primary size-12" />
            </div>
          </div>
          <Typography
            variant="h2"
            className="text-2xl font-bold tracking-tight text-balance lg:text-2xl"
          >
            Least-privilege access, audited by design
          </Typography>
          <Typography variant="muted" className="mt-3 leading-relaxed">
            Zero-standing tenant privileges, explicit support approvals, and immutable audit trails
            across every workspace.
          </Typography>
        </div>

        <blockquote className="border-primary/30 relative z-10 border-l-2 pl-4">
          <Typography variant="p" className="text-foreground/90 text-sm leading-relaxed italic">
            &ldquo;Great platforms earn trust not by promising perfection, but by making every
            privileged action transparent, scoped, and accountable.&rdquo;
          </Typography>
          <footer className="text-muted-foreground mt-2 text-xs font-medium">
            Platform Security &amp; Governance
          </footer>
        </blockquote>
      </div>

      {/* Right side: clean unboxed login form */}
      <div className="flex flex-col justify-between p-6 sm:p-10">
        <div className="flex w-full items-center justify-between">
          <Link
            href={AUTH_ROUTES.LOGIN}
            className="text-muted-foreground hover:text-foreground inline-flex items-center gap-2 text-xs font-medium transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Switch to Workspace Login
          </Link>
          <ThemeToggle />
        </div>

        <div className="mx-auto my-auto w-full max-w-sm py-12">
          <PlatformLoginForm unboxed next={typeof next === "string" ? next : undefined} />
        </div>

        <Typography variant="help" className="mx-auto max-w-sm text-center font-mono">
          Restricted to verified internal personnel. All login attempts and IP addresses are
          recorded to the platform security audit trail.
        </Typography>
      </div>
    </div>
  );
}
