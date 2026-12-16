import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import { TeamMembersList } from "./team-members-list";

describe("TeamMembersList", () => {
  it("renders responsive header, filter toolbar, export action, and member rows without overflow", () => {
    const html = renderToStaticMarkup(
      <TeamMembersList
        members={[
          {
            id: "mem-1",
            userId: "u-1",
            name: "Dr. Adit Deshmukh",
            email: "kdhospital@yopmail.com",
            role: "OWNER",
            status: "ACTIVE",
            joinedAt: "2026-01-10T00:00:00.000Z",
            memberCode: "KDH-001",
            jobTitle: "Hospital Director",
            department: "Administration",
            canAssignRole: true,
            canDelete: false,
          },
        ]}
        searchQuery=""
        onSearchChange={vi.fn()}
        onRoleChange={vi.fn()}
        onRemoveMember={vi.fn()}
        onExportMembers={vi.fn()}
        usedSeats={1}
        seatLimit={5}
      />,
    );

    expect(html).toContain("Organization Members");
    expect(html).toContain("Dr. Adit Deshmukh");
    expect(html).toContain("KDH-001");
    expect(html).toContain("Export CSV");
    expect(html).toContain("sm:flex-row sm:items-center sm:justify-between");
    expect(html).toContain("1 active seats");
  });
});
