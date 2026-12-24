import { ChevronDown } from "lucide-react";

import { SectionWrapper } from "@/components/molecules/section-wrapper";
import { Box } from "@/components/ui/box";
import { Typography } from "@/components/ui/typography";

import { getPublicFaqs, type FaqLocale, type FaqSurface } from "../faq.server";
import {
  FeatureShowcase,
  ProblemSolution,
  SecuritySection,
  UseCasesSection,
  WorkflowSection,
} from "./animated-sections";
import { InteractiveBlueprint } from "./interactive-blueprint";

const fallbackFaq = [
  {
    q: "What does the platform do?",
    a: "It provides multi-tenant workspace management, role and policy-based access control, organizational structure, and operational modules.",
  },
  {
    q: "Who is it for?",
    a: "It supports platform operators, workspace administrators, team managers, and staff members with access scoped by permissions.",
  },
  {
    q: "How is access managed?",
    a: "Administrators pair RBAC roles and user groups with attribute-based PBAC policies, and can simulate effective access before rollout.",
  },
  {
    q: "Can a workspace use its own branding and domain?",
    a: "Workspace branding, custom themes, and domain verification can be configured where enabled by the active plan.",
  },
  {
    q: "How do I join a workspace?",
    a: "Create an account or sign in, then accept your organization invitation or select your assigned workspace.",
  },
  {
    q: "Does creating an account create a workspace?",
    a: "Account registration and workspace provisioning are separate. Platform operators manage workspace provisioning and plan setup.",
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
      containerClassName="grid gap-10 py-16 md:py-20 lg:grid-cols-12"
    >
      <Box className="space-y-3 lg:col-span-5">
        <Typography
          variant="small"
          weight="semibold"
          color="primary"
          as="p"
          className="leading-normal tracking-wide uppercase"
        >
          Frequently Asked Questions
        </Typography>
        <Typography variant="h2" weight="bold" className="text-3xl text-balance lg:text-3xl">
          Common questions about workspaces and access
        </Typography>
        <Typography variant="muted" as="p" className="text-sm leading-relaxed text-pretty">
          Clear answers on how tenant isolation, RBAC/PBAC authorization, and onboarding fit
          together.
        </Typography>
      </Box>
      <Box className="space-y-3 lg:col-span-7">
        {items.map((item) => (
          <details
            key={item.key}
            className="bg-card border-border/80 group rounded-2xl border px-5 py-4 shadow-xs"
          >
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold select-none">
              <span>{item.q}</span>
              <ChevronDown
                aria-hidden="true"
                className="text-muted-foreground size-4 shrink-0 transition-transform duration-200 group-open:rotate-180"
              />
            </summary>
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
      <InteractiveBlueprint />
      <ProblemSolution />
      <WorkflowSection />
      <UseCasesSection />
      <SecuritySection />
      <FeatureShowcase />
      <FaqSection />
    </>
  );
}
