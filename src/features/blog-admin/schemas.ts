import { z } from "zod";

export const postSchema = z.object({
  id: z.string().uuid(),
  title: z.string(),
  slug: z.string(),
  excerpt: z.string().nullable(),
  categoryIds: z.array(z.string()).optional(),
  tagIds: z.array(z.string()).optional(),
  authorId: z.string().nullable().optional(),
  coverUrl: z.string().nullable().optional(),
  coverAlt: z.string().nullable().optional(),
  featured: z.boolean().optional(),
  robotsIndex: z.boolean().optional(),
  robotsFollow: z.boolean().optional(),
  ogTitle: z.string().nullable().optional(),
  ogDescription: z.string().nullable().optional(),
  publishedAt: z.string().nullable().optional(),
  updatedAt: z.string().optional(),
  author: z.object({ displayName: z.string() }).nullable().optional(),
  categories: z.array(z.object({ name: z.string(), slug: z.string() })).optional(),
  status: z.string(),
  version: z.number(),
  body: z.object({ paragraphs: z.array(z.string()), html: z.string().optional() }).optional(),
  seoTitle: z.string().nullable().optional(),
  metaDescription: z.string().nullable().optional(),
});
export const editorSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(200),
  slug: z
    .string()
    .min(1, "URL slug is required")
    .max(160)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug must use lowercase letters, numbers, and hyphens"),
  excerpt: z.string().max(500),
  content: z
    .string()
    .trim()
    .min(1, "Article content is required")
    .refine(
      (val) =>
        val.replace(/<[^>]*>/g, "").trim().length > 0 ||
        val.includes("<img") ||
        val.includes("<table"),
      "Article content is required",
    ),
  authorId: z.string().nullable().optional(),
  coverUrl: z.string().nullable().optional(),
  coverAlt: z.string().max(300),
  featured: z.boolean(),
  robotsIndex: z.boolean(),
  robotsFollow: z.boolean(),
  ogTitle: z.string().max(200),
  ogDescription: z.string().max(320),
  categorySelection: z.record(z.string(), z.boolean().optional()),
  tagSelection: z.record(z.string(), z.boolean().optional()),
  seoTitle: z.string().max(200),
  metaDescription: z.string().max(320),
});
export type EditorValues = z.infer<typeof editorSchema>;
export type BlogPost = z.infer<typeof postSchema>;
