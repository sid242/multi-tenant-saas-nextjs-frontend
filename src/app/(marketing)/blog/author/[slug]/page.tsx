import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";

import { ROUTES } from "@/config/routes";
import { BlogCards, getAuthorArchive } from "@/features/blog";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const author = await getAuthorArchive(slug);
  return author
    ? {
        title: author.jobTitle ? `${author.displayName} — ${author.jobTitle}` : author.displayName,
        description: author.bio || `Articles written by ${author.displayName}.`,
        alternates: { canonical: ROUTES.MARKETING.BLOG_AUTHOR(author.slug) },
        robots: { index: author.posts.length > 0 },
      }
    : { robots: { index: false } };
}

export default async function BlogAuthorPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ page?: string }>;
}) {
  const { slug } = await params;
  const q = await searchParams;
  const page = Math.min(10000, Math.max(1, Number.parseInt(q.page ?? "1", 10) || 1));
  const author = await getAuthorArchive(slug, page);
  if (!author) notFound();
  if (author.redirect) permanentRedirect(ROUTES.MARKETING.BLOG_AUTHOR(author.slug));

  const links = author.links
    ? Object.entries(author.links).filter((entry): entry is [string, string] => Boolean(entry[1]))
    : [];

  return (
    <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
      <nav aria-label="Breadcrumb" className="text-muted-foreground text-sm">
        <Link href={ROUTES.MARKETING.HOME}>Home</Link> /{" "}
        <Link href={ROUTES.MARKETING.BLOG}>Blog</Link> / {author.displayName}
      </nav>

      <header className="mt-8 flex flex-col gap-5 sm:flex-row sm:items-center">
        {author.avatarUrl && (
          <Image
            src={author.avatarUrl}
            alt={author.displayName}
            width={88}
            height={88}
            unoptimized
            className="size-22 shrink-0 rounded-full object-cover"
          />
        )}
        <div className="space-y-2">
          <h1 className="text-4xl font-bold text-balance">{author.displayName}</h1>
          {author.jobTitle && (
            <p className="text-muted-foreground text-base font-medium">{author.jobTitle}</p>
          )}
          {author.bio && <p className="text-muted-foreground max-w-2xl">{author.bio}</p>}
          {links.length > 0 && (
            <div className="flex flex-wrap gap-4 pt-1 text-sm">
              {links.map(([label, href]) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary capitalize underline underline-offset-4"
                >
                  {label}
                </a>
              ))}
            </div>
          )}
        </div>
      </header>

      <div className="mt-10">
        {author.posts.length ? (
          <BlogCards posts={author.posts} />
        ) : (
          <p className="mt-8">No published articles by this author yet.</p>
        )}
      </div>

      <nav aria-label="Author pages" className="mt-8 flex gap-5">
        {page > 1 && (
          <Link href={`${ROUTES.MARKETING.BLOG_AUTHOR(author.slug)}?page=${page - 1}`}>
            Previous page
          </Link>
        )}
        <span>Page {page}</span>
        {author.posts.length === 12 && (
          <Link href={`${ROUTES.MARKETING.BLOG_AUTHOR(author.slug)}?page=${page + 1}`}>
            Next page
          </Link>
        )}
      </nav>
    </div>
  );
}
