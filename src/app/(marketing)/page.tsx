import type { Metadata } from "next";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { ROUTES } from "@/config/routes";
import { HeroSection, LatestInsights, PlatformSections } from "@/features/marketing";

export const metadata: Metadata = {
  title: "Workspace management for teams",
  description: "Manage workspaces, people, access and everyday operations with Foundation.",
};

export default function HomePage() {
  return (
    <>
      <HeroSection />
      <PlatformSections />
      <LatestInsights />
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <div className="bg-primary text-primary-foreground rounded-3xl p-8 sm:p-12">
          <h2 className="text-3xl font-bold tracking-tight text-balance">
            Ready to work with your team?
          </h2>
          <p className="mt-3 max-w-xl text-sm leading-relaxed opacity-90">
            Create an account or sign in to access your workspace.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button asChild variant="secondary">
              <Link href={ROUTES.AUTH.REGISTER}>Create an account</Link>
            </Button>
            <Button asChild variant="outline" className="text-foreground">
              <Link href={ROUTES.AUTH.LOGIN}>Sign in</Link>
            </Button>
          </div>
        </div>
      </section>
    </>
  );
}
