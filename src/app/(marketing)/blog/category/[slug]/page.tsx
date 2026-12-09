import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";

import { SectionWrapper } from "@/components/molecules/section-wrapper";
import { Box } from "@/components/ui/box";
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
    <SectionWrapper wrapperClassName="px-4 sm:px-6" containerClassName="py-16">
      <Box as="nav" aria-label="Breadcrumb">
        <Link href={ROUTES.MARKETING.HOME}>Home</Link> /{" "}
        <Link href={ROUTES.MARKETING.BLOG}>Blog</Link> / {archive.name}
      </Box>
      <Typography variant="h1" weight="bold" className="mt-6 text-4xl text-balance lg:text-4xl">
        {archive.name}
      </Typography>
      {archive.description && (
        <Typography variant="p" color="muted" className="mt-4">
          {archive.description}
        </Typography>
      )}
      {archive.posts.length ? (
        <BlogCards posts={archive.posts} />
      ) : (
        <Typography variant="p" className="mt-8">
          No published articles in this archive yet.
        </Typography>
      )}
      <Box as="nav" aria-label="Archive pages" className="mt-8 flex gap-5">
        {page > 1 && (
          <Link href={`${ROUTES.MARKETING.BLOG_CATEGORY(archive.slug)}?page=${page - 1}`}>
            Previous page
          </Link>
        )}
        <span>Page {page}</span>
        {archive.posts.length === 12 && (
          <Link href={`${ROUTES.MARKETING.BLOG_CATEGORY(archive.slug)}?page=${page + 1}`}>
            Next page
          </Link>
        )}
      </Box>
    </SectionWrapper>
  );
}
