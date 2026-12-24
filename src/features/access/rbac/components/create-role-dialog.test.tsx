// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { CreateRoleDialog } from "./create-role-dialog";

(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;

describe("CreateRoleDialog", () => {
  let container: HTMLDivElement;

  beforeEach(() => {
    container = document.createElement("div");
    document.body.appendChild(container);
  });

  afterEach(() => {
    container.remove();
    document.body.innerHTML = "";
  });

  it("preserves inputs and displays inline error when submission rejects", async () => {
    const onSubmit = vi.fn().mockRejectedValueOnce(new Error("Role code already exists"));
    const onOpenChange = vi.fn();

    const root = createRoot(container);
    await act(async () => {
      root.render(
        createElement(CreateRoleDialog, {
          open: true,
          onOpenChange,
          activeTenantName: "Acme Corp",
          rawPermissions: [
            {
              key: "files:read",
              name: "Read Files",
              action: "read",
              description: "View workspace files",
            },
          ],
          onSubmit,
        }),
      );
    });

    const nameInput = document.body.querySelector<HTMLInputElement>('input[name="name"]');
    expect(nameInput).not.toBeNull();
    await act(async () => {
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
      setter?.call(nameInput, "Media Reviewer");
      nameInput?.dispatchEvent(new Event("input", { bubbles: true }));
    });

    const permCheckbox = document.body.querySelector<HTMLButtonElement>(
      'button[role="checkbox"][aria-label*="files:read"]',
    );
    expect(permCheckbox).not.toBeNull();
    await act(async () => {
      permCheckbox?.click();
    });

    const form = document.body.querySelector("form");
    expect(form).not.toBeNull();
    await act(async () => {
      form?.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    });

    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(document.body.textContent).toContain("Role code already exists");
    expect(document.body.querySelector<HTMLInputElement>('input[name="name"]')?.value).toBe(
      "Media Reviewer",
    );

    await act(async () => {
      root.unmount();
    });
  });
});
