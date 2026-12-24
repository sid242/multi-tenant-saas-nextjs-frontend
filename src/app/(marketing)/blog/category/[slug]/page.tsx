import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { FolderTreeIcon } from "lucide-react";

import { EmptyState } from "@/components/molecules/empty-state";
import { SectionWrapper } from "@/components/molecules/section-wrapper";
import { Badge } from "@/components/ui/badge";
import { Box } from "@/components/ui/box";
import { Button } from "@/components/ui/button";
import { Typography } from "@/components/ui/typography";
import { ROUTES } from "@/config/routes";
import { BlogCards, getArchive } from "@/features/blog";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const archive = await getArchive("categories", slug);
  return archive
    ? {
        title: archive.seoTitle || archive.name,
        description: archive.metaDescription || archive.description,
        alternates: { canonical: ROUTES.MARKETING.BLOG_CATEGORY(archive.slug) },
        robots: { index: archive.posts.length > 0 },
      }
    : { robots: { index: false } };
}

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ page?: string }>;
}) {
  const { slug } = await params;
  const q = await searchParams;
  const page = Math.min(10000, Math.max(1, Number.parseInt(q.page ?? "1", 10) || 1));
  const archive = await getArchive("categories", slug, page);
  if (!archive) notFound();
  if (archive.redirect) permanentRedirect(ROUTES.MARKETING.BLOG_CATEGORY(archive.slug));

  return (
    <SectionWrapper wrapperClassName="px-4 sm:px-6" containerClassName="py-12 sm:py-16">
      <Box as="nav" aria-label="Breadcrumb" className="text-muted-foreground text-sm">
        <Link href={ROUTES.MARKETING.HOME} className="hover:text-foreground">
          Home
        </Link>{" "}
        /{" "}
        <Link href={ROUTES.MARKETING.BLOG} className="hover:text-foreground">
          Blog
        </Link>{" "}
        / <span className="text-foreground font-medium">{archive.name}</span>
      </Box>

      <div className="mt-6 max-w-2xl space-y-3">
        <Badge
          variant="outline"
          className="border-primary/30 bg-primary/8 text-primary gap-1.5 rounded-full px-3 py-0.5 text-xs font-semibold"
        >
          <FolderTreeIcon aria-hidden="true" className="size-3.5" />
          Category archive
        </Badge>
        <Typography
          variant="h1"
          weight="bold"
          className="text-3xl tracking-tight text-balance sm:text-4xl"
        >
          {archive.name}
        </Typography>
        {archive.description && (
          <Typography variant="p" color="muted" className="text-sm leading-relaxed sm:text-base">
            {archive.description}
          </Typography>
        )}
      </div>

      {archive.posts.length ? (
        <BlogCards posts={archive.posts} />
      ) : (
        <div className="mt-10">
          <EmptyState
            icon={<FolderTreeIcon />}
            title="No published articles yet"
            description="Browse all insights to explore articles from other categories."
            action={
              <Button asChild variant="outline" size="sm">
                <Link href={ROUTES.MARKETING.BLOG}>All insights</Link>
              </Button>
            }
          />
        </div>
      )}

      {(page > 1 || archive.posts.length === 12) && (
        <Box
          as="nav"
          aria-label="Archive pages"
          className="border-border/70 mt-10 flex items-center justify-between gap-4 border-t pt-6 text-sm"
        >
          <Typography variant="help" as="span">
            Page {page}
          </Typography>
          <div className="flex items-center gap-2">
            {page > 1 && (
              <Button asChild variant="outline" size="sm">
                <Link href={`${ROUTES.MARKETING.BLOG_CATEGORY(archive.slug)}?page=${page - 1}`}>
                  Previous page
                </Link>
              </Button>
            )}
            {archive.posts.length === 12 && (
              <Button asChild variant="outline" size="sm">
                <Link href={`${ROUTES.MARKETING.BLOG_CATEGORY(archive.slug)}?page=${page + 1}`}>
                  Next page
                </Link>
              </Button>
            )}
          </div>
        </Box>
      )}
    </SectionWrapper>
  );
}
