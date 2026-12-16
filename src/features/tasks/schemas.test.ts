import { describe, expect, it } from "vitest";

import { taskFormSchema } from "./schemas";

describe("taskFormSchema", () => {
  it("accepts a valid all-day task with startDate <= dueDate", () => {
    const parsed = taskFormSchema.safeParse({
      title: "Prepare quarterly review",
      status: "TODO",
      priority: "HIGH",
      visibility: "WORKSPACE",
      isAllDay: true,
      startDate: "2026-12-10",
      dueDate: "2026-12-12",
    });
    expect(parsed.success).toBe(true);
  });

  it("rejects all-day task when dueDate precedes startDate", () => {
    const parsed = taskFormSchema.safeParse({
      title: "Invalid dates",
      status: "TODO",
      priority: "MEDIUM",
      visibility: "WORKSPACE",
      isAllDay: true,
      startDate: "2026-12-15",
      dueDate: "2026-12-10",
    });
    expect(parsed.success).toBe(false);
  });

  it("requires startsAt and timezone for timed tasks and checks endsAt >= startsAt", () => {
    const missingStart = taskFormSchema.safeParse({
      title: "Timed meeting",
      status: "TODO",
      priority: "MEDIUM",
      visibility: "WORKSPACE",
      isAllDay: false,
      timezone: "Asia/Kolkata",
    });
    expect(missingStart.success).toBe(false);

    const invalidEnd = taskFormSchema.safeParse({
      title: "Timed meeting",
      status: "TODO",
      priority: "MEDIUM",
      visibility: "WORKSPACE",
      isAllDay: false,
      startsAt: "2026-12-10T11:00",
      endsAt: "2026-12-10T10:00",
      timezone: "Asia/Kolkata",
    });
    expect(invalidEnd.success).toBe(false);

    const validTimed = taskFormSchema.safeParse({
      title: "Timed meeting",
      status: "TODO",
      priority: "MEDIUM",
      visibility: "WORKSPACE",
      isAllDay: false,
      startsAt: "2026-12-10T10:00",
      endsAt: "2026-12-10T11:00",
      timezone: "Asia/Kolkata",
    });
    expect(validTimed.success).toBe(true);
  });

  it("requires a department when task visibility is DEPARTMENT", () => {
    const missingDept = taskFormSchema.safeParse({
      title: "Department Sync",
      status: "TODO",
      priority: "MEDIUM",
      visibility: "DEPARTMENT",
      isAllDay: true,
    });
    expect(missingDept.success).toBe(false);

    const withDept = taskFormSchema.safeParse({
      title: "Department Sync",
      status: "TODO",
      priority: "MEDIUM",
      visibility: "DEPARTMENT",
      departmentId: "11111111-1111-4111-8111-111111111111",
      collaboratorMemberIds: ["22222222-2222-4222-8222-222222222222"],
      isAllDay: true,
    });
    expect(withDept.success).toBe(true);
  });
});
