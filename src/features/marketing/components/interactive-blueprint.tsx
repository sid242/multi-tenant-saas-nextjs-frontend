"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  ArrowUpRight,
  Building2,
  CheckCircle2,
  FileClock,
  Layers,
  LockKeyhole,
  Network,
  ShieldAlert,
  UserCheck,
} from "lucide-react";

import { SectionWrapper } from "@/components/molecules/section-wrapper";
import { Badge } from "@/components/ui/badge";
import { Box } from "@/components/ui/box";
import { Typography } from "@/components/ui/typography";
import { cn } from "@/lib/utils";

import {
  getSimulatedRoleProfile,
  getTopologyNodeById,
  SIMULATED_ROLE_PROFILES,
  TOPOLOGY_NODES,
  type SimulatedRoleProfile,
  type TopologyNodeId,
} from "../marketing.data";

gsap.registerPlugin(ScrollTrigger);

const LAYER_ICONS: Record<TopologyNodeId, typeof Building2> = {
  tenancy: Building2,
  access: LockKeyhole,
  organization: Network,
  operations: Layers,
  governance: FileClock,
};

const VERDICT_BADGE_VARIANT: Record<"ALLOW" | "SCOPED" | "READ", "success" | "warning" | "info"> = {
  ALLOW: "success",
  SCOPED: "warning",
  READ: "info",
};

