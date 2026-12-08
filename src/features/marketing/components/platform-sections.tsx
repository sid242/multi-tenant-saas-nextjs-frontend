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

import { Button } from "@/components/ui/button";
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
    <section id="platform" className="border-border/80 bg-muted/40 scroll-mt-20 border-y">
      <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <p className="text-primary text-sm font-semibold uppercase">Platform overview</p>
        <h2 className="mt-3 max-w-2xl text-3xl font-bold tracking-tight text-balance">
          The foundations for organized work
        </h2>
        <div className="mt-10 grid gap-4 md:grid-cols-2">
          {modules.map(({ icon: Icon, title, text, items }) => (
            <article
              key={title}
              className="border-border/80 bg-card rounded-2xl border p-6 shadow-xs"
            >
              <Icon aria-hidden="true" className="text-primary size-6" />
              <h3 className="mt-5 text-lg font-semibold">{title}</h3>
              <p className="text-muted-foreground my-3 text-sm leading-relaxed">{text}</p>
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
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
export function ProblemSolution() {
  return (
    <section className="mx-auto grid max-w-7xl gap-10 px-4 py-20 sm:px-6 lg:grid-cols-2">
      <div>
        <p className="text-primary text-sm font-semibold uppercase">
          Bring structure to administration
        </p>
        <h2 className="mt-3 text-3xl font-bold tracking-tight text-balance">
          Make workspace responsibilities clear
        </h2>
      </div>
      <div className="space-y-6">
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
          <div key={item.pain} className="border-border/80 border-b pb-5">
            <h3 className="font-semibold">{item.pain}</h3>
            <p className="text-muted-foreground mt-2 text-sm leading-relaxed">{item.answer}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
export function WorkflowSection() {
  return (
    <section id="how-it-works" className="bg-muted/40 scroll-mt-20">
      <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <h2 className="text-3xl font-bold tracking-tight text-balance">
          From workspace setup to daily work
        </h2>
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
      </div>
    </section>
  );
}
export function UseCasesSection() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
      <h2 className="text-3xl font-bold tracking-tight text-balance">
        A focused experience for each responsibility
      </h2>
      <div className="mt-8 grid gap-4 md:grid-cols-2">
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
          <div key={item.title} className="border-border/80 rounded-2xl border p-6 shadow-xs">
            <h3 className="font-semibold">{item.title}</h3>
            <p className="text-muted-foreground mt-3 text-sm leading-relaxed">{item.text}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
export function SecuritySection() {
  return (
    <section className="border-border/80 bg-muted/40 border-y">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-20 sm:px-6 lg:grid-cols-2">
        <ShieldCheck aria-hidden="true" className="text-primary size-12" />
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-balance">
            Control access with defined boundaries
          </h2>
          <p className="text-muted-foreground mt-4 leading-relaxed">
            Platform staff and workspace members use separate administrative access. Roles and
            permissions determine which pages and actions are available, with backend authorization
            enforcing those decisions.
          </p>
          <ul className="mt-5 space-y-3 text-sm">
            <li>Workspace-scoped access to tenant data</li>
            <li>Permission checks for administrative actions</li>
            <li>Audit records for supported sensitive operations</li>
          </ul>
        </div>
      </div>
    </section>
  );
}
export function FeatureShowcase() {
  return (
    <section id="showcase" className="mx-auto max-w-7xl scroll-mt-20 px-4 py-20 sm:px-6">
      <div className="grid gap-8 lg:grid-cols-2">
        <div>
          <p className="text-primary text-sm font-semibold uppercase">Inside the workspace</p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-balance">
            People, settings and tools with a consistent structure
          </h2>
          <p className="text-muted-foreground mt-4 leading-relaxed">
            Navigate from team management to workspace configuration without losing the organization
            context. Features remain tied to the plan, enabled modules and permissions.
          </p>
          <a
            href="#platform"
            className="text-primary mt-6 inline-flex items-center gap-2 text-sm underline"
          >
            Explore platform areas <ArrowRight aria-hidden="true" className="size-4" />
          </a>
        </div>
        <div
          aria-label="Illustration of workspace navigation"
          className="border-border/80 bg-muted/50 grid gap-3 rounded-3xl border p-6"
        >
          {[
            "Team members → Invitations and status",
            "Roles and groups → Access assignments",
            "Branding → Workspace identity",
            "Audit logs → Administrative activity",
          ].map((text) => (
            <div
              key={text}
              className="border-border/80 bg-card rounded-xl border p-4 text-sm shadow-xs"
            >
              {text}
            </div>
          ))}
        </div>
      </div>
      <div className="border-border/80 mt-16 grid gap-8 rounded-3xl border p-8 md:grid-cols-2">
        <h2 className="text-2xl font-bold text-balance">Plans for your workspace</h2>
        <div>
          <p className="text-muted-foreground text-sm leading-relaxed">
            Explore the published plans to review available capacity and capabilities. Workspace
            provisioning is managed by platform staff.
          </p>
          <Button asChild className="mt-5">
            <Link href={ROUTES.AUTH.PRICING}>View public plans</Link>
          </Button>
        </div>
      </div>
    </section>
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
    <section id="faq" className="border-border/80 bg-muted/40 scroll-mt-20 border-y">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-20 sm:px-6 lg:grid-cols-2">
        <h2 className="text-3xl font-bold text-balance">Common questions</h2>
        <div>
          {items.map((item) => (
            <details key={item.key} className="border-border/80 border-b py-5">
              <summary className="cursor-pointer font-semibold">{item.q}</summary>
              <div
                className="text-muted-foreground prose prose-sm dark:prose-invert mt-3 max-w-none leading-relaxed"
                dangerouslySetInnerHTML={{ __html: item.a }}
              />
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
export function PlatformSections() {
  return (
    <>
      <div className="text-muted-foreground mx-auto flex max-w-7xl flex-wrap justify-center gap-6 px-4 pb-12 text-sm">
        <span>Role-based access</span>
        <span>Separate workspaces</span>
        <span>Central administration</span>
      </div>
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
