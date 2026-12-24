"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import gsap from "gsap";
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  FileClock,
  Layers,
  LockKeyhole,
  Network,
  ShieldCheck,
} from "lucide-react";

import { SectionWrapper } from "@/components/molecules/section-wrapper";
import { Badge } from "@/components/ui/badge";
import { Box } from "@/components/ui/box";
import { Button } from "@/components/ui/button";
import { Typography } from "@/components/ui/typography";
import { ROUTES } from "@/config/routes";
import { cn } from "@/lib/utils";

import { getTopologyNodeById, TOPOLOGY_NODES, type TopologyNodeId } from "../marketing.data";
import { WorkspaceTopologyCanvas } from "./workspace-topology-canvas";

const NODE_ICONS: Record<TopologyNodeId, typeof Building2> = {
  tenancy: Building2,
  access: LockKeyhole,
  organization: Network,
  operations: Layers,
  governance: FileClock,
};

export function HeroSection() {
  const [activeNodeId, setActiveNodeId] = useState<TopologyNodeId>("tenancy");
  const rootRef = useRef<HTMLDivElement>(null);
  const inspectorRef = useRef<HTMLDivElement>(null);

  const activeNode = getTopologyNodeById(activeNodeId);
  const ActiveIcon = NODE_ICONS[activeNode.id];

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches) return;

    const ctx = gsap.context(() => {
      gsap.from("[data-hero-enter]", {
        y: 22,
        opacity: 0,
        duration: 0.7,
        stagger: 0.08,
        ease: "power3.out",
        clearProps: "transform,opacity",
      });
    }, root);

    return () => ctx.revert();
  }, []);

  useEffect(() => {
    const inspector = inspectorRef.current;
    if (!inspector) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        inspector,
        { y: 8, opacity: 0.45 },
        { y: 0, opacity: 1, duration: 0.32, ease: "power2.out", clearProps: "transform,opacity" },
      );
    }, inspector);

    return () => ctx.revert();
  }, [activeNodeId]);

  return (
    <SectionWrapper
      wrapperClassName="relative overflow-hidden border-b border-border/70 px-4 sm:px-6"
      containerClassName="py-12 md:py-16 lg:py-20"
    >
      {/* Subtle grid texture & ambient glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(var(--border)_1px,transparent_1px)] opacity-45"
        style={{ backgroundSize: "24px 24px" }}
      />
      <div
        aria-hidden="true"
        className="bg-primary/10 pointer-events-none absolute -top-28 right-0 -z-10 size-96 rounded-full blur-3xl"
      />

      <div ref={rootRef} className="grid items-start gap-8 lg:grid-cols-12 lg:gap-12">
        {/* Left Copy Column */}
        <Box className="space-y-5 sm:space-y-6 lg:col-span-6 lg:pt-4">
          <div data-hero-enter="">
            <Badge
              variant="outline"
              className="border-primary/30 bg-primary/8 text-primary rounded-full px-3 py-1 text-xs font-semibold sm:px-3.5"
            >
              <ShieldCheck aria-hidden="true" className="size-3.5 shrink-0" />
              <span className="truncate">Multi-Tenant SaaS Foundation · RBAC + PBAC</span>
            </Badge>
          </div>

          <Typography
            data-hero-enter=""
            variant="h1"
            weight="bold"
            className="text-3xl leading-[1.12] tracking-tight text-balance sm:text-5xl lg:text-6xl"
          >
            One workspace architecture for teams, access, and daily operations
          </Typography>

          <Typography
            data-hero-enter=""
            variant="p"
            color="muted"
            className="max-w-xl text-sm leading-relaxed text-pretty sm:text-lg"
          >
            Give every organization an isolated workspace with verified domain routing, layered role
            and policy boundaries, org hierarchy, and auditable everyday tools—engineered from a
            single unified platform.
          </Typography>

          <div
            data-hero-enter=""
            className="flex flex-col gap-2.5 pt-1 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3"
          >
            <Button asChild size="lg" className="w-full sm:w-auto">
              <Link href={ROUTES.AUTH.REGISTER}>
                Create an account <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="w-full sm:w-auto">
              <a href="#platform">Explore live blueprint</a>
            </Button>
            <Button asChild size="lg" variant="ghost" className="w-full sm:w-auto">
              <Link href={ROUTES.AUTH.PRICING}>View plans</Link>
            </Button>
          </div>

          <Typography data-hero-enter="" variant="muted" as="p">
            Already belong to a workspace?{" "}
            <Link
              href={ROUTES.AUTH.LOGIN}
              className="text-primary font-medium underline underline-offset-4"
            >
              Sign in to continue
            </Link>
          </Typography>

          {/* Compact verified platform pillars */}
          <div
            data-hero-enter=""
            className="border-border/80 grid grid-cols-2 gap-3 border-t pt-6 sm:grid-cols-4"
          >
            {[
              { label: "Isolation", value: "Tenant-scoped" },
              { label: "Authorization", value: "RBAC + PBAC" },
              { label: "Org Model", value: "Depts & Shifts" },
              { label: "Visibility", value: "Audit Trail" },
            ].map((stat) => (
              <div
                key={stat.label}
                className="bg-card/70 border-border/70 rounded-xl border p-3 shadow-xs"
              >
                <Typography variant="help" as="span" className="block">
                  {stat.label}
                </Typography>
                <Typography variant="small" weight="semibold" as="span" className="mt-1 block">
                  {stat.value}
                </Typography>
              </div>
            ))}
          </div>
        </Box>

        {/* Right Interactive Three.js Stage + Live Node Inspector */}
        <Box data-hero-enter="" className="space-y-3 lg:col-span-6">
          <WorkspaceTopologyCanvas activeNodeId={activeNodeId} onSelectNode={setActiveNodeId} />

          {/* Interactive layer pills synced bidirectionally with 3D nodes */}
          <div
            role="tablist"
            aria-label="Inspect architecture layers"
            className="flex flex-wrap gap-1.5"
          >
            {TOPOLOGY_NODES.map((node) => {
              const Icon = NODE_ICONS[node.id];
              const isSelected = node.id === activeNodeId;
              return (
                <button
                  key={node.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setActiveNodeId(node.id)}
                  className={cn(
                    "focus-visible:ring-ring inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition-all focus-visible:ring-2 focus-visible:outline-none",
                    isSelected
                      ? "bg-primary text-primary-foreground border-primary shadow-xs"
                      : "bg-card border-border/80 text-muted-foreground hover:text-foreground hover:bg-muted/60",
                  )}
                >
                  <Icon aria-hidden="true" className="size-3.5" />
                  {node.shortLabel}
                </button>
              );
            })}
          </div>

          {/* Live Inspector Panel */}
          <div
            ref={inspectorRef}
            role="tabpanel"
            aria-label={activeNode.label}
            className="bg-card border-border/80 shadow-specular rounded-2xl border p-5"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="bg-primary/10 text-primary flex size-10 shrink-0 items-center justify-center rounded-xl">
                  <ActiveIcon aria-hidden="true" className="size-5" />
                </span>
                <div>
                  <Typography
                    variant="help"
                    as="span"
                    className="text-primary font-semibold uppercase"
                  >
                    {activeNode.layerTag}
                  </Typography>
                  <Typography
                    variant="h3"
                    weight="semibold"
                    as="h2"
                    className="text-base lg:text-base"
                  >
                    {activeNode.label}
                  </Typography>
                </div>
              </div>
              <Badge variant="neutral" className="font-mono text-xs">
                {activeNode.surfacePath}
              </Badge>
            </div>

            <Typography variant="muted" as="p" className="mt-3 text-sm leading-relaxed">
              {activeNode.summary}
            </Typography>

            <ul className="mt-4 grid gap-2 sm:grid-cols-3">
              {activeNode.capabilities.map((cap) => (
                <li
                  key={cap}
                  className="bg-muted/50 border-border/70 flex items-start gap-2 rounded-xl border p-2.5 text-xs leading-snug"
                >
                  <CheckCircle2
                    aria-hidden="true"
                    className="text-primary mt-0.5 size-3.5 shrink-0"
                  />
                  <span>{cap}</span>
                </li>
              ))}
            </ul>
          </div>
        </Box>
      </div>
    </SectionWrapper>
  );
}
