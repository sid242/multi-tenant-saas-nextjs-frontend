import type { Metadata } from "next";
import { headers } from "next/headers";
import Image from "next/image";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { ArrowLeftIcon, ArrowRightIcon } from "lucide-react";

import { SectionWrapper } from "@/components/molecules/section-wrapper";
import { BlogArticle } from "@/components/organisms/blog-article";
import { Badge } from "@/components/ui/badge";
import { Box } from "@/components/ui/box";
import { Button } from "@/components/ui/button";
import { Typography } from "@/components/ui/typography";
import { ROUTES } from "@/config/routes";
import { BlogCards, getPublicPost, ShareArticle } from "@/features/blog";
import { getEnv } from "@/lib/server/env";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const result = await getPublicPost(slug);
  if (!result || result.kind !== "post") return { robots: { index: false } };
  const { post } = result;
  return {
    title: post.seoTitle || post.title,
    description: post.metaDescription || post.excerpt,
    alternates: { canonical: ROUTES.MARKETING.BLOG_POST(post.slug) },
    robots: { index: post.robotsIndex, follow: post.robotsFollow },
    openGraph: {
      type: "article",
      title: post.ogTitle || post.title,
      description: post.ogDescription || post.excerpt || undefined,
      publishedTime: post.publishedAt ?? undefined,
      modifiedTime: post.updatedAt,
      images: post.coverUrl ? [{ url: post.coverUrl, alt: post.coverAlt ?? "" }] : undefined,
    },
  };
}

export default async function BlogPostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const result = await getPublicPost(slug);
  if (!result) notFound();
  if (result.kind === "redirect") permanentRedirect(ROUTES.MARKETING.BLOG_POST(result.slug));
  const { post } = result;
  const env = getEnv();
  const origin = `${env.NEXT_PUBLIC_APP_PROTOCOL}://${env.PLATFORM_HOST}`;
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  const authorSameAs = post.author?.links
    ? Object.values(post.author.links).filter((v): v is string => Boolean(v))
    : [];
  const structured = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    author: post.author
      ? {
          "@type": "Person",
          name: post.author.displayName,
          url: new URL(ROUTES.MARKETING.BLOG_AUTHOR(post.author.slug), origin).href,
          ...(post.author.avatarUrl ? { image: new URL(post.author.avatarUrl, origin).href } : {}),
          ...(post.author.jobTitle ? { jobTitle: post.author.jobTitle } : {}),
          ...(authorSameAs.length > 0 ? { sameAs: authorSameAs } : {}),
        }
      : undefined,
    dateModified: post.updatedAt,
    image: post.coverUrl ? new URL(post.coverUrl, origin).href : undefined,
    description: post.excerpt ?? undefined,
    datePublished: post.publishedAt ?? undefined,
    url: new URL(ROUTES.MARKETING.BLOG_POST(post.slug), origin).href,
  };

  const authorInitials = post.author?.displayName
    ?.split(/\s+/)
    .map((part) => part[0] ?? "")
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <SectionWrapper wrapperClassName="px-4 sm:px-6" containerClassName="py-10 sm:py-12">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button asChild variant="ghost" size="sm" className="-ml-2 gap-1.5">
          <Link href={ROUTES.MARKETING.BLOG}>
            <ArrowLeftIcon aria-hidden="true" className="size-4" />
            All insights
          </Link>
        </Button>

        {post.categories.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            {post.categories.map((term) => (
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
        )}
      </div>

      <script
        type="application/ld+json"
        nonce={nonce}
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structured).replace(/</g, "\\u003c") }}
      />

      <BlogArticle
        className="px-0 py-6 sm:px-0 sm:py-8"
        title={post.title}
        excerpt={post.excerpt}
        paragraphs={post.body.paragraphs}
        html={post.body.html}
        author={post.author?.displayName}
        authorSlug={post.author?.slug}
        date={post.publishedAt}
        coverUrl={post.coverUrl}
        coverAlt={post.coverAlt}
        readingMinutes={post.readingMinutes}
      />

      <Box className="mx-auto max-w-7xl">
        <div className="border-border/70 border-t pt-6">
          <ShareArticle url={new URL(ROUTES.MARKETING.BLOG_POST(post.slug), origin).href} />

          {(post.categories.length > 0 || post.tags.length > 0) && (
            <Box as="nav" aria-label="Article categories and tags" className="flex flex-wrap gap-2">
              {post.categories.map((term) => (
                <Link key={term.slug} href={ROUTES.MARKETING.BLOG_CATEGORY(term.slug)}>
                  <Badge
                    variant="outline"
                    className="bg-card hover:border-primary/40 hover:text-primary rounded-full px-3 py-1 text-xs"
                  >
                    {term.name}
                  </Badge>
                </Link>
              ))}
              {post.tags.map((term) => (
                <Link key={term.slug} href={ROUTES.MARKETING.BLOG_TAG(term.slug)}>
                  <Badge
                    variant="neutral"
                    className="hover:text-primary rounded-full px-3 py-1 text-xs"
                  >
                    #{term.name}
                  </Badge>
                </Link>
              ))}
            </Box>
          )}
        </div>

        {post.author && (
          <Box className="bg-card border-border/80 shadow-specular my-8 flex flex-col justify-between gap-4 rounded-2xl border p-5 sm:flex-row sm:items-center sm:p-6">
            <div className="flex items-start gap-4">
              {post.author.avatarUrl ? (
                <Image
                  src={post.author.avatarUrl}
                  alt={post.author.displayName}
                  width={56}
                  height={56}
                  unoptimized
                  className="border-border/80 size-14 shrink-0 rounded-full border object-cover"
                />
              ) : (
                <span className="bg-primary/10 text-primary border-primary/20 flex size-14 shrink-0 items-center justify-center rounded-full border text-sm font-semibold">
                  {authorInitials || "AU"}
                </span>
              )}
              <Box className="min-w-0 space-y-1">
                <Box className="flex flex-wrap items-center gap-2">
                  <Link
                    href={ROUTES.MARKETING.BLOG_AUTHOR(post.author.slug)}
                    className="text-foreground font-semibold underline-offset-4 hover:underline"
                  >
                    {post.author.displayName}
                  </Link>
                  {post.author.jobTitle && (
                    <Typography variant="help" as="span">
                      {post.author.jobTitle}
                    </Typography>
                  )}
                </Box>
                {post.author.bio && (
                  <Typography variant="muted" as="p" className="text-sm leading-relaxed">
                    {post.author.bio}
                  </Typography>
                )}
              </Box>
            </div>
            <Button
              asChild
              variant="outline"
              size="sm"
              className="shrink-0 gap-1.5 self-start sm:self-center"
            >
              <Link href={ROUTES.MARKETING.BLOG_AUTHOR(post.author.slug)}>
                Author archive
                <ArrowRightIcon aria-hidden="true" className="size-3.5" />
              </Link>
            </Button>
          </Box>
        )}

        {post.related.length > 0 && (
          <Box as="section" className="my-12">
            <Typography variant="h2" weight="bold" className="text-2xl tracking-tight">
              Related articles
            </Typography>
            <BlogCards posts={post.related} />
          </Box>
        )}
      </Box>
    </SectionWrapper>
  );
}
