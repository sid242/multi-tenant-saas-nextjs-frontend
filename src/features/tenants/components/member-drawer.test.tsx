import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import { MemberDrawer } from "./member-drawer";

vi.mock("@/components/ui/sheet", () => ({
  Sheet: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  SheetContent: ({ children, className }: { children: ReactNode; className?: string }) => (
    <div data-testid="sheet-content" className={className}>
      {children}
    </div>
  ),
  SheetHeader: ({ children, className }: { children: ReactNode; className?: string }) => (
    <div className={className}>{children}</div>
  ),
  SheetTitle: ({ children, className }: { children: ReactNode; className?: string }) => (
    <h2 className={className}>{children}</h2>
  ),
  SheetDescription: ({ children, className }: { children: ReactNode; className?: string }) => (
    <p className={className}>{children}</p>
  ),
}));

vi.mock("../queries", () => ({
  useActiveTenant: () => ({ activeTenantId: "tenant-1" }),
}));

vi.mock("@/features/access/rbac", () => ({
  MemberAccessExplainer: () => <div>Member Access Explainer</div>,
}));

describe("MemberDrawer", () => {
  it("renders responsive padded sheet with profile, roles, actions, and scopes tabs", () => {
    const html = renderToStaticMarkup(
      <MemberDrawer
        open
        onOpenChange={vi.fn()}
        tenantId="tenant-1"
        member={{
          id: "mem-1",
          tenantId: "tenant-1",
          userId: "user-1",
          name: "Priya Shah",
          email: "kd.member@yopmail.com",
          workEmail: "priya.shah@kdhospital.example",
          phone: "+91 98250 11004",
          memberCode: "KDH-004",
          jobTitle: "Cardiology Coordinator",
          primaryDepartmentName: "Cardiology",
          shiftName: "Evening Shift",
          managerMemberName: "Ananya Mehta",
          role: "MEMBER",
          roles: [{ id: "role-1", name: "MEMBER" }],
          status: "ACTIVE",
          employmentType: "FULL_TIME",
          location: "Ahmedabad Campus",
          joinedAt: "2026-01-10T10:00:00.000Z",
          canAssignRole: true,
        }}
      />,
    );

    expect(html).toContain("sm:max-w-xl");
    expect(html).toContain("px-4");
    expect(html).toContain("sm:px-6");
    expect(html).not.toContain("grid-cols-4");
    expect(html).toContain("Profile");
    expect(html).toContain("Roles &amp; expiry");
    expect(html).toContain("Security &amp; addresses");
    expect(html).toContain("Data scopes");
    expect(html).toContain("Cardiology Coordinator");
    expect(html).toContain("priya.shah@kdhospital.example");
  });
});
