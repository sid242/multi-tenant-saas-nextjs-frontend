import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";

import { BlogArticle } from "@/components/organisms/blog-article";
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
  const structured = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    author: post.author ? { "@type": "Person", name: post.author.displayName } : undefined,
    dateModified: post.updatedAt,
    image: post.coverUrl ? new URL(post.coverUrl, origin).href : undefined,
    description: post.excerpt ?? undefined,
    datePublished: post.publishedAt ?? undefined,
    url: new URL(ROUTES.MARKETING.BLOG_POST(post.slug), origin).href,
  };
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
      <Link
        href={ROUTES.MARKETING.BLOG}
        className="text-primary mb-4 inline-block text-sm underline underline-offset-4"
      >
        All insights
      </Link>
      <script
        type="application/ld+json"
        nonce={nonce}
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structured).replace(/</g, "\\u003c") }}
      />
      <BlogArticle
        title={post.title}
        excerpt={post.excerpt}
        paragraphs={post.body.paragraphs}
        html={post.body.html}
        author={post.author?.displayName}
        date={post.publishedAt}
        coverUrl={post.coverUrl}
        coverAlt={post.coverAlt}
        readingMinutes={post.readingMinutes}
      />
      <div className="mx-auto max-w-7xl px-4">
        <ShareArticle url={new URL(ROUTES.MARKETING.BLOG_POST(post.slug), origin).href} />
        <nav aria-label="Article categories and tags" className="flex flex-wrap gap-4">
          {post.categories.map((term) => (
            <Link key={term.slug} href={ROUTES.MARKETING.BLOG_CATEGORY(term.slug)}>
              {term.name}
            </Link>
          ))}
          {post.tags.map((term) => (
            <Link key={term.slug} href={ROUTES.MARKETING.BLOG_TAG(term.slug)}>
              #{term.name}
            </Link>
          ))}
        </nav>
        {post.author?.bio && (
          <p className="my-6 text-sm">
            About {post.author.displayName}: {post.author.bio}
          </p>
        )}
        {post.related.length > 0 && (
          <section className="my-12">
            <h2 className="text-2xl font-bold">Related articles</h2>
            <BlogCards posts={post.related} />
          </section>
        )}
      </div>
    </div>
  );
}
