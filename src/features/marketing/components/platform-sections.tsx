import Link from "next/link";
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  FileClock,
  Palette,
  ShieldCheck,
  UsersRound,
} from "lucide-react";

import { SectionWrapper } from "@/components/molecules/section-wrapper";
import { Box } from "@/components/ui/box";
import { Button } from "@/components/ui/button";
import { Typography } from "@/components/ui/typography";
import { ROUTES } from "@/config/routes";

import { getPublicFaqs, type FaqLocale, type FaqSurface } from "../faq.server";

const modules = [
  {
    icon: Building2,
    title: "Workspace administration",
    text: "Give each organization a workspace with its own settings, members and enabled tools.",
    items: ["Workspace configuration", "Plans and enabled modules", "Platform oversight"],
  },
  {
    icon: UsersRound,
    title: "Team and access management",
    text: "Organize people and define the work they can perform.",
    items: ["Member invitations", "Groups and roles", "Permission-based access"],
  },
  {
    icon: Palette,
    title: "Brand and experience",
    text: "Configure workspace identity using the branding controls available to administrators.",
    items: ["Workspace branding", "Domain configuration", "Account access"],
  },
  {
    icon: FileClock,
    title: "Operations and visibility",
    text: "Use shared tools and review administrative activity where your role permits.",
    items: ["Files and communication", "Administrative audit logs", "Workspace settings"],
  },
];
export function PlatformOverview() {
  return (
    <SectionWrapper
      id="platform"
      wrapperClassName="border-border/80 bg-muted/40 scroll-mt-20 border-y px-4 sm:px-6"
      containerClassName="py-20"
    >
      <Typography
        variant="small"
        weight="semibold"
        color="primary"
        as="p"
        className="leading-normal uppercase"
      >
        Platform overview
      </Typography>
      <Typography
        variant="h2"
        weight="bold"
        className="mt-3 max-w-2xl text-3xl tracking-tight text-balance lg:text-3xl"
      >
        The foundations for organized work
      </Typography>
      <Box className="mt-10 grid gap-4 md:grid-cols-2">
        {modules.map(({ icon: Icon, title, text, items }) => (
          <Box
            as="article"
            key={title}
            className="border-border/80 bg-card rounded-2xl border p-6 shadow-xs"
          >
            <Icon aria-hidden="true" className="text-primary size-6" />
            <Typography variant="h3" weight="semibold" className="mt-5 text-lg lg:text-lg">
              {title}
            </Typography>
            <Typography variant="muted" as="p" className="my-3 leading-relaxed">
              {text}
            </Typography>
            <ul className="space-y-2 text-sm">
              {items.map((item) => (
                <li key={item} className="flex gap-2">
                  <CheckCircle2 aria-hidden="true" className="text-primary size-4 shrink-0" />
                  {item}
                </li>
              ))}
            </ul>
            <a className="text-primary mt-5 inline-block text-sm underline" href="#showcase">
              Explore the workspace experience
            </a>
          </Box>
        ))}
      </Box>
    </SectionWrapper>
  );
}
export function ProblemSolution() {
  return (
    <SectionWrapper
      wrapperClassName="px-4 sm:px-6"
      containerClassName="grid gap-10 py-20 lg:grid-cols-2"
    >
      <Box>
        <Typography
          variant="small"
          weight="semibold"
          color="primary"
          as="p"
          className="leading-normal uppercase"
        >
          Bring structure to administration
        </Typography>
        <Typography
          variant="h2"
          weight="bold"
          className="mt-3 text-3xl tracking-tight text-balance lg:text-3xl"
        >
          Make workspace responsibilities clear
        </Typography>
      </Box>
      <Box className="space-y-6">
        {[
          {
            pain: "Scattered team access",
            answer:
              "Assign members to groups and roles, then manage permissions as responsibilities change.",
          },
          {
            pain: "Inconsistent workspace setup",
            answer:
              "Manage workspace settings and branding through a shared administrative experience.",
          },
          {
            pain: "Limited operational visibility",
            answer: "Review administrative audit activity with the access granted to your role.",
          },
        ].map((item) => (
          <Box key={item.pain} className="border-border/80 border-b pb-5">
            <Typography variant="h3" weight="semibold" className="text-base lg:text-base">
              {item.pain}
            </Typography>
            <Typography variant="muted" as="p" className="mt-2 leading-relaxed">
              {item.answer}
            </Typography>
          </Box>
        ))}
      </Box>
    </SectionWrapper>
  );
}
export function WorkflowSection() {
  return (
    <SectionWrapper
      id="how-it-works"
      wrapperClassName="bg-muted/40 scroll-mt-20 px-4 sm:px-6"
      containerClassName="py-20"
    >
      <Typography
        variant="h2"
        weight="bold"
        className="text-3xl tracking-tight text-balance lg:text-3xl"
      >
        From workspace setup to daily work
      </Typography>
      <ol className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        {[
          "A platform operator sets up the workspace.",
          "Administrators configure settings and invite the team.",
          "Members sign in and use tools available to their role.",
          "Administrators review settings and activity as work evolves.",
        ].map((text, index) => (
          <li key={text}>
            <span className="bg-primary/10 text-primary mb-4 flex size-10 items-center justify-center rounded-full font-semibold">
              {index + 1}
            </span>
            <p className="text-sm leading-relaxed">{text}</p>
          </li>
        ))}
      </ol>
    </SectionWrapper>
  );
}
export function UseCasesSection() {
  return (
    <SectionWrapper wrapperClassName="px-4 sm:px-6" containerClassName="py-20">
      <Typography
        variant="h2"
        weight="bold"
        className="text-3xl tracking-tight text-balance lg:text-3xl"
      >
        A focused experience for each responsibility
      </Typography>
      <Box className="mt-8 grid gap-4 md:grid-cols-2">
        {[
          {
            title: "Platform operators",
            text: "Oversee workspaces, plans and platform staff through a separate administrative console.",
          },
          {
            title: "Workspace administrators",
            text: "Configure the workspace, invite members and assign access.",
          },
          {
            title: "Team managers",
            text: "Coordinate the people and tools available within their assigned permissions.",
          },
          {
            title: "Team members",
            text: "Access their workspace and use the capabilities their organization enables.",
          },
        ].map((item) => (
          <Box key={item.title} className="border-border/80 rounded-2xl border p-6 shadow-xs">
            <Typography variant="h3" weight="semibold" className="text-base lg:text-base">
              {item.title}
            </Typography>
            <Typography variant="muted" as="p" className="mt-3 leading-relaxed">
              {item.text}
            </Typography>
          </Box>
        ))}
      </Box>
    </SectionWrapper>
  );
}
export function SecuritySection() {
  return (
    <SectionWrapper
      wrapperClassName="border-border/80 bg-muted/40 border-y px-4 sm:px-6"
      containerClassName="grid gap-8 py-20 lg:grid-cols-2"
    >
      <ShieldCheck aria-hidden="true" className="text-primary size-12" />
      <Box>
        <Typography
          variant="h2"
          weight="bold"
          className="text-3xl tracking-tight text-balance lg:text-3xl"
        >
          Control access with defined boundaries
        </Typography>
        <Typography variant="p" color="muted" className="mt-4 leading-relaxed">
          Platform staff and workspace members use separate administrative access. Roles and
          permissions determine which pages and actions are available, with backend authorization
          enforcing those decisions.
        </Typography>
        <ul className="mt-5 space-y-3 text-sm">
          <li>Workspace-scoped access to tenant data</li>
          <li>Permission checks for administrative actions</li>
          <li>Audit records for supported sensitive operations</li>
        </ul>
      </Box>
    </SectionWrapper>
  );
}
export function FeatureShowcase() {
  return (
    <SectionWrapper
      id="showcase"
      wrapperClassName="scroll-mt-20 px-4 sm:px-6"
      containerClassName="py-20"
    >
      <Box className="grid gap-8 lg:grid-cols-2">
        <Box>
          <Typography
            variant="small"
            weight="semibold"
            color="primary"
            as="p"
            className="leading-normal uppercase"
          >
            Inside the workspace
          </Typography>
          <Typography
            variant="h2"
            weight="bold"
            className="mt-3 text-3xl tracking-tight text-balance lg:text-3xl"
          >
            People, settings and tools with a consistent structure
          </Typography>
          <Typography variant="p" color="muted" className="mt-4 leading-relaxed">
            Navigate from team management to workspace configuration without losing the organization
            context. Features remain tied to the plan, enabled modules and permissions.
          </Typography>
          <a
            href="#platform"
            className="text-primary mt-6 inline-flex items-center gap-2 text-sm underline"
          >
            Explore platform areas <ArrowRight aria-hidden="true" className="size-4" />
          </a>
        </Box>
        <Box
          aria-label="Illustration of workspace navigation"
          className="border-border/80 bg-muted/50 grid gap-3 rounded-3xl border p-6"
        >
          {[
            "Team members → Invitations and status",
            "Roles and groups → Access assignments",
            "Branding → Workspace identity",
            "Audit logs → Administrative activity",
          ].map((text) => (
            <Box
              key={text}
              className="border-border/80 bg-card rounded-xl border p-4 text-sm shadow-xs"
            >
              {text}
            </Box>
          ))}
        </Box>
      </Box>
      <Box className="border-border/80 mt-16 grid gap-8 rounded-3xl border p-8 md:grid-cols-2">
        <Typography variant="h2" weight="bold" className="text-2xl text-balance">
          Plans for your workspace
        </Typography>
        <Box>
          <Typography variant="muted" as="p" className="leading-relaxed">
            Explore the published plans to review available capacity and capabilities. Workspace
            provisioning is managed by platform staff.
          </Typography>
          <Button asChild className="mt-5">
            <Link href={ROUTES.AUTH.PRICING}>View public plans</Link>
          </Button>
        </Box>
      </Box>
    </SectionWrapper>
  );
}
const fallbackFaq = [
  {
    q: "What does the platform do?",
    a: "It provides tools to manage workspaces, members, access and enabled operational modules.",
  },
  {
    q: "Who is it for?",
    a: "It supports platform operators, workspace administrators and their teams, with access determined by permissions.",
  },
  {
    q: "How is access managed?",
    a: "Administrators assign roles and permissions to control access to available features.",
  },
  {
    q: "Can a workspace use its own branding?",
    a: "Branding and domain settings can be configured where those capabilities are enabled.",
  },
  {
    q: "How do I join a workspace?",
    a: "Create an account or sign in, then follow your organization’s invitation or workspace selection process.",
  },
  {
    q: "Does creating an account create a workspace?",
    a: "Account registration and workspace provisioning are separate. Platform operators manage workspace setup.",
  },
];
export async function FaqSection({
  surface = "home",
  locale = "en",
}: {
  surface?: FaqSurface;
  locale?: FaqLocale;
} = {}) {
  const dynamicFaqs = await getPublicFaqs(surface, locale);
  const items =
    dynamicFaqs.length > 0
      ? dynamicFaqs.map((item) => ({ key: item.id, q: item.question, a: item.answer }))
      : fallbackFaq.map((item) => ({ key: item.q, q: item.q, a: item.a }));

  return (
    <SectionWrapper
      id="faq"
      wrapperClassName="border-border/80 bg-muted/40 scroll-mt-20 border-y px-4 sm:px-6"
      containerClassName="grid gap-8 py-20 lg:grid-cols-2"
    >
      <Typography variant="h2" weight="bold" className="text-3xl text-balance lg:text-3xl">
        Common questions
      </Typography>
      <Box>
        {items.map((item) => (
          <details key={item.key} className="border-border/80 border-b py-5">
            <summary className="cursor-pointer font-semibold">{item.q}</summary>
            <div
              className="text-muted-foreground prose prose-sm dark:prose-invert mt-3 max-w-none leading-relaxed"
              dangerouslySetInnerHTML={{ __html: item.a }}
            />
          </details>
        ))}
      </Box>
    </SectionWrapper>
  );
}
export function PlatformSections() {
  return (
    <>
      <Box className="text-muted-foreground mx-auto flex max-w-7xl flex-wrap justify-center gap-6 px-4 pb-12 text-sm">
        <span>Role-based access</span>
        <span>Separate workspaces</span>
        <span>Central administration</span>
      </Box>
      <PlatformOverview />
      <ProblemSolution />
      <WorkflowSection />
      <UseCasesSection />
      <SecuritySection />
      <FeatureShowcase />
      <FaqSection />
    </>
  );
}
