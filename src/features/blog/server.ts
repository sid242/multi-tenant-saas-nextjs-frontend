import "server-only";

import { z } from "zod";

import { backendFetch } from "@/lib/server/backend";

import {
  archiveSchema,
  authorArchiveSchema,
  publicPostSummarySchema,
  publicResolutionSchema,
} from "./schemas";

const BLOG_CACHE = { next: { revalidate: 300, tags: ["blog"] } };

export async function getPublicPosts(page = 1, limit = 12, search = "") {
  const response = await backendFetch("/public/blog/posts", {
    search: `?${new URLSearchParams({ page: String(page), limit: String(limit), search })}`,
    ...BLOG_CACHE,
  });
  if (!response.ok) throw new Error("Unable to load articles");
  const result = z.object({ data: z.array(publicPostSummarySchema) }).parse(await response.json());
  return result.data;
}

export async function getPublicPost(slug: string) {
  const response = await backendFetch(`/public/blog/posts/${encodeURIComponent(slug)}`, BLOG_CACHE);
  if (response.status === 404 || response.status === 400) return null;
  if (!response.ok) throw new Error("Unable to load article");
  return z.object({ data: publicResolutionSchema }).parse(await response.json()).data;
}

export async function getArchive(kind: "categories" | "tags", slug: string, page = 1) {
  const response = await backendFetch(`/public/blog/${kind}/${encodeURIComponent(slug)}/posts`, {
    search: `?page=${page}&limit=12`,
    ...BLOG_CACHE,
  });
  if (response.status === 404 || response.status === 400) return null;
  if (!response.ok) throw new Error("Unable to load archive");
  return z.object({ data: archiveSchema }).parse(await response.json()).data;
}
export async function getAuthorArchive(slug: string, page = 1) {
  const response = await backendFetch(`/public/blog/authors/${encodeURIComponent(slug)}/posts`, {
    search: `?page=${page}&limit=12`,
    ...BLOG_CACHE,
  });
  if (response.status === 404 || response.status === 400) return null;
  if (!response.ok) throw new Error("Unable to load author");
  return z.object({ data: authorArchiveSchema }).parse(await response.json()).data;
}
export async function getCategories() {
  const response = await backendFetch("/public/blog/categories", BLOG_CACHE);
  if (!response.ok) throw new Error("Unable to load categories");
  return z
    .object({ data: z.array(z.object({ name: z.string(), slug: z.string() })) })
    .parse(await response.json()).data;
}