export function InteractiveBlueprint() {
  const [selectedRoleId, setSelectedRoleId] = useState<SimulatedRoleProfile["id"]>("admin");
  const [selectedLayerId, setSelectedLayerId] = useState<TopologyNodeId>("access");

  const sectionRef = useRef<HTMLDivElement>(null);
  const tracePanelRef = useRef<HTMLDivElement>(null);

  const roleProfile = getSimulatedRoleProfile(selectedRoleId);
  const activeLayer = getTopologyNodeById(selectedLayerId);
  const activeDecision = roleProfile.decisions[activeLayer.id];
  const ActiveIcon = LAYER_ICONS[activeLayer.id];

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches) return;

    const ctx = gsap.context(() => {
      gsap.from("[data-blueprint-card]", {
        y: 24,
        opacity: 0,
        duration: 0.55,
        stagger: 0.07,
        ease: "power2.out",
        immediateRender: false,
        clearProps: "transform,opacity",
        scrollTrigger: {
          trigger: section,
          start: "top 82%",
          once: true,
        },
      });
    }, section);

    return () => ctx.revert();
  }, []);

  useEffect(() => {
    const panel = tracePanelRef.current;
    if (!panel) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        panel,
        { y: 10, opacity: 0.4 },
        { y: 0, opacity: 1, duration: 0.3, ease: "power2.out", clearProps: "transform,opacity" },
      );
    }, panel);

    return () => ctx.revert();
  }, [selectedRoleId, selectedLayerId]);

  return (
    <SectionWrapper
      id="platform"
      wrapperClassName="border-border/80 bg-muted/40 scroll-mt-20 border-b px-4 sm:px-6"
      containerClassName="py-16 md:py-20 lg:py-24"
    >
      <div ref={sectionRef} className="space-y-10">
        {/* Header + Role Context Switcher */}
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-2xl space-y-3">
            <Typography
              variant="small"
              weight="semibold"
              color="primary"
              as="p"
              className="leading-normal tracking-wide uppercase"
            >
              Interactive Architecture Blueprint
            </Typography>
            <Typography
              variant="h2"
              weight="bold"
              className="text-3xl tracking-tight text-balance lg:text-3xl"
            >
              Simulate how roles, policies, and tenant boundaries work together
            </Typography>
            <Typography variant="muted" as="p" className="text-base leading-relaxed text-pretty">
              Switch between team personas below to preview how Foundation evaluates workspace
              layers before rolling out permissions to your organization.
            </Typography>
          </div>

          {/* Role Profile Selector */}
          <div
            role="group"
            aria-label="Simulated role perspective"
            className="bg-card border-border/80 grid w-full grid-cols-3 gap-1 rounded-2xl border p-1.5 shadow-xs sm:inline-flex sm:w-auto sm:flex-wrap sm:gap-1.5"
          >
            {SIMULATED_ROLE_PROFILES.map((profile) => {
              const isSelected = profile.id === selectedRoleId;
              return (
                <button
                  key={profile.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setSelectedRoleId(profile.id)}
                  className={cn(
                    "focus-visible:ring-ring inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-medium transition-all focus-visible:ring-2 focus-visible:outline-none sm:px-3.5",
                    isSelected
                      ? "bg-primary text-primary-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground hover:bg-muted/70",
                  )}
                >
                  <UserCheck aria-hidden="true" className="hidden size-3.5 shrink-0 sm:inline" />
                  <span className="truncate">{profile.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 12-Col Blueprint Explorer (Mobile compact switcher + Desktop master/detail) */}
        <Box className="grid items-start gap-5 lg:grid-cols-12 lg:gap-6">
          {/* Mobile / Tablet Compact Layer Tabs (< lg) */}
          <div
            role="tablist"
            aria-label="Architecture layers"
            className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:hidden"
          >
            {TOPOLOGY_NODES.map((layer) => {
              const Icon = LAYER_ICONS[layer.id];
              const decision = roleProfile.decisions[layer.id];
              const isSelected = layer.id === selectedLayerId;
              return (
                <button
                  key={layer.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setSelectedLayerId(layer.id)}
                  className={cn(
                    "focus-visible:ring-ring flex cursor-pointer items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left text-xs font-medium transition-all focus-visible:ring-2 focus-visible:outline-none",
                    isSelected
                      ? "bg-primary text-primary-foreground border-primary shadow-xs"
                      : "bg-card border-border/80 text-muted-foreground hover:text-foreground",
                  )}
                >
                  <span className="flex min-w-0 items-center gap-1.5">
                    <Icon aria-hidden="true" className="size-3.5 shrink-0" />
                    <span className="truncate">{layer.shortLabel}</span>
                  </span>
                  <span
                    className={cn(
                      "rounded-full px-1.5 py-0.5 text-xs font-semibold",
                      isSelected ? "bg-primary-foreground/20" : "bg-muted text-foreground",
                    )}
                  >
                    {decision.verdict}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Desktop Left: 5 Architecture Layers */}
          <div className="hidden space-y-3 lg:col-span-5 lg:block">
            {TOPOLOGY_NODES.map((layer) => {
              const Icon = LAYER_ICONS[layer.id];
              const decision = roleProfile.decisions[layer.id];
              const isSelected = layer.id === selectedLayerId;

              return (
                <button
                  key={layer.id}
                  type="button"
                  data-blueprint-card=""
                  aria-pressed={isSelected}
                  onClick={() => setSelectedLayerId(layer.id)}
                  className={cn(
                    "focus-visible:ring-ring w-full cursor-pointer rounded-2xl border p-4 text-left transition-all focus-visible:ring-2 focus-visible:outline-none",
                    isSelected
                      ? "bg-card border-primary/50 ring-primary/15 shadow-sm ring-2"
                      : "bg-card/75 border-border/80 hover:bg-card hover:border-border",
                  )}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <span
                        className={cn(
                          "flex size-10 shrink-0 items-center justify-center rounded-xl transition-colors",
                          isSelected
                            ? "bg-primary text-primary-foreground"
                            : "bg-primary/10 text-primary",
                        )}
                      >
                        <Icon aria-hidden="true" className="size-5" />
                      </span>
                      <div>
                        <Typography variant="help" as="span" className="block">
                          {layer.layerTag}
                        </Typography>
                        <Typography
                          variant="h3"
                          weight="semibold"
                          className="mt-0.5 text-base lg:text-base"
                        >
                          {layer.label}
                        </Typography>
                      </div>
                    </div>
                    <Badge variant={VERDICT_BADGE_VARIANT[decision.verdict]}>
                      {decision.verdict}
                    </Badge>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right: Live Evaluation & Plan Outcome Inspector */}
          <div
            ref={tracePanelRef}
            data-blueprint-card=""
            className="bg-card border-border/80 shadow-specular rounded-3xl border p-5 sm:p-8 lg:col-span-7"
          >
            {/* Active Persona Banner */}
            <div className="border-border/80 flex flex-wrap items-center justify-between gap-3 border-b pb-5">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="outline" className="border-primary/30 text-primary">
                    {roleProfile.label}
                  </Badge>
                  <Badge variant="neutral">{roleProfile.roleBadge}</Badge>
                  <Typography variant="help" as="span" className="font-mono">
                    dept: {roleProfile.department}
                  </Typography>
                </div>
                <Typography variant="muted" as="p" className="mt-2 text-sm">
                  {roleProfile.scopeSummary}
                </Typography>
              </div>
            </div>

            {/* Active Layer Details */}
            <div className="mt-6 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="bg-primary/10 text-primary flex size-11 shrink-0 items-center justify-center rounded-xl">
                    <ActiveIcon aria-hidden="true" className="size-5" />
                  </span>
                  <div>
                    <Typography variant="h3" weight="bold" className="text-xl lg:text-xl">
                      {activeLayer.label}
                    </Typography>
                    <Typography variant="help" as="span" className="font-mono">
                      Route surface: {activeLayer.surfacePath}
                    </Typography>
                  </div>
                </div>
                <Badge
                  variant={VERDICT_BADGE_VARIANT[activeDecision.verdict]}
                  className="px-2.5 py-1"
                >
                  Evaluation: {activeDecision.verdict}
                </Badge>
              </div>

              <Typography variant="p" color="muted" className="text-sm leading-relaxed">
                {activeLayer.summary}
              </Typography>

              {/* Simulated Policy Trace Box */}
              <div className="bg-muted/50 border-border/80 rounded-2xl border p-4 sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Typography
                    variant="small"
                    weight="semibold"
                    as="span"
                    className="flex items-center gap-2"
                  >
                    <ShieldAlert aria-hidden="true" className="text-primary size-4" />
                    Simulated Policy Evaluation Trace
                  </Typography>
                  <Typography variant="help" as="span" className="font-mono">
                    {activeDecision.rule}
                  </Typography>
                </div>

                <div className="mt-3 flex flex-wrap gap-2">
                  {activeDecision.permissions.map((perm) => (
                    <Badge key={perm} variant="outline" className="bg-background font-mono text-xs">
                      {perm}
                    </Badge>
                  ))}
                </div>
              </div>

              {/* Architectural Capabilities */}
              <div className="space-y-2.5">
                <Typography variant="small" weight="semibold" as="span" className="block">
                  Built-in architecture guarantees
                </Typography>
                <ul className="grid gap-2.5 sm:grid-cols-3">
                  {activeLayer.capabilities.map((item) => (
                    <li
                      key={item}
                      className="bg-background border-border/80 flex items-start gap-2 rounded-xl border p-3 text-xs leading-relaxed"
                    >
                      <CheckCircle2
                        aria-hidden="true"
                        className="text-primary mt-0.5 size-4 shrink-0"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Outcome Callout */}
              <div className="bg-primary/5 border-primary/20 flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-4">
                <div className="space-y-0.5">
                  <Typography
                    variant="small"
                    weight="semibold"
                    as="span"
                    className="text-primary block"
                  >
                    Operational Outcome
                  </Typography>
                  <Typography variant="muted" as="p" className="text-xs sm:text-sm">
                    {activeLayer.outcome}
                  </Typography>
                </div>
                <a
                  href="#showcase"
                  className="text-primary inline-flex items-center gap-1 text-xs font-semibold underline underline-offset-4"
                >
                  Inspect workspace views <ArrowUpRight aria-hidden="true" className="size-3.5" />
                </a>
              </div>
            </div>
          </div>
        </Box>
      </div>
    </SectionWrapper>
  );
}
