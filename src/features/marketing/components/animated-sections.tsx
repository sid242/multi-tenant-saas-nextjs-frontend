"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  ArrowRight,
  CheckCircle2,
  FolderGit2,
  LockKeyhole,
  ShieldCheck,
  Sparkles,
  TerminalSquare,
  Users,
} from "lucide-react";

import { SectionWrapper } from "@/components/molecules/section-wrapper";
import { Badge } from "@/components/ui/badge";
import { Box } from "@/components/ui/box";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Typography } from "@/components/ui/typography";
import { ROUTES } from "@/config/routes";
import { cn } from "@/lib/utils";

import { WORKFLOW_STAGES, WORKSPACE_EXPERIENCE_TABS } from "../marketing.data";

gsap.registerPlugin(ScrollTrigger);

function useStaggerReveal(containerRef: { current: HTMLDivElement | null }, selector: string) {
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches) return;

    const ctx = gsap.context(() => {
      gsap.from(selector, {
        y: 22,
        opacity: 0,
        duration: 0.55,
        stagger: 0.08,
        ease: "power2.out",
        immediateRender: false,
        clearProps: "transform,opacity",
        scrollTrigger: {
          trigger: el,
          start: "top 84%",
          once: true,
        },
      });
    }, el);

    return () => ctx.revert();
  }, [containerRef, selector]);
}

export function ProblemSolution() {
  const ref = useRef<HTMLDivElement>(null);
  useStaggerReveal(ref, "[data-problem-item]");

  return (
    <SectionWrapper
      wrapperClassName="px-4 sm:px-6"
      containerClassName="grid items-start gap-10 py-16 md:py-20 lg:grid-cols-12"
    >
      <div ref={ref} className="contents">
        <Box className="space-y-3 lg:col-span-5">
          <Typography
            variant="small"
            weight="semibold"
            color="primary"
            as="p"
            className="leading-normal tracking-wide uppercase"
          >
            From fragmented setups to clarity
          </Typography>
          <Typography
            variant="h2"
            weight="bold"
            className="text-3xl tracking-tight text-balance lg:text-3xl"
          >
            Replace ad-hoc spreadsheets and scattered permissions
          </Typography>
          <Typography variant="muted" as="p" className="text-sm leading-relaxed text-pretty">
            As organizations grow across regions and departments, manual permission toggles break
            down. Foundation unifies tenant routing, org structure, and policy enforcement.
          </Typography>
        </Box>
        <Box className="space-y-4 lg:col-span-7">
          {[
            {
              pain: "Scattered team access",
              answer:
                "Combine structured role grants with attribute-based policies and preview exact effective access before changes go live.",
              tag: "RBAC + PBAC",
            },
            {
              pain: "Inconsistent workspace setup",
              answer:
                "Give every tenant isolated settings, verified domains, custom branding, and plan-gated operational modules from one architecture.",
              tag: "Multi-Tenant",
            },
            {
              pain: "Limited operational visibility",
              answer:
                "Keep platform support sessions, role updates, and workspace mutations recorded in an inspectable audit trail.",
              tag: "Audit Trail",
            },
          ].map((item) => (
            <Box
              key={item.pain}
              data-problem-item=""
              className="bg-card border-border/80 shadow-specular rounded-2xl border p-5 sm:p-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Typography variant="h3" weight="semibold" className="text-base lg:text-base">
                  {item.pain}
                </Typography>
                <Badge variant="neutral">{item.tag}</Badge>
              </div>
              <Typography variant="muted" as="p" className="mt-2 text-sm leading-relaxed">
                {item.answer}
              </Typography>
            </Box>
          ))}
        </Box>
      </div>
    </SectionWrapper>
  );
}

