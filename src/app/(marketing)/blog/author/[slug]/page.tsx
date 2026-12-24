import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { GlobeIcon, UserRoundIcon } from "lucide-react";

import { EmptyState } from "@/components/molecules/empty-state";
import { SectionWrapper } from "@/components/molecules/section-wrapper";
import { Badge } from "@/components/ui/badge";
import { Box } from "@/components/ui/box";
import { Button } from "@/components/ui/button";
import { Typography } from "@/components/ui/typography";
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
    <SectionWrapper wrapperClassName="px-4 sm:px-6" containerClassName="py-16">
      <Box as="nav" aria-label="Breadcrumb" className="text-muted-foreground text-sm">
        <Link href={ROUTES.MARKETING.HOME} className="hover:text-foreground">
          Home
        </Link>{" "}
        /{" "}
        <Link href={ROUTES.MARKETING.BLOG} className="hover:text-foreground">
          Blog
        </Link>{" "}
        / <span className="text-foreground font-medium">{author.displayName}</span>
      </Box>

      <Box
        as="header"
        className="bg-card border-border/80 shadow-specular mt-6 flex flex-col gap-5 rounded-3xl border p-6 sm:flex-row sm:items-center sm:p-8"
      >
        {author.avatarUrl ? (
          <Image
            src={author.avatarUrl}
            alt={author.displayName}
            width={88}
            height={88}
            unoptimized
            className="border-border/80 size-22 shrink-0 rounded-full border object-cover"
          />
        ) : (
          <span className="bg-primary/10 text-primary border-primary/20 flex size-22 shrink-0 items-center justify-center rounded-full border text-xl font-bold">
            {author.displayName.slice(0, 2).toUpperCase()}
          </span>
        )}
        <Box className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge
              variant="outline"
              className="border-primary/30 bg-primary/8 text-primary gap-1 rounded-full text-xs"
            >
              <UserRoundIcon aria-hidden="true" className="size-3" />
              Author
            </Badge>
            {author.jobTitle && (
              <Typography variant="help" as="span" className="font-medium">
                {author.jobTitle}
              </Typography>
            )}
          </div>
          <Typography variant="h1" weight="bold" className="text-3xl text-balance sm:text-4xl">
            {author.displayName}
          </Typography>
          {author.bio && (
            <Typography
              variant="p"
              color="muted"
              className="max-w-2xl text-sm leading-relaxed sm:text-base"
            >
              {author.bio}
            </Typography>
          )}
          {links.length > 0 && (
            <Box className="flex flex-wrap gap-2 pt-1 text-xs">
              {links.map(([label, href]) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="bg-muted/60 hover:border-primary/40 hover:text-primary inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-medium capitalize transition-colors"
                >
                  <GlobeIcon aria-hidden="true" className="size-3" />
                  {label}
                </a>
              ))}
            </Box>
          )}
        </Box>
      </Box>

      <Box className="mt-10">
        {author.posts.length ? (
          <BlogCards posts={author.posts} />
        ) : (
          <EmptyState
            icon={<UserRoundIcon />}
            title="No published articles by this author yet"
            description="Check back later or explore all insights."
            action={
              <Button asChild variant="outline" size="sm">
                <Link href={ROUTES.MARKETING.BLOG}>All insights</Link>
              </Button>
            }
          />
        )}
      </Box>

      {(page > 1 || author.posts.length === 12) && (
        <Box
          as="nav"
          aria-label="Author pages"
          className="border-border/70 mt-10 flex items-center justify-between gap-4 border-t pt-6 text-sm"
        >
          <Typography variant="help" as="span">
            Page {page}
          </Typography>
          <div className="flex items-center gap-2">
            {page > 1 && (
              <Button asChild variant="outline" size="sm">
                <Link href={`${ROUTES.MARKETING.BLOG_AUTHOR(author.slug)}?page=${page - 1}`}>
                  Previous page
                </Link>
              </Button>
            )}
            {author.posts.length === 12 && (
              <Button asChild variant="outline" size="sm">
                <Link href={`${ROUTES.MARKETING.BLOG_AUTHOR(author.slug)}?page=${page + 1}`}>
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
