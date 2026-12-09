import { expect, test } from "@playwright/test";

const ownerEmail = process.env.FOUNDATION_OWNER_EMAIL ?? "owner@acme.com";
const password = process.env.FOUNDATION_FIXTURE_PASSWORD ?? "Password@123456";
const ownerSlug = process.env.FOUNDATION_OWNER_SLUG ?? "acme-realty";
const workspace = "/w/" + encodeURIComponent(ownerSlug);

test.describe("WhatsApp Business Integration & English/Hindi Language Switching", () => {
  test("end-to-end browser verification of WhatsApp tabs, template builder, multiple buttons, copy variables, and language switching", async ({
    page,
  }) => {
    // 1. Sign in to tenant workspace
    await page.goto(workspace + "/login");
    await expect(page).toHaveURL(new RegExp(`${workspace}/login`));

    await page.getByLabel(/email/i).first().fill(ownerEmail);
    await page.getByLabel(/^password/i).fill(password);
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`${workspace}/dashboard$`));

    // 2. Navigate to WhatsApp integration settings
    await page.goto(`${workspace}/settings/integrations/whatsapp`);
    await expect(page).toHaveURL(new RegExp(`${workspace}/settings/integrations/whatsapp$`));

    // Integration credentials and the business workspace are separate surfaces.
    const workspaceHub = page.getByRole("link", { name: "Open Workspace Hub" });
    await expect(workspaceHub).toHaveAttribute("href", `${workspace}/whatsapp`);
    await workspaceHub.click();
    await expect(page).toHaveURL(new RegExp(`${workspace}/whatsapp(?:\\?.*)?$`));

    // Verify WhatsApp page heading
    await expect(page.getByRole("heading", { name: "WhatsApp Business Settings" })).toBeVisible();

    // Verify all 9 tabs are present
    const expectedTabs = [
      "Overview",
      "Account",
      "Phone Numbers",
      "Templates",
      "Inbox",
      "Compose & Logs",
      "Campaigns",
      "Contacts",
      "Usage & Billing",
    ];

    for (const tabName of expectedTabs) {
      await expect(page.getByRole("tab", { name: tabName, exact: true })).toBeVisible();
    }

    // 3. Test Template Builder Page & Features
    await page.getByRole("tab", { name: "Templates", exact: true }).click();
    await expect(page.getByRole("tab", { name: "Templates", exact: true })).toHaveAttribute(
      "aria-selected",
      "true",
    );

    const createTemplateLink = page.getByRole("link", { name: "Create Template" });
    await expect(createTemplateLink).toBeVisible();
    await createTemplateLink.click();

    await expect(page).toHaveURL(new RegExp(`${workspace}/whatsapp/templates/new$`));
    await expect(page.getByRole("heading", { name: "Create WhatsApp template" })).toBeVisible();

    // Verify template fields
    await expect(page.getByLabel(/Template name/i)).toBeVisible();
    const bodyInput = page.getByLabel(/Message body/i);
    await expect(bodyInput).toBeVisible();

    // Verify dynamic variable helper inserts {{1}}
    const insertVarBtn = page.getByRole("button", { name: "Insert variable" });
    await expect(insertVarBtn).toBeVisible();
    await insertVarBtn.click();
    await expect(bodyInput).toHaveValue("{{1}}");

    // Verify interactive buttons section and multiple buttons support
    const addBtn = page.getByRole("button", { name: "Add button" });
    await expect(addBtn).toBeVisible();

    await addBtn.click();
    await expect(page.getByLabel(/Button label/i)).toHaveCount(1);

    await addBtn.click();
    await expect(page.getByLabel(/Button label/i)).toHaveCount(2);

    // Verify message preview modal opens and renders the template body
    await page.getByRole("button", { name: "Preview message" }).click();
    const previewDialog = page.getByRole("dialog", { name: "WhatsApp Message Preview" });
    await expect(previewDialog).toBeVisible();
    await expect(previewDialog.getByText("{{1}}", { exact: true })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(previewDialog).toBeHidden();

    // Navigate back to templates and confirm unsaved changes prompt
    await page.getByRole("link", { name: "Back to templates" }).click();
    const unsavedDialog = page.getByRole("dialog", { name: "Confirm action" });
    await expect(unsavedDialog).toBeVisible();
    await unsavedDialog.getByRole("button", { name: "Continue" }).click();
    await expect(page).toHaveURL(new RegExp(`${workspace}/whatsapp/templates$`));

    // 4. Test Language Switching to Hindi
    const langBtn = page.getByRole("button", { name: "Change language" });
    await expect(langBtn).toBeVisible();
    await langBtn.click();

    // Select Hindi from dropdown
    const hindiItem = page.getByRole("menuitem", { name: /हिन्दी/i });
    await expect(hindiItem).toBeVisible();
    await hindiItem.click();

    await expect(page.locator("html")).toHaveAttribute("lang", "hi");

    // Verify sidebar navigation items translated to Hindi
    await expect(page.getByText("डैशबोर्ड").first()).toBeVisible();
    await expect(page.getByText("सेटिंग्स").first()).toBeVisible();

    // Verify WhatsApp workspace heading and tab translated to Hindi
    await expect(
      page.getByRole("heading", { name: "WhatsApp Business सेटिंग्स", exact: true }),
    ).toBeVisible();
    await expect(page.getByRole("tab", { name: "टेम्प्लेट", exact: true })).toBeVisible();

    // 5. Switch back to English
    const langBtnHi = page.getByRole("button", { name: "Change language" });
    await expect(langBtnHi).toBeVisible();
    await langBtnHi.click();

    const enItem = page.getByRole("menuitem", { name: /English/i });
    await expect(enItem).toBeVisible();
    await enItem.click();

    await expect(page.locator("html")).toHaveAttribute("lang", "en");

    // Verify it switched back to English
    await expect(page.getByText("Dashboard").first()).toBeVisible();
    await expect(page.getByText("Settings").first()).toBeVisible();
  });
});