export function WorkflowSection() {
  const [activeStep, setActiveStep] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  useStaggerReveal(ref, "[data-workflow-step]");

  return (
    <SectionWrapper
      id="how-it-works"
      wrapperClassName="border-border/80 bg-muted/40 scroll-mt-20 border-y px-4 sm:px-6"
      containerClassName="py-16 md:py-20 lg:py-24"
    >
      <div ref={ref} className="space-y-10">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div className="max-w-2xl space-y-3">
            <Typography
              variant="small"
              weight="semibold"
              color="primary"
              as="p"
              className="leading-normal tracking-wide uppercase"
            >
              Execution Lifecycle
            </Typography>
            <Typography
              variant="h2"
              weight="bold"
              className="text-3xl tracking-tight text-balance lg:text-3xl"
            >
              From workspace provisioning to audited daily operations
            </Typography>
          </div>
          <Typography variant="help" as="span">
            Click any stage to inspect its artifact
          </Typography>
        </div>

        <ol className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {WORKFLOW_STAGES.map((stage, index) => {
            const isActive = activeStep === index;
            return (
              <li key={stage.step} data-workflow-step="">
                <button
                  type="button"
                  onClick={() => setActiveStep(index)}
                  aria-pressed={isActive}
                  className={cn(
                    "focus-visible:ring-ring flex h-full w-full cursor-pointer flex-col justify-between rounded-2xl border p-5 text-left transition-all focus-visible:ring-2 focus-visible:outline-none",
                    isActive
                      ? "bg-card border-primary/50 ring-primary/15 shadow-sm ring-2"
                      : "bg-card/75 border-border/80 hover:bg-card",
                  )}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={cn(
                          "flex size-9 items-center justify-center rounded-xl font-mono text-xs font-bold transition-colors",
                          isActive
                            ? "bg-primary text-primary-foreground"
                            : "bg-primary/10 text-primary",
                        )}
                      >
                        {stage.step}
                      </span>
                      <Badge variant="outline" className="text-xs">
                        {stage.actor}
                      </Badge>
                    </div>
                    <Typography
                      variant="h3"
                      weight="semibold"
                      className="mt-4 text-base lg:text-base"
                    >
                      {stage.title}
                    </Typography>
                    <Typography
                      variant="muted"
                      as="p"
                      className="mt-2 text-xs leading-relaxed sm:text-sm"
                    >
                      {stage.description}
                    </Typography>
                  </div>

                  <div className="border-border/70 mt-5 border-t pt-3">
                    <Typography variant="help" as="span" className="font-mono">
                      {stage.artifact}
                    </Typography>
                  </div>
                </button>
              </li>
            );
          })}
        </ol>
      </div>
    </SectionWrapper>
  );
}

export function UseCasesSection() {
  const ref = useRef<HTMLDivElement>(null);
  useStaggerReveal(ref, "[data-usecase-card]");

  return (
    <SectionWrapper wrapperClassName="px-4 sm:px-6" containerClassName="py-16 md:py-20">
      <div ref={ref} className="space-y-8">
        <div className="max-w-2xl space-y-3">
          <Typography
            variant="small"
            weight="semibold"
            color="primary"
            as="p"
            className="leading-normal tracking-wide uppercase"
          >
            Role Perspectives
          </Typography>
          <Typography
            variant="h2"
            weight="bold"
            className="text-3xl tracking-tight text-balance lg:text-3xl"
          >
            A focused experience for every responsibility
          </Typography>
        </div>

        <Box className="grid gap-4 md:grid-cols-2">
          {[
            {
              icon: TerminalSquare,
              title: "Platform operators",
              scope: "/platform/*",
              text: "Oversee workspaces, plans, billing catalogs, platform staff, and audited support sessions from an isolated control plane.",
            },
            {
              icon: ShieldCheck,
              title: "Workspace administrators",
              scope: "/w/{slug}/settings/*",
              text: "Configure workspace branding, verified SSO, roles, PBAC policies, seat-aware invitations, and audit log reviews.",
            },
            {
              icon: Users,
              title: "Team managers",
              scope: "/w/{slug}/org",
              text: "Coordinate departments, shift schedules, reporting hierarchies, tasks, and scoped CRM leads within assigned boundaries.",
            },
            {
              icon: FolderGit2,
              title: "Team members",
              scope: "/w/{slug}/dashboard",
              text: "Collaborate inside tasks, calendar, shared files, team chat, and WhatsApp workflows tailored to their granted capabilities.",
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <Box
                key={item.title}
                data-usecase-card=""
                className="bg-card border-border/80 shadow-specular rounded-2xl border p-6"
              >
                <div className="flex items-start justify-between gap-3">
                  <span className="bg-primary/10 text-primary flex size-10 items-center justify-center rounded-xl">
                    <Icon aria-hidden="true" className="size-5" />
                  </span>
                  <Badge variant="neutral" className="font-mono text-xs">
                    {item.scope}
                  </Badge>
                </div>
                <Typography variant="h3" weight="semibold" className="mt-4 text-base lg:text-base">
                  {item.title}
                </Typography>
                <Typography variant="muted" as="p" className="mt-2 text-sm leading-relaxed">
                  {item.text}
                </Typography>
              </Box>
            );
          })}
        </Box>
      </div>
    </SectionWrapper>
  );
}

