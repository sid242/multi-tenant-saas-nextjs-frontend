import type { Metadata } from "next";
import { notFound } from "next/navigation";

import type { WhatsAppTab } from "@/config/permissions";
import { WhatsAppSettingsView } from "@/features/whatsapp";

const VALID_WHATSAPP_TABS: readonly WhatsAppTab[] = [
  "overview",
  "account",
  "phone-numbers",
  "templates",
  "conversations",
  "messages",
  "campaigns",
  "contacts",
  "usage",
];

export const metadata: Metadata = {
  title: "WhatsApp Business",
  description:
    "Manage WhatsApp Business Account, phone numbers, templates, conversations, and campaigns.",
};

export default async function WhatsAppTabPage({
  params,
}: {
  params: Promise<{ tab: string }>;
}) {
  const { tab } = await params;
  if (!VALID_WHATSAPP_TABS.includes(tab as WhatsAppTab)) {
    notFound();
  }
  return <WhatsAppSettingsView initialTab={tab as WhatsAppTab} />;
}
