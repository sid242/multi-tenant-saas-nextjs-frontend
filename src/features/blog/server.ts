import "server-only";

import { z } from "zod";

import { backendFetch } from "@/lib/server/backend";

import { archiveSchema, publicPostSummarySchema, publicResolutionSchema } from "./schemas";

export async function getPublicPosts(page = 1, limit = 12, search = "") {
  const response = await backendFetch("/public/blog/posts", {
    search: `?${new URLSearchParams({ page: String(page), limit: String(limit), search })}`,
  });
  if (!response.ok) throw new Error("Unable to load articles");
  const result = z.object({ data: z.array(publicPostSummarySchema) }).parse(await response.json());
  return result.data;
}

export async function getPublicPost(slug: string) {
  const response = await backendFetch(`/public/blog/posts/${encodeURIComponent(slug)}`);
  if (response.status === 404 || response.status === 400) return null;
  if (!response.ok) throw new Error("Unable to load article");
  return z.object({ data: publicResolutionSchema }).parse(await response.json()).data;
}

export async function getArchive(kind: "categories" | "tags", slug: string, page = 1) {
  const response = await backendFetch(`/public/blog/${kind}/${encodeURIComponent(slug)}/posts`, {
    search: `?page=${page}&limit=12`,
  });
  if (response.status === 404 || response.status === 400) return null;
  if (!response.ok) throw new Error("Unable to load archive");
  return z.object({ data: archiveSchema }).parse(await response.json()).data;
}
export async function getCategories() {
  const response = await backendFetch("/public/blog/categories");
  if (!response.ok) throw new Error("Unable to load categories");
  return z
    .object({ data: z.array(z.object({ name: z.string(), slug: z.string() })) })
    .parse(await response.json()).data;
}
