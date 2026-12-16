// @vitest-environment jsdom
import { act, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { Announcement } from "../types";
import { AnnouncementBanner } from "./announcement-banner";

(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;

const mockMutate = vi.fn();
const mockAnnouncements: Announcement[] = [];

vi.mock("next/link", () => ({
  default: ({ children, href, ...props }: { children: ReactNode; href: string }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

vi.mock("@/features/tenants", () => ({
  useActiveTenant: () => ({ activeTenant: { id: "t-1", plan: "PRO" } }),
  useTenantContext: () => ({
    data: { tenant: { plan: "PRO" }, membership: { roles: ["OWNER"] } },
  }),
}));

vi.mock("../queries", () => ({
  useActiveAnnouncements: () => ({ data: mockAnnouncements }),
  useDismissAnnouncement: () => ({ mutate: mockMutate, isPending: false }),
}));

describe("AnnouncementBanner", () => {
  afterEach(() => {
    document.body.innerHTML = "";
    mockMutate.mockReset();
  });

  it("renders Read more for long multiline announcements and opens full scrollable dialog on click", async () => {
    mockAnnouncements.splice(0, mockAnnouncements.length, {
      id: "ann-long",
      title: "Scheduled Database Upgrade",
      body: "Line one explains why the maintenance window happens.\n\nLine two gives full step-by-step instructions and expected downtime windows for hospital clinics across Gujarat.",
      severity: "MAINTENANCE",
      audience: "ALL",
      audienceFilter: null,
      startsAt: "2026-12-16T06:00:00.000Z",
      endsAt: "2026-12-17T06:00:00.000Z",
      dismissible: true,
      link: "https://status.example.com",
      status: "LIVE",
      createdAt: "2026-12-15T10:00:00.000Z",
      updatedAt: "2026-12-15T10:00:00.000Z",
    });

    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(<AnnouncementBanner />);
    });

    const readMoreBtn = Array.from(container.querySelectorAll("button")).find(
      (btn) => btn.textContent?.trim() === "Read more",
    );
    expect(readMoreBtn).toBeTruthy();

    await act(async () => {
      readMoreBtn?.click();
    });

    const dialog = document.body.querySelector('[role="dialog"]');
    expect(dialog).toBeTruthy();
    expect(dialog?.textContent).toContain(
      "Line two gives full step-by-step instructions and expected downtime windows",
    );

    const dialogDismissBtn = Array.from(dialog?.querySelectorAll("button") ?? []).find(
      (btn) => btn.textContent?.trim() === "Dismiss announcement",
    );
    expect(dialogDismissBtn).toBeTruthy();

    await act(async () => {
      dialogDismissBtn?.click();
    });

    expect(mockMutate).toHaveBeenCalledWith(
      "ann-long",
      expect.objectContaining({ onSuccess: expect.any(Function) }),
    );

    await act(async () => {
      root.unmount();
    });
  });

  it("omits Read more button for short single-line announcements but still opens detail dialog on preview click", async () => {
    mockAnnouncements.splice(0, mockAnnouncements.length, {
      id: "ann-short",
      title: "Welcome",
      body: "New calendar view is now live.",
      severity: "FEATURE",
      audience: "ALL",
      audienceFilter: null,
      startsAt: "2026-12-16T06:00:00.000Z",
      endsAt: null,
      dismissible: false,
      link: null,
      status: "LIVE",
      createdAt: "2026-12-15T10:00:00.000Z",
      updatedAt: "2026-12-15T10:00:00.000Z",
    });

    const html = renderToStaticMarkup(<AnnouncementBanner />);
    expect(html).not.toContain("Read more");
    expect(html).toContain("sm:flex-row");
    expect(html).toContain("line-clamp-2");

    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(<AnnouncementBanner />);
    });

    const previewBtn = container.querySelector(
      'button[aria-label="View announcement: Welcome"]',
    ) as HTMLButtonElement | null;
    expect(previewBtn).toBeTruthy();

    await act(async () => {
      previewBtn?.click();
    });

    const dialog = document.body.querySelector('[role="dialog"]');
    expect(dialog).toBeTruthy();
    expect(dialog?.textContent).toContain("New calendar view is now live.");

    await act(async () => {
      root.unmount();
    });
  });
});