export function SecuritySection() {
  const ref = useRef<HTMLDivElement>(null);
  useStaggerReveal(ref, "[data-security-card]");

  return (
    <SectionWrapper
      wrapperClassName="border-border/80 bg-muted/40 border-y px-4 sm:px-6"
      containerClassName="py-16 md:py-20"
    >
      <div ref={ref} className="grid items-center gap-10 lg:grid-cols-12">
        <Box className="space-y-5 lg:col-span-6">
          <div className="bg-primary/10 text-primary inline-flex size-12 items-center justify-center rounded-2xl">
            <LockKeyhole aria-hidden="true" className="size-6" />
          </div>
          <Typography
            variant="h2"
            weight="bold"
            className="text-3xl tracking-tight text-balance lg:text-3xl"
          >
            Strict separation between platform and tenant boundaries
          </Typography>
          <Typography variant="p" color="muted" className="leading-relaxed text-pretty">
            Platform staff and workspace members authenticate through separate cookies, routes, and
            permission gates. Frontend visibility mirrors backend authorization—never trusting
            client-supplied tenant identifiers.
          </Typography>
          <ul className="space-y-2.5 text-sm">
            {[
              "Resolved tenant context per request via host, custom domain, or slug",
              "Zero-exposure UI gating paired with authoritative backend enforcement",
              "Audited support sessions and traceable administrative diffs",
            ].map((point) => (
              <li key={point} className="flex items-start gap-2.5">
                <CheckCircle2 aria-hidden="true" className="text-primary mt-0.5 size-4 shrink-0" />
                <span>{point}</span>
              </li>
            ))}
          </ul>
        </Box>

        <Box className="grid gap-4 sm:grid-cols-2 lg:col-span-6">
          {[
            {
              badge: "Control Plane",
              title: "Platform Console",
              points: [
                "Separate staff cookie & MFA flow",
                "Tenant provisioning & plan management",
                "Consent-bound support sessions",
              ],
            },
            {
              badge: "Tenant Plane",
              title: "Customer Workspace",
              points: [
                "Scoped httpOnly session & CSRF origin checks",
                "Per-request CSP nonce & strict headers",
                "Isolated branding, SSO, and RBAC/PBAC",
              ],
            },
          ].map((plane) => (
            <div
              key={plane.title}
              data-security-card=""
              className="bg-card border-border/80 shadow-specular rounded-2xl border p-6"
            >
              <Badge variant="outline" className="border-primary/30 text-primary">
                {plane.badge}
              </Badge>
              <Typography variant="h3" weight="semibold" className="mt-4 text-lg lg:text-lg">
                {plane.title}
              </Typography>
              <ul className="mt-4 space-y-2.5 text-xs leading-relaxed">
                {plane.points.map((pt) => (
                  <li key={pt} className="text-muted-foreground flex items-start gap-2">
                    <Sparkles
                      aria-hidden="true"
                      className="text-primary mt-0.5 size-3.5 shrink-0"
                    />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </Box>
      </div>
    </SectionWrapper>
  );
}

export function FeatureShowcase() {
  const [activeTab, setActiveTab] = useState<string>(WORKSPACE_EXPERIENCE_TABS[0]?.id ?? "team");
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const panel = panelRef.current;
    if (!panel) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        panel,
        { y: 10, opacity: 0.45 },
        { y: 0, opacity: 1, duration: 0.3, ease: "power2.out", clearProps: "transform,opacity" },
      );
    }, panel);

    return () => ctx.revert();
  }, [activeTab]);

  return (
    <SectionWrapper
      id="showcase"
      wrapperClassName="scroll-mt-20 px-4 sm:px-6"
      containerClassName="py-16 md:py-20"
    >
      <Box className="grid items-start gap-10 lg:grid-cols-12">
        <Box className="space-y-4 lg:col-span-5">
          <Typography
            variant="small"
            weight="semibold"
            color="primary"
            as="p"
            className="leading-normal tracking-wide uppercase"
          >
            Inside the workspace
          </Typography>
          <Typography
            variant="h2"
            weight="bold"
            className="text-3xl tracking-tight text-balance lg:text-3xl"
          >
            People, policies, branding, and auditability in one structure
          </Typography>
          <Typography variant="p" color="muted" className="text-sm leading-relaxed text-pretty">
            Explore the core surfaces inside every tenant workspace. Capabilities stay bound to your
            active subscription plan, enabled modules, and granted permissions.
          </Typography>
          <div className="flex flex-wrap gap-3 pt-2">
            <Button asChild variant="outline">
              <a href="#platform">
                Back to 3D architecture <ArrowRight aria-hidden="true" />
              </a>
            </Button>
          </div>
        </Box>

        <Box className="lg:col-span-7">
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList
              aria-label="Workspace capability areas"
              className="flex h-auto w-full flex-wrap justify-start gap-1 sm:inline-flex sm:w-auto"
            >
              {WORKSPACE_EXPERIENCE_TABS.map((tab) => (
                <TabsTrigger key={tab.id} value={tab.id}>
                  {tab.label}
                </TabsTrigger>
              ))}
            </TabsList>

            <div ref={panelRef}>
              {WORKSPACE_EXPERIENCE_TABS.map((tab) => (
                <TabsContent key={tab.id} value={tab.id}>
                  <div className="bg-card border-border/80 shadow-specular rounded-3xl border p-6 sm:p-7">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Typography variant="h3" weight="bold" className="text-lg lg:text-lg">
                        {tab.headline}
                      </Typography>
                      <Badge variant="neutral" className="font-mono text-xs">
                        {tab.routeHint}
                      </Badge>
                    </div>
                    <Typography variant="muted" as="p" className="mt-2 text-sm leading-relaxed">
                      {tab.description}
                    </Typography>

                    <div className="mt-5 space-y-2.5">
                      {tab.rows.map((row) => (
                        <div
                          key={row.name}
                          className="bg-muted/45 border-border/70 flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3.5"
                        >
                          <div>
                            <Typography
                              variant="small"
                              weight="semibold"
                              as="span"
                              className="block"
                            >
                              {row.name}
                            </Typography>
                            <Typography variant="help" as="span" className="mt-0.5 block">
                              {row.meta}
                            </Typography>
                          </div>
                          <Badge variant="success">{row.status}</Badge>
                        </div>
                      ))}
                    </div>
                  </div>
                </TabsContent>
              ))}
            </div>
          </Tabs>
        </Box>
      </Box>

      {/* Plans Bridge Card */}
      <Box className="bg-card border-border/80 shadow-specular mt-16 grid items-center gap-8 rounded-3xl border p-8 md:grid-cols-12">
        <div className="space-y-2 md:col-span-7">
          <Badge variant="outline" className="border-primary/30 text-primary">
            Public Plan Catalog
          </Badge>
          <Typography variant="h2" weight="bold" className="text-2xl text-balance">
            Compare plans, seat quotas, and module availability
          </Typography>
          <Typography variant="muted" as="p" className="text-sm leading-relaxed">
            Inspect transparent monthly and annual plan tiers before requesting workspace
            provisioning from platform operators.
          </Typography>
        </div>
        <div className="flex flex-wrap gap-3 md:col-span-5 md:justify-end">
          <Button asChild size="lg">
            <Link href={ROUTES.AUTH.PRICING}>
              View public plans <ArrowRight aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </Box>
    </SectionWrapper>
  );
}
