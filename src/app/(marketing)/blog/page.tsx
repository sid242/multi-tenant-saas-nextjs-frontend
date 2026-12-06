import type { Metadata } from "next";
import Link from "next/link";

import { ROUTES } from "@/config/routes";
import { BlogCards, BlogSearch, getCategories, getPublicPosts } from "@/features/blog";

const defaultMetadata: Metadata = {
  title: "Insights",
  description: "Articles and updates from Foundation.",
};
export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ search?: string; page?: string }>;
}): Promise<Metadata> {
  const q = await searchParams;
  return {
    ...defaultMetadata,
    alternates: { canonical: ROUTES.MARKETING.BLOG },
    robots: { index: !q.search },
  };
}
export default async function BlogPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; search?: string }>;
}) {
  const query = await searchParams;
  const page = Math.min(10000, Math.max(1, Number.parseInt(query.page ?? "1", 10) || 1));
  const search = typeof query.search === "string" ? query.search.slice(0, 200) : "";
  const [posts, categories] = await Promise.all([
    getPublicPosts(page, 12, search),
    getCategories(),
  ]);
  const pageHref = (value: number) =>
    `${ROUTES.MARKETING.BLOG}?${new URLSearchParams({ page: String(value), search })}`;
  return (
    <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
      <h1 className="text-4xl font-bold tracking-tight">Insights</h1>
      <p className="text-muted-foreground mt-3">
        Articles and updates for teams managing their workspaces.
      </p>
      <BlogSearch search={search} />
      <nav aria-label="Blog categories" className="flex flex-wrap gap-4">
        {categories.map((term) => (
          <Link key={term.slug} href={ROUTES.MARKETING.BLOG_CATEGORY(term.slug)}>
            {term.name}
          </Link>
        ))}
      </nav>
      {posts.length ? (
        <BlogCards posts={posts} />
      ) : (
        <p className="text-muted-foreground my-8">No articles found.</p>
      )}
      <nav aria-label="Article pages" className="mt-8 flex gap-5 text-sm">
        {page > 1 && <Link href={pageHref(page - 1)}>Previous page</Link>}
        <span>Page {page}</span>
        {posts.length === 12 && <Link href={pageHref(page + 1)}>Next page</Link>}
      </nav>
    </div>
  );
}
