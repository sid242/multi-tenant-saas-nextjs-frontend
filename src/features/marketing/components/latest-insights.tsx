import Link from "next/link";

import { ROUTES } from "@/config/routes";
import { BlogCards, getPublicPosts } from "@/features/blog";

export async function LatestInsights() {
  let posts;
  try {
    posts = await getPublicPosts(1, 3);
  } catch {
    return null;
  }
  if (!posts.length) return null;
  return (
    <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-primary text-sm font-semibold uppercase">Insights</p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight">Latest articles</h2>
        </div>
        <Link
          href={ROUTES.MARKETING.BLOG}
          className="text-primary text-sm underline underline-offset-4"
        >
          View all articles
        </Link>
      </div>
      <BlogCards posts={posts} />
    </section>
  );
}
