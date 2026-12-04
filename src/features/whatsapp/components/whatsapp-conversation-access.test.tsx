import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, expect, it, vi } from "vitest";

import { TENANT_PERMISSIONS } from "@/config/permissions";
import { useCan, usePermission } from "@/lib/auth/capabilities";

import { whatsappKeys } from "../keys";
import { WhatsAppConversationsTab } from "./whatsapp-conversations-tab";
import { WhatsAppMessagesTab } from "./whatsapp-messages-tab";

vi.mock("@/lib/auth/capabilities", () => ({ useCan: vi.fn(), usePermission: vi.fn() }));
vi.mock("@/features/tenants", () => ({
  useActiveTenant: () => ({ activeTenant: { id: "tenant-1" } }),
}));
vi.mock("@/features/realtime", () => ({ useSocket: () => null, useSocketEvent: vi.fn() }));

beforeEach(() => {
  vi.mocked(useCan).mockReturnValue(true);
  vi.mocked(usePermission).mockReturnValue(true);
});

function renderInbox(rowAllowed: boolean) {
  const client = new QueryClient();
  client.setQueryData(whatsappKeys.conversations(undefined), [
    {
      id: "conversation-1",
      contactName: "Visible contact",
      canReply: rowAllowed,
      customerServiceWindowExpiresAt: "2100-01-01T00:00:00Z",
    },
  ]);
  client.setQueryData(whatsappKeys.conversationMessages("conversation-1"), []);
  return renderToStaticMarkup(
    <QueryClientProvider client={client}>
      <WhatsAppConversationsTab />
    </QueryClientProvider>,
  );
}

it("requires row-specific reply authorization even when the service window is open", () => {
  const denied = renderInbox(false);
  expect(denied).toContain("Visible contact");
  expect(denied).not.toContain("Send reply");
  expect(renderInbox(true)).toContain("Send reply");
});

it("requires both reply RBAC and PBAC for the inbox composer", () => {
  vi.mocked(useCan).mockReturnValue(false);
  expect(renderInbox(true)).not.toContain("Send reply");
  vi.mocked(useCan).mockReturnValue(true);
  vi.mocked(usePermission).mockReturnValue(false);
  expect(renderInbox(true)).not.toContain("Send reply");
});

it("requires both send RBAC and conversation reply PBAC for standalone composition", () => {
  const renderMessages = () =>
    renderToStaticMarkup(
      <QueryClientProvider client={new QueryClient()}>
        <WhatsAppMessagesTab />
      </QueryClientProvider>,
    );
  expect(renderMessages()).toContain("Compose Message");
  vi.mocked(useCan).mockReturnValue(false);
  expect(renderMessages()).not.toContain("Compose Message");
  vi.mocked(useCan).mockReturnValue(true);
  vi.mocked(usePermission).mockReturnValue(false);
  expect(renderMessages()).not.toContain("Compose Message");
});

it("hides inbox and standalone composition without contact source read access", () => {
  vi.mocked(useCan).mockImplementation((resource) => resource !== "whatsapp-contacts");
  expect(renderInbox(true)).not.toContain("Send reply");
  const renderMessages = () =>
    renderToStaticMarkup(
      <QueryClientProvider client={new QueryClient()}>
        <WhatsAppMessagesTab />
      </QueryClientProvider>,
    );
  expect(renderMessages()).not.toContain("Compose Message");
  vi.mocked(useCan).mockReturnValue(true);
  vi.mocked(usePermission).mockImplementation(
    (permission) => permission !== TENANT_PERMISSIONS.WHATSAPP_CONTACT_READ,
  );
  expect(renderInbox(true)).not.toContain("Send reply");
  expect(renderMessages()).not.toContain("Compose Message");
});
