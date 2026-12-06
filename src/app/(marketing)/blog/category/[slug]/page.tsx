import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";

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
    <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
      <nav aria-label="Breadcrumb">
        <Link href={ROUTES.MARKETING.HOME}>Home</Link> /{" "}
        <Link href={ROUTES.MARKETING.BLOG}>Blog</Link> / {archive.name}
      </nav>
      <h1 className="mt-6 text-4xl font-bold text-balance">{archive.name}</h1>
      {archive.description && <p className="text-muted-foreground mt-4">{archive.description}</p>}
      {archive.posts.length ? (
        <BlogCards posts={archive.posts} />
      ) : (
        <p className="mt-8">No published articles in this archive yet.</p>
      )}
      <nav aria-label="Archive pages" className="mt-8 flex gap-5">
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
      </nav>
    </div>
  );
}
