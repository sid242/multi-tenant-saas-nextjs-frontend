import type { Metadata } from "next";
import { cookies } from "next/headers";
import { dehydrate, HydrationBoundary } from "@tanstack/react-query";

import { FaqManager } from "@/features/faqs-admin/components/faq-manager";
import { faqKeys, type AdminFaq, type FaqGroup } from "@/features/faqs-admin/queries";
import { PLATFORM_STAFF_COOKIE } from "@/lib/auth/constants";
import { backendJson, getServerQueryClient } from "@/lib/query/server";

export const metadata: Metadata = {
  title: "Dynamic FAQs",
};

export default async function PlatformFaqsPage() {
  const cookieStore = await cookies();
  const token = cookieStore.get(PLATFORM_STAFF_COOKIE)?.value;
  const queryClient = getServerQueryClient();

  if (token) {
    await Promise.all([
      queryClient
        .prefetchQuery({
          queryKey: faqKeys.list("all"),
          queryFn: () => backendJson<AdminFaq[]>("/platform/faqs", token),
        })
        .catch(() => {}),
      queryClient
        .prefetchQuery({
          queryKey: faqKeys.groups(),
          queryFn: () => backendJson<FaqGroup[]>("/platform/faqs/groups", token),
        })
        .catch(() => {}),
    ]);
  }

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <FaqManager />
    </HydrationBoundary>
  );
}
