export type TopologyNodeId = "tenancy" | "access" | "organization" | "operations" | "governance";

export interface TopologyNode {
  id: TopologyNodeId;
  label: string;
  shortLabel: string;
  layerTag: string;
  summary: string;
  outcome: string;
  surfacePath: string;
  capabilities: readonly string[];
  colorToken: "--primary" | "--chart-2" | "--chart-3" | "--chart-4" | "--chart-5";
  position: readonly [number, number, number];
}

export const TOPOLOGY_NODES: readonly TopologyNode[] = [
  {
    id: "tenancy",
    label: "Multi-Tenant Core",
    shortLabel: "Tenancy",
    layerTag: "Layer 01 · Isolation",
    summary:
      "Every organization runs inside a verified tenant boundary with subdomain, custom domain, or /w/{slug} path routing.",
    outcome: "Requests bind strictly to the resolved tenant context before data access.",
    surfacePath: "/settings/url",
    capabilities: [
      "Shared or dedicated tenant DB routing",
      "Canonical host & slug redirect history",
      "Automatic workspace context switching",
    ],
    colorToken: "--primary",
    position: [0, 1.55, 0.35],
  },
  {
    id: "access",
    label: "RBAC + PBAC Engine",
    shortLabel: "Access",
    layerTag: "Layer 02 · Authorization",
    summary:
      "Combine structured roles and user groups with attribute-driven allow/deny policies and pre-rollout simulation.",
    outcome: "Test effective member access before publishing changes to live teams.",
    surfacePath: "/policies",
    capabilities: [
      "Module-scoped resource:action permissions",
      "Priority-ordered allow & deny condition trees",
      "Interactive Access Simulator & explain trace",
    ],
    colorToken: "--chart-4",
    position: [1.75, 0.45, 0.7],
  },
  {
    id: "organization",
    label: "Org & Hierarchy",
    shortLabel: "Org Tree",
    layerTag: "Layer 03 · Structure",
    summary:
      "Model departments, shifts, user groups, and reporting hierarchy so responsibilities stay aligned as teams scale.",
    outcome: "Seat limits, invitations, and manager visibility stay synchronized.",
    surfacePath: "/org",
    capabilities: [
      "Department & shift assignment workflows",
      "Reporting hierarchy & team boundaries",
      "Seat-quota-aware member invitations",
    ],
    colorToken: "--chart-2",
    position: [1.15, -1.4, -0.45],
  },
  {
    id: "operations",
    label: "Daily Operations",
    shortLabel: "Operations",
    layerTag: "Layer 04 · Execution",
    summary:
      "Equip teams with tasks, calendar scheduling, CRM leads, shared files, team chat, WhatsApp Business, and email templates.",
    outcome: "Modules activate per workspace plan and respect active role boundaries.",
    surfacePath: "/dashboard",
    capabilities: [
      "Tasks, calendar & optional CRM leads",
      "Team chat, WhatsApp & email templates",
      "Presigned file storage with version tracking",
    ],
    colorToken: "--chart-3",
    position: [-1.35, -1.25, 0.55],
  },
  {
    id: "governance",
    label: "Audit & Governance",
    shortLabel: "Governance",
    layerTag: "Layer 05 · Compliance",
    summary:
      "Separate platform operations from tenant workspaces with audited support sessions, OIDC/SAML SSO, and workspace branding.",
    outcome: "Every sensitive administrative action leaves a verifiable audit record.",
    surfacePath: "/audit-logs",
    capabilities: [
      "Tamper-evident administrative audit logs",
      "Workspace SSO (OIDC / SAML) & security policy",
      "White-label branding & public plan controls",
    ],
    colorToken: "--chart-5",
    position: [-1.65, 0.55, -0.6],
  },
] as const;

export interface SimulatedRoleProfile {
  id: "admin" | "manager" | "member";
  label: string;
  roleBadge: string;
  scopeSummary: string;
  department: string;
  decisions: Record<
    TopologyNodeId,
    {
      verdict: "ALLOW" | "SCOPED" | "READ";
      rule: string;
      permissions: readonly string[];
    }
  >;
}

