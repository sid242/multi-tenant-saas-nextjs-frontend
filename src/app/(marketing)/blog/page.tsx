import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRightIcon, BookOpenIcon, ClockIcon, SparklesIcon } from "lucide-react";

import { EmptyState } from "@/components/molecules/empty-state";
import { SectionWrapper } from "@/components/molecules/section-wrapper";
import { Badge } from "@/components/ui/badge";
import { Box } from "@/components/ui/box";
import { Button } from "@/components/ui/button";
import { Typography } from "@/components/ui/typography";
import { ROUTES } from "@/config/routes";
import { BlogCards, BlogSearch, getCategories, getPublicPosts } from "@/features/blog";
import { toDayjs } from "@/lib/format";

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
    `${ROUTES.MARKETING.BLOG}?${new URLSearchParams({
      page: String(value),
      ...(search ? { search } : {}),
    })}`;

  const showSpotlight = page === 1 && !search && posts.length > 1;
  const spotlightPost = showSpotlight
    ? (posts.find((post) => post.featured) ?? posts[0])
    : undefined;
  const remainingPosts = spotlightPost
    ? posts.filter((post) => post.slug !== spotlightPost.slug)
    : posts;

  return (
    <div className="relative overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-96 bg-[radial-gradient(var(--border)_1px,transparent_1px)] opacity-45"
        style={{ backgroundSize: "24px 24px" }}
      />
      <div
        aria-hidden="true"
        className="bg-primary/10 pointer-events-none absolute -top-24 right-0 -z-10 size-96 rounded-full blur-3xl"
      />

      <SectionWrapper wrapperClassName="px-4 sm:px-6" containerClassName="py-12 sm:py-16 md:py-20">
        <div className="max-w-2xl space-y-3">
          <Badge
            variant="outline"
            className="border-primary/30 bg-primary/8 text-primary rounded-full px-3.5 py-1 text-xs font-semibold"
          >
            <SparklesIcon aria-hidden="true" className="size-3.5" />
            Editorial &amp; Engineering Updates
          </Badge>
          <Typography
            variant="h1"
            weight="bold"
            className="text-3xl tracking-tight text-balance sm:text-4xl lg:text-5xl"
          >
            Insights
          </Typography>
          <Typography variant="p" color="muted" className="text-sm leading-relaxed sm:text-base">
            Articles, release notes, and operational guides for teams managing isolated multi-tenant
            workspaces.
          </Typography>
        </div>

        <div className="mt-7 space-y-4">
          <BlogSearch search={search} />

          {categories.length > 0 && (
            <Box
              as="nav"
              aria-label="Blog categories"
              className="-mx-1 flex items-center gap-2 overflow-x-auto px-1 pb-1 sm:flex-wrap sm:overflow-visible"
            >
              <Link href={ROUTES.MARKETING.BLOG} className="shrink-0">
                <Badge
                  variant={search ? "outline" : "default"}
                  className="rounded-full px-3.5 py-1 text-xs font-medium"
                >
                  All articles
                </Badge>
              </Link>
              {categories.map((term) => (
                <Link
                  key={term.slug}
                  href={ROUTES.MARKETING.BLOG_CATEGORY(term.slug)}
                  className="shrink-0"
                >
                  <Badge
                    variant="outline"
                    className="bg-card hover:border-primary/40 hover:text-primary rounded-full px-3.5 py-1 text-xs transition-colors"
                  >
                    {term.name}
                  </Badge>
                </Link>
              ))}
            </Box>
          )}
        </div>

        {/* Spotlight Featured Article */}
        {spotlightPost && (
          <article className="bg-card border-border/80 shadow-specular group mt-8 grid overflow-hidden rounded-3xl border lg:grid-cols-12">
            <Link
              href={ROUTES.MARKETING.BLOG_POST(spotlightPost.slug)}
              className="bg-muted/40 relative block overflow-hidden lg:col-span-6"
            >
              {spotlightPost.coverUrl ? (
                <Image
                  src={spotlightPost.coverUrl}
                  alt={spotlightPost.coverAlt ?? spotlightPost.title}
                  width={960}
                  height={540}
                  unoptimized
                  className="aspect-video h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02] lg:aspect-auto lg:min-h-80"
                />
              ) : (
                <div className="from-primary/12 via-muted/60 to-accent/15 flex aspect-video h-full min-h-60 items-center justify-center bg-gradient-to-br lg:min-h-80">
                  <span className="bg-card/90 border-border/80 text-primary flex size-14 items-center justify-center rounded-2xl border shadow-sm">
                    <BookOpenIcon className="size-6" />
                  </span>
                </div>
              )}
            </Link>

            <div className="flex flex-col justify-between gap-5 p-6 sm:p-8 lg:col-span-6">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="success" className="rounded-full text-xs">
                    {spotlightPost.featured ? "Featured" : "Latest"}
                  </Badge>
                  {spotlightPost.categories?.slice(0, 2).map((term) => (
                    <Link key={term.slug} href={ROUTES.MARKETING.BLOG_CATEGORY(term.slug)}>
                      <Badge
                        variant="outline"
                        className="hover:border-primary/40 hover:text-primary rounded-full text-xs"
                      >
                        {term.name}
                      </Badge>
                    </Link>
                  ))}
                </div>

                <Typography
                  variant="h2"
                  weight="bold"
                  className="text-2xl leading-tight tracking-tight sm:text-3xl"
                >
                  <Link
                    href={ROUTES.MARKETING.BLOG_POST(spotlightPost.slug)}
                    className="hover:text-primary transition-colors"
                  >
                    {spotlightPost.title}
                  </Link>
                </Typography>

                {spotlightPost.excerpt && (
                  <Typography
                    variant="muted"
                    as="p"
                    className="line-clamp-3 text-sm leading-relaxed sm:text-base"
                  >
                    {spotlightPost.excerpt}
                  </Typography>
                )}
              </div>

              <div className="border-border/70 flex flex-wrap items-center justify-between gap-4 border-t pt-4">
                <Typography variant="help" as="span" className="flex flex-wrap items-center gap-2">
                  {spotlightPost.author?.displayName && (
                    <span className="text-foreground font-medium">
                      {spotlightPost.author.displayName}
                    </span>
                  )}
                  {spotlightPost.publishedAt && (
                    <>
                      <span>·</span>
                      <time dateTime={spotlightPost.publishedAt}>
                        {toDayjs(spotlightPost.publishedAt)?.utc().format("MMM D, YYYY") ?? "—"}
                      </time>
                    </>
                  )}
                  {spotlightPost.readingMinutes ? (
                    <span className="inline-flex items-center gap-1">
                      <span>·</span>
                      <ClockIcon aria-hidden="true" className="size-3" />
                      {spotlightPost.readingMinutes} min
                    </span>
                  ) : null}
                </Typography>

                <Button asChild variant="outline" size="sm" className="gap-1.5 rounded-xl">
                  <Link href={ROUTES.MARKETING.BLOG_POST(spotlightPost.slug)}>
                    Read article
                    <ArrowRightIcon aria-hidden="true" className="size-3.5" />
                  </Link>
                </Button>
              </div>
            </div>
          </article>
        )}

        {posts.length ? (
          remainingPosts.length > 0 && <BlogCards posts={remainingPosts} />
        ) : (
          <div className="mt-10">
            <EmptyState
              icon={<BookOpenIcon />}
              title={search ? `No articles match "${search}"` : "No articles published yet"}
              description={
                search
                  ? "Try clearing your search terms or browse by category above."
                  : "Insights and engineering updates will appear here once published."
              }
              action={
                search ? (
                  <Button asChild variant="outline" size="sm">
                    <Link href={ROUTES.MARKETING.BLOG}>Clear search</Link>
                  </Button>
                ) : undefined
              }
            />
          </div>
        )}

        {(page > 1 || posts.length === 12) && (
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
        )}
      </SectionWrapper>
    </div>
  );
}
