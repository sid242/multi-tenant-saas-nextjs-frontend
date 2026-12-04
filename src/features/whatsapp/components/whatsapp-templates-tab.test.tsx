import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, expect, it, vi } from "vitest";

import { useCan, usePermission } from "@/lib/auth/capabilities";

import { whatsappKeys } from "../keys";
import { WhatsAppTemplatesTab } from "./whatsapp-templates-tab";

vi.mock("@/lib/auth/capabilities", () => ({ useCan: vi.fn(), usePermission: vi.fn() }));
vi.mock("./whatsapp-template-builder-dialog", () => ({
  WhatsAppTemplateBuilderDialog: () => null,
}));

beforeEach(() => {
  vi.mocked(useCan).mockReturnValue(true);
  vi.mocked(usePermission).mockReturnValue(true);
});

function renderTemplates(rowAllowed = true) {
  const client = new QueryClient();
  client.setQueryData(whatsappKeys.templates({ category: undefined, search: undefined }), {
    items: [
      {
        id: "draft-1",
        name: "Workspace update",
        status: "DRAFT",
        category: "UTILITY",
        language: "en",
        canUpdate: rowAllowed,
        canDelete: rowAllowed,
        canSubmit: rowAllowed,
      },
    ],
    total: 1,
  });
  return renderToStaticMarkup(
    <QueryClientProvider client={client}>
      <WhatsAppTemplatesTab />
    </QueryClientProvider>,
  );
}

it("exposes permitted template actions", () => {
  const html = renderTemplates();
  for (const action of [
    "Create Template",
    "Sync Meta",
    "Edit template",
    "Delete template",
    "Submit",
  ])
    expect(html).toContain(action);
});

it("requires PBAC as well as RBAC for template mutations", () => {
  vi.mocked(useCan).mockReturnValue(false);
  const html = renderTemplates();
  expect(html).toContain("View template");
  for (const action of [
    "Create Template",
    "Sync Meta",
    "Edit template",
    "Delete template",
    "Submit",
  ])
    expect(html).not.toContain(action);
});

it("requires RBAC as well as PBAC for template mutations", () => {
  vi.mocked(usePermission).mockReturnValue(false);
  const html = renderTemplates();
  for (const action of [
    "Create Template",
    "Sync Meta",
    "Edit template",
    "Delete template",
    "Submit",
  ])
    expect(html).not.toContain(action);
});

it("requires each template's action flags for row mutations", () => {
  const html = renderTemplates(false);
  expect(html).toContain("Create Template");
  expect(html).toContain("View template");
  for (const action of ["Edit template", "Delete template", "Submit"])
    expect(html).not.toContain(action);
});
