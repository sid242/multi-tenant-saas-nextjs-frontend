import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { SectionWrapper } from "@/components/molecules/section-wrapper";
import { Box } from "@/components/ui/box";
import { Button } from "@/components/ui/button";
import { Typography } from "@/components/ui/typography";
import { ROUTES } from "@/config/routes";
import { HeroSection, LatestInsights, PlatformSections } from "@/features/marketing";

export const metadata: Metadata = {
  title: "Workspace management for teams",
  description:
    "Manage multi-tenant workspaces, role and policy access boundaries, and everyday team operations with Foundation.",
};

export default function HomePage() {
  return (
    <>
      <HeroSection />
      <PlatformSections />
      <LatestInsights />
      <SectionWrapper wrapperClassName="px-4 sm:px-6" containerClassName="py-16 md:py-20">
        <Box className="bg-primary text-primary-foreground shadow-specular relative overflow-hidden rounded-3xl p-8 sm:p-12">
          <Box className="relative z-10 flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
            <Box className="max-w-xl space-y-3">
              <Typography
                variant="h2"
                weight="bold"
                color="white"
                className="text-3xl tracking-tight text-balance lg:text-3xl"
              >
                Ready to structure your workspace with clear access boundaries?
              </Typography>
              <Typography
                variant="p"
                color="white"
                className="text-sm leading-relaxed opacity-90 sm:text-base"
              >
                Create an account to join an organization, sign in to your workspace, or compare
                published platform plans.
              </Typography>
            </Box>
            <Box className="flex flex-wrap gap-3">
              <Button asChild size="lg" variant="secondary">
                <Link href={ROUTES.AUTH.REGISTER}>
                  Create an account <ArrowRight aria-hidden="true" />
                </Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="border-primary-foreground/35 bg-primary-foreground/10 text-primary-foreground hover:bg-primary-foreground/20"
              >
                <Link href={ROUTES.AUTH.LOGIN}>Sign in</Link>
              </Button>
            </Box>
          </Box>
        </Box>
      </SectionWrapper>
    </>
  );
}