export const SIMULATED_ROLE_PROFILES: readonly SimulatedRoleProfile[] = [
  {
    id: "admin",
    label: "Workspace Admin",
    roleBadge: "Full Tenant Scope",
    scopeSummary: "Can configure workspace identity, roles, policies, and team invitations.",
    department: "Operations & IT",
    decisions: {
      tenancy: {
        verdict: "ALLOW",
        rule: "role:admin -> tenant.settings:update",
        permissions: ["settings:read", "settings:update", "branding:manage"],
      },
      access: {
        verdict: "ALLOW",
        rule: "role:admin -> roles & policies write",
        permissions: ["roles:manage", "policies:manage", "groups:manage"],
      },
      organization: {
        verdict: "ALLOW",
        rule: "role:admin -> org & member invitations",
        permissions: ["members:invite", "departments:manage", "shifts:manage"],
      },
      operations: {
        verdict: "ALLOW",
        rule: "plan:enabled -> all workspace modules",
        permissions: ["tasks:manage", "leads:manage", "files:manage"],
      },
      governance: {
        verdict: "READ",
        rule: "audit:immutable -> read-only workspace trail",
        permissions: ["audit:read", "sso:configure", "billing:manage"],
      },
    },
  },
  {
    id: "manager",
    label: "Team Manager",
    roleBadge: "Department Scope",
    scopeSummary: "Manages assigned department workflows, team tasks, and scoped CRM leads.",
    department: "Regional Sales",
    decisions: {
      tenancy: {
        verdict: "READ",
        rule: "tenant:active -> workspace branding read",
        permissions: ["workspace:read"],
      },
      access: {
        verdict: "READ",
        rule: "pbac:deny_policy -> role editing restricted",
        permissions: ["groups:read", "members:read"],
      },
      organization: {
        verdict: "SCOPED",
        rule: "pbac:department == actor.department",
        permissions: ["departments:read", "hierarchy:read", "shifts:assign"],
      },
      operations: {
        verdict: "SCOPED",
        rule: "pbac:owner_or_team -> leads & tasks",
        permissions: ["tasks:assign", "leads:update", "chat:participate"],
      },
      governance: {
        verdict: "READ",
        rule: "role:manager -> activity visibility only",
        permissions: ["activity:read"],
      },
    },
  },
  {
    id: "member",
    label: "Team Member",
    roleBadge: "Assigned Scope",
    scopeSummary:
      "Works inside assigned tasks, calendar, chat, and shared files without admin clutter.",
    department: "Customer Delivery",
    decisions: {
      tenancy: {
        verdict: "READ",
        rule: "session:tenant_slug -> active workspace",
        permissions: ["workspace:read"],
      },
      access: {
        verdict: "READ",
        rule: "rbac:self -> view own effective role",
        permissions: ["profile:read"],
      },
      organization: {
        verdict: "READ",
        rule: "rbac:directory -> view team peers",
        permissions: ["members:list_basic"],
      },
      operations: {
        verdict: "SCOPED",
        rule: "pbac:assigneeId == actor.memberId",
        permissions: ["tasks:update_own", "files:read", "chat:send"],
      },
      governance: {
        verdict: "READ",
        rule: "pbac:deny -> admin audit hidden",
        permissions: ["self_sessions:manage"],
      },
    },
  },
] as const;

export interface WorkflowStage {
  step: string;
  title: string;
  description: string;
  artifact: string;
  actor: string;
}

