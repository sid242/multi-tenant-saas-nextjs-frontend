import type { Metadata } from "next";
import Link from "next/link";

import { SectionWrapper } from "@/components/molecules/section-wrapper";
import { Box } from "@/components/ui/box";
import { Typography } from "@/components/ui/typography";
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
    <SectionWrapper wrapperClassName="px-4 sm:px-6" containerClassName="py-20">
      <Typography variant="h1" weight="bold" className="text-4xl tracking-tight lg:text-4xl">
        Insights
      </Typography>
      <Typography variant="p" color="muted" className="mt-3">
        Articles and updates for teams managing their workspaces.
      </Typography>
      <BlogSearch search={search} />
      <Box as="nav" aria-label="Blog categories" className="flex flex-wrap gap-4">
        {categories.map((term) => (
          <Link key={term.slug} href={ROUTES.MARKETING.BLOG_CATEGORY(term.slug)}>
            {term.name}
          </Link>
        ))}
      </Box>
      {posts.length ? (
        <BlogCards posts={posts} />
      ) : (
        <Typography variant="p" color="muted" className="my-8">
          No articles found.
        </Typography>
      )}
      <Box as="nav" aria-label="Article pages" className="mt-8 flex gap-5 text-sm">
        {page > 1 && <Link href={pageHref(page - 1)}>Previous page</Link>}
        <span>Page {page}</span>
        {posts.length === 12 && <Link href={pageHref(page + 1)}>Next page</Link>}
      </Box>
    </SectionWrapper>
  );
}
