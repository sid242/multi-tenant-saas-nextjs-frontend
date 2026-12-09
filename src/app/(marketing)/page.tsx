import type { Metadata } from "next";
import Link from "next/link";

import { SectionWrapper } from "@/components/molecules/section-wrapper";
import { Box } from "@/components/ui/box";
import { Button } from "@/components/ui/button";
import { Typography } from "@/components/ui/typography";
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
      <SectionWrapper wrapperClassName="px-4 sm:px-6" containerClassName="py-20">
        <Box className="bg-primary text-primary-foreground rounded-3xl p-8 sm:p-12">
          <Typography
            variant="h2"
            weight="bold"
            color="white"
            className="text-3xl tracking-tight text-balance lg:text-3xl"
          >
            Ready to work with your team?
          </Typography>
          <Typography
            variant="p"
            color="white"
            className="mt-3 max-w-xl text-sm leading-relaxed opacity-90"
          >
            Create an account or sign in to access your workspace.
          </Typography>
          <Box className="mt-6 flex flex-wrap gap-3">
            <Button asChild variant="secondary">
              <Link href={ROUTES.AUTH.REGISTER}>Create an account</Link>
            </Button>
            <Button asChild variant="outline" className="text-foreground">
              <Link href={ROUTES.AUTH.LOGIN}>Sign in</Link>
            </Button>
          </Box>
        </Box>
      </SectionWrapper>
    </>
  );
}
