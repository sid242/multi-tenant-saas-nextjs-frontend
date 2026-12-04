import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { ThemeToggle } from "@/components/molecules/theme-toggle";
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
    <div className="bg-background flex min-h-dvh flex-col justify-between p-4 sm:p-8">
      <div className="mx-auto flex w-full max-w-5xl items-center justify-between">
        <Link
          href={AUTH_ROUTES.LOGIN}
          className="text-muted-foreground hover:text-foreground inline-flex items-center gap-2 text-xs font-medium transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Switch to Customer Tenant Login
        </Link>
        <ThemeToggle />
      </div>

      <div className="py-12">
        <PlatformLoginForm next={typeof next === "string" ? next : undefined} />
      </div>

      <div className="text-muted-foreground/60 mx-auto max-w-sm text-center font-mono text-xs">
        Restricted to verified internal personnel. All login attempts and IP addresses are recorded
        to the platform security audit trail.
      </div>
    </div>
  );
}
