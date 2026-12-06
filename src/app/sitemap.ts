import type { MetadataRoute } from "next";
import { z } from "zod";

import { ROUTES } from "@/config/routes";
import { getCategories } from "@/features/blog";
import { backendFetch } from "@/lib/server/backend";
import { getEnv } from "@/lib/server/env";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const env = getEnv();
  const origin = `${env.NEXT_PUBLIC_APP_PROTOCOL}://${env.PLATFORM_HOST}`;
  const response = await backendFetch("/public/blog/sitemap");
  if (!response.ok) throw new Error("Unable to load sitemap");
  const categories = await getCategories();
  const rows = z
    .object({
      data: z.array(
        z.object({ slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/), updatedAt: z.string() }),
      ),
    })
    .parse(await response.json()).data;
  return [
    { url: new URL(ROUTES.MARKETING.HOME, origin).href },
    { url: new URL(ROUTES.MARKETING.BLOG, origin).href },
    ...categories.map((row) => ({
      url: new URL(ROUTES.MARKETING.BLOG_CATEGORY(row.slug), origin).href,
    })),
    ...rows.map((row) => ({
      url: new URL(ROUTES.MARKETING.BLOG_POST(row.slug), origin).href,
      lastModified: new Date(row.updatedAt),
    })),
  ];
}
