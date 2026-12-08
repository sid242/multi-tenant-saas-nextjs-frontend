import "server-only";

import { z } from "zod";

import { backendFetch } from "@/lib/server/backend";

export type FaqSurface = "home" | "pricing" | "signup" | "help";
export type FaqLocale = "en" | "hi";

const publicFaqSchema = z.object({
  id: z.string(),
  group: z.string().nullable().optional(),
  question: z.string(),
  answer: z.string(),
});

export type PublicFaqItem = z.infer<typeof publicFaqSchema>;

export async function getPublicFaqs(
  surface: FaqSurface = "home",
  locale: FaqLocale = "en",
): Promise<PublicFaqItem[]> {
  try {
    const response = await backendFetch("/public/faqs", {
      search: `?${new URLSearchParams({ surface, locale })}`,
      next: { revalidate: 300, tags: ["faqs"] },
    });
    if (!response.ok) return [];
    const parsed = z.object({ data: z.array(publicFaqSchema) }).safeParse(await response.json());
    return parsed.success ? parsed.data.data : [];
  } catch {
    return [];
  }
}
