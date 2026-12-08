import { z } from "zod";

import { api } from "@/lib/api/http";

export const termSchema = z.object({
  id: z.string(),
  name: z.string(),
  slug: z.string(),
  description: z.string().nullable(),
  isActive: z.boolean(),
  seoTitle: z.string().nullable().optional(),
  metaDescription: z.string().nullable().optional(),
  displayOrder: z.number().optional(),
  staffId: z.string().nullable().optional(),
  avatarMediaId: z.string().nullable().optional(),
  avatarUrl: z.string().nullable().optional(),
  jobTitle: z.string().nullable().optional(),
  links: z
    .object({
      website: z.string().optional(),
      linkedin: z.string().optional(),
      x: z.string().optional(),
    })
    .nullable()
    .optional(),
});
export const termFormSchema = z.object({
  name: z.string().trim().min(1).max(120),
  slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  description: z.string().max(1000),
  isActive: z.boolean(),
  staffId: z.string().nullable().optional(),
  avatarMediaId: z.string().nullable().optional(),
  jobTitle: z.string().max(120).nullable().optional(),
  website: z.string().max(300).optional(),
  linkedin: z.string().max(300).optional(),
  x: z.string().max(300).optional(),
});
export type Term = z.infer<typeof termSchema>;
export type TermKind = "categories" | "tags" | "authors";
export async function getTerms(kind: TermKind, signal?: AbortSignal, page?: number, search = "") {
  const getPage = async (value: number) =>
    termSchema
      .array()
      .parse(
        await api.get<unknown>(
          `/platform/blog/${kind}?${new URLSearchParams({ page: String(value), limit: "50", search })}`,
          { signal },
        ),
      );
  if (page) return getPage(page);
  const rows: Term[] = [];
  for (let value = 1; value <= 200; value++) {
    const batch = await getPage(value);
    rows.push(...batch);
    if (batch.length < 50) break;
  }
  return rows;
}