export const WORKFLOW_STAGES: readonly WorkflowStage[] = [
  {
    step: "01",
    title: "Provision workspace",
    description:
      "Platform operators assign a plan, configure database mode, and establish the tenant slug or custom domain.",
    artifact: "Tenant registry + Plan quotas",
    actor: "Platform Operator",
  },
  {
    step: "02",
    title: "Structure organization",
    description:
      "Workspace admins invite members within seat limits, map departments and shifts, and build reporting trees.",
    artifact: "Departments · Shifts · Hierarchy",
    actor: "Workspace Admin",
  },
  {
    step: "03",
    title: "Enforce access boundaries",
    description:
      "Combine module permissions with attribute-based policies, then verify edge cases in the Access Simulator.",
    artifact: "RBAC Roles + PBAC Policies",
    actor: "Security & Admin",
  },
  {
    step: "04",
    title: "Operate & audit",
    description:
      "Teams collaborate in tasks, calendar, leads, chat, WhatsApp, and files while sensitive changes write to audit logs.",
    artifact: "Audit trail + Live operations",
    actor: "Entire Team",
  },
] as const;

export interface ShowcaseTab {
  id: "team" | "policies" | "branding" | "audit";
  label: string;
  routeHint: string;
  headline: string;
  description: string;
  rows: readonly { name: string; meta: string; status: string }[];
}

export const WORKSPACE_EXPERIENCE_TABS: readonly ShowcaseTab[] = [
  {
    id: "team",
    label: "Team & Seats",
    routeHint: "/w/{slug}/team",
    headline: "Seat-aware invitations & member lifecycle",
    description:
      "Filter active members, pending invitations, and suspended accounts while enforcing plan seat quotas automatically.",
    rows: [
      {
        name: "Active workspace seats",
        meta: "Real-time plan capacity tracking",
        status: "Enforced",
      },
      {
        name: "Single-use invite tokens",
        meta: "48h expiry · Permission-capped grants",
        status: "Verified",
      },
      {
        name: "Department & shift mapping",
        meta: "Org structure synchronization",
        status: "Synced",
      },
    ],
  },
  {
    id: "policies",
    label: "RBAC + PBAC",
    routeHint: "/w/{slug}/policies",
    headline: "Layered role and condition evaluation",
    description:
      "Pair role grants with deny-first attribute policies and explain every authorization outcome before deployment.",
    rows: [
      {
        name: "Priority-ordered evaluation",
        meta: "Explicit deny overrides allow rules",
        status: "Fail-closed",
      },
      {
        name: "Condition tree builder",
        meta: "Department, owner, and region matching",
        status: "Active",
      },
      {
        name: "Access Simulator",
        meta: "Trace effective member permissions",
        status: "Interactive",
      },
    ],
  },
  {
    id: "branding",
    label: "Brand & Domains",
    routeHint: "/w/{slug}/settings/branding",
    headline: "White-label visual identity & routing",
    description:
      "Customize OKLCH brand tokens, typography, logos, and custom domain DNS verification without breaking theme contrast.",
    rows: [
      {
        name: "Subdomain & custom host",
        meta: "Canonical URL enforcement",
        status: "DNS Verified",
      },
      { name: "Semantic theme tokens", meta: "Light & dark mode parity", status: "WCAG AA" },
      {
        name: "Workspace email templates",
        meta: "Merge variables & visual preview",
        status: "Ready",
      },
    ],
  },
  {
    id: "audit",
    label: "Audit & SSO",
    routeHint: "/w/{slug}/audit-logs",
    headline: "Traceable governance across every action",
    description:
      "Keep platform support sessions, SSO logins, role changes, and workspace configuration edits inspectable by authorized roles.",
    rows: [
      { name: "OIDC & SAML SSO", meta: "Domain-verified identity binding", status: "Protected" },
      {
        name: "Support session approvals",
        meta: "Time-boxed audited access",
        status: "Controlled",
      },
      {
        name: "Immutable audit stream",
        meta: "Actor, action, and diff metadata",
        status: "Recorded",
      },
    ],
  },
] as const;

export function getTopologyNodeById(id: TopologyNodeId): TopologyNode {
  return TOPOLOGY_NODES.find((node) => node.id === id) ?? TOPOLOGY_NODES[0]!;
}

export function getSimulatedRoleProfile(roleId: SimulatedRoleProfile["id"]): SimulatedRoleProfile {
  return (
    SIMULATED_ROLE_PROFILES.find((profile) => profile.id === roleId) ?? SIMULATED_ROLE_PROFILES[0]!
  );
}
