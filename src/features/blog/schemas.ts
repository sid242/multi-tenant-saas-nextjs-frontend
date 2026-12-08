import { z } from "zod";

const slug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const term = z.object({ name: z.string(), slug });
const authorLinksSchema = z
  .object({
    website: z.string().optional(),
    linkedin: z.string().optional(),
    x: z.string().optional(),
  })
  .nullable()
  .optional();

export const publicAuthorSchema = z.object({
  displayName: z.string(),
  bio: z.string().nullable(),
  slug: z.string(),
  jobTitle: z.string().nullable().optional(),
  links: authorLinksSchema,
  avatarUrl: z.string().nullable().optional(),
});

export const publicPostSummarySchema = z.object({
  slug,
  title: z.string(),
  excerpt: z.string().nullable(),
  publishedAt: z.string().nullable(),
  coverUrl: z.string().nullable().optional(),
  coverAlt: z.string().nullable().optional(),
  featured: z.boolean().optional(),
  author: publicAuthorSchema.nullable().optional(),
  categories: z.array(term).default([]),
  tags: z.array(term).default([]),
  readingMinutes: z.number().optional(),
});
export const publicPostSchema = publicPostSummarySchema.extend({
  body: z.object({ paragraphs: z.array(z.string()), html: z.string().optional() }),
  seoTitle: z.string().nullable(),
  metaDescription: z.string().nullable(),
  robotsIndex: z.boolean(),
  robotsFollow: z.boolean(),
  ogTitle: z.string().nullable().optional(),
  ogDescription: z.string().nullable().optional(),
  updatedAt: z.string().optional(),
  related: z.array(publicPostSummarySchema).default([]),
});
export const publicResolutionSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("post"), post: publicPostSchema }),
  z.object({ kind: z.literal("redirect"), slug }),
]);
export const archiveSchema = z.object({
  name: z.string(),
  description: z.string().nullable(),
  seoTitle: z.string().nullable().optional(),
  metaDescription: z.string().nullable().optional(),
  slug,
  redirect: z.boolean(),
  posts: z.array(publicPostSummarySchema),
});
export const authorArchiveSchema = publicAuthorSchema.extend({
  slug,
  redirect: z.boolean(),
  posts: z.array(publicPostSummarySchema),
});
export type PublicPostSummary = z.infer<typeof publicPostSummarySchema>;
