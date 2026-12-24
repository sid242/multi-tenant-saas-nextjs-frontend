import type { Metadata } from "next";
import Link from "next/link";

import { SectionWrapper } from "@/components/molecules/section-wrapper";
import { Badge } from "@/components/ui/badge";
import { Box } from "@/components/ui/box";
import { Button } from "@/components/ui/button";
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
    <SectionWrapper wrapperClassName="px-4 sm:px-6" containerClassName="py-16 md:py-20">
      <div className="max-w-2xl space-y-2">
        <Typography
          variant="small"
          weight="semibold"
          color="primary"
          as="p"
          className="tracking-wide uppercase"
        >
          Editorial &amp; Engineering Updates
        </Typography>
        <Typography variant="h1" weight="bold" className="text-4xl tracking-tight lg:text-4xl">
          Insights
        </Typography>
        <Typography variant="p" color="muted">
          Articles, release notes, and operational guides for teams managing their workspaces.
        </Typography>
      </div>
      <BlogSearch search={search} />
      {categories.length > 0 && (
        <Box as="nav" aria-label="Blog categories" className="flex flex-wrap gap-2">
          {categories.map((term) => (
            <Link key={term.slug} href={ROUTES.MARKETING.BLOG_CATEGORY(term.slug)}>
              <Badge
                variant="outline"
                className="bg-card hover:border-primary/40 hover:text-primary px-3 py-1 text-xs transition-colors"
              >
                {term.name}
              </Badge>
            </Link>
          ))}
        </Box>
      )}
      {posts.length ? (
        <BlogCards posts={posts} />
      ) : (
        <Typography variant="p" color="muted" className="my-12">
          No articles found.
        </Typography>
      )}
      <Box
        as="nav"
        aria-label="Article pages"
        className="border-border/70 mt-10 flex items-center justify-between gap-4 border-t pt-6 text-sm"
      >
        <Typography variant="help" as="span">
          Page {page}
        </Typography>
        <div className="flex items-center gap-2">
          {page > 1 && (
            <Button asChild variant="outline" size="sm">
              <Link href={pageHref(page - 1)}>Previous page</Link>
            </Button>
          )}
          {posts.length === 12 && (
            <Button asChild variant="outline" size="sm">
              <Link href={pageHref(page + 1)}>Next page</Link>
            </Button>
          )}
        </div>
      </Box>
    </SectionWrapper>
  );
}
