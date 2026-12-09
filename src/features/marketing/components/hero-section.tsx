import Link from "next/link";
import { ArrowRight, LayoutDashboard, LockKeyhole, Users } from "lucide-react";

import { SectionWrapper } from "@/components/molecules/section-wrapper";
import { Box } from "@/components/ui/box";
import { Button } from "@/components/ui/button";
import { Typography } from "@/components/ui/typography";
import { ROUTES } from "@/config/routes";

export function HeroSection() {
  return (
    <SectionWrapper
      wrapperClassName="px-4 sm:px-6"
      containerClassName="grid items-center gap-12 py-20 lg:grid-cols-2 lg:gap-16 lg:py-28"
    >
      <Box className="space-y-6">
        <Typography
          variant="small"
          weight="semibold"
          color="primary"
          as="p"
          className="leading-normal tracking-wide uppercase"
        >
          A workspace platform for teams
        </Typography>
        <Typography
          variant="h1"
          weight="bold"
          className="text-4xl leading-tight tracking-tight text-balance sm:text-5xl lg:text-6xl"
        >
          Bring your teams and workspaces together
        </Typography>
        <Typography
          variant="p"
          color="muted"
          className="max-w-xl text-lg leading-relaxed text-pretty"
        >
          Manage workspaces, people, access and everyday operations with a shared foundation for
          your organization.
        </Typography>
        <div className="flex flex-wrap gap-3">
          <Button asChild size="lg">
            <Link href={ROUTES.AUTH.REGISTER}>
              Create an account <ArrowRight aria-hidden="true" />
            </Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <a href="#platform">Explore the platform</a>
          </Button>
        </div>
        <Typography variant="muted" as="p">
          Already have a workspace?{" "}
          <Link href={ROUTES.AUTH.LOGIN} className="text-primary underline underline-offset-4">
            Sign in
          </Link>
        </Typography>
      </Box>
      <Box
        aria-label="Illustration of workspace management capabilities"
        className="bg-muted/50 border-border/80 rounded-4xl border p-5 shadow-xs sm:p-8"
      >
        <div className="bg-card border-border/80 rounded-2xl border p-5 shadow-xs sm:p-6">
          <div className="border-border/80 flex items-center gap-3 border-b pb-5">
            <span className="bg-primary/10 text-primary flex size-10 items-center justify-center rounded-xl">
              <LayoutDashboard className="size-5" />
            </span>
            <div>
              <p className="text-sm font-semibold">Workspace overview</p>
              <p className="text-muted-foreground text-xs">Your team&apos;s tools and settings</p>
            </div>
          </div>
          <div className="grid gap-3 pt-5 sm:grid-cols-2">
            {[
              { icon: Users, title: "People and teams", text: "Members, groups and roles" },
              {
                icon: LockKeyhole,
                title: "Access controls",
                text: "Permissions for your workspace",
              },
            ].map(({ icon: Icon, title, text }) => (
              <div key={title} className="bg-background border-border/80 rounded-xl border p-4">
                <Icon aria-hidden="true" className="text-primary mb-4 size-5" />
                <p className="text-sm font-semibold">{title}</p>
                <p className="text-muted-foreground mt-1 text-xs">{text}</p>
              </div>
            ))}
          </div>
          <div className="bg-muted/50 mt-3 rounded-xl p-4">
            <p className="text-sm font-medium">Manage with visibility</p>
            <p className="text-muted-foreground mt-1 text-xs">
              Review workspace settings and administrative activity.
            </p>
          </div>
        </div>
      </Box>
    </SectionWrapper>
  );
}
