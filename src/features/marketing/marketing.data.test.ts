import { describe, expect, it } from "vitest";

import {
  getSimulatedRoleProfile,
  getTopologyNodeById,
  SIMULATED_ROLE_PROFILES,
  TOPOLOGY_NODES,
  WORKFLOW_STAGES,
  WORKSPACE_EXPERIENCE_TABS,
} from "./marketing.data";

describe("marketing blueprint data", () => {
  it("provides unique topology nodes with complete layer metadata", () => {
    const ids = TOPOLOGY_NODES.map((node) => node.id);
    expect(new Set(ids).size).toBe(TOPOLOGY_NODES.length);
    for (const node of TOPOLOGY_NODES) {
      expect(node.label.length).toBeGreaterThan(0);
      expect(node.capabilities.length).toBeGreaterThanOrEqual(3);
      expect(node.surfacePath.startsWith("/")).toBe(true);
    }
  });

  it("resolves topology nodes by id cleanly", () => {
    expect(getTopologyNodeById("access").id).toBe("access");
    expect(getTopologyNodeById("governance").surfacePath).toBe("/audit-logs");
  });

  it("maps every simulated role profile across every topology node", () => {
    for (const profile of SIMULATED_ROLE_PROFILES) {
      const resolved = getSimulatedRoleProfile(profile.id);
      expect(resolved.id).toBe(profile.id);
      for (const node of TOPOLOGY_NODES) {
        const decision = resolved.decisions[node.id];
        expect(decision).toBeDefined();
        expect(decision.permissions.length).toBeGreaterThan(0);
      }
    }
  });

  it("keeps workflow stages and showcase tabs ordered and populated", () => {
    expect(WORKFLOW_STAGES).toHaveLength(4);
    expect(WORKSPACE_EXPERIENCE_TABS).toHaveLength(4);
    for (const tab of WORKSPACE_EXPERIENCE_TABS) {
      expect(tab.rows.length).toBeGreaterThan(0);
    }
  });
});
