import type { Metadata } from "next";

import { FaqManager } from "@/features/faqs-admin/components/faq-manager";

export const metadata: Metadata = {
  title: "Dynamic FAQs",
};

export default function PlatformFaqsPage() {
  return <FaqManager />;
}
