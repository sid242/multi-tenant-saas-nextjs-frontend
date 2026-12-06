import Image from "next/image";
import Link from "next/link";

import { ROUTES } from "@/config/routes";

import type { PublicPostSummary } from "../schemas";

export function BlogCards({ posts }: { posts: PublicPostSummary[] }) {
  return (
    <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
      {posts?.map((post) => (
        <article
          key={post.slug}
          className="bg-card border-border/80 overflow-hidden rounded-2xl border shadow-xs"
        >
          {post.coverUrl && (
            <Image
              src={post.coverUrl}
              alt={post.coverAlt ?? ""}
              width={640}
              height={360}
              unoptimized
              className="aspect-video w-full object-cover"
            />
          )}
          <div className="space-y-3 p-6">
            {post.categories?.map((term) => (
              <Link
                key={term.slug}
                href={ROUTES.MARKETING.BLOG_CATEGORY(term.slug)}
                className="text-primary mr-3 text-xs underline"
              >
                {term.name}
              </Link>
            ))}
            {post.featured && <p className="text-primary text-xs font-semibold">Featured</p>}
            <h2 className="text-lg font-semibold">
              <Link className="hover:underline" href={ROUTES.MARKETING.BLOG_POST(post.slug)}>
                {post.title}
              </Link>
            </h2>
            {post.excerpt && (
              <p className="text-muted-foreground text-sm leading-relaxed">{post.excerpt}</p>
            )}
            <p className="text-muted-foreground text-xs">
              {post.author?.displayName}
              {post.publishedAt && (
                <>
                  {" "}
                  ·{" "}
                  <time dateTime={post.publishedAt}>
                    {new Date(post.publishedAt).toLocaleDateString("en", {
                      year: "numeric",
                      month: "short",
                      day: "numeric",
                      timeZone: "UTC",
                    })}
                  </time>
                </>
              )}
              {post.readingMinutes && <> · {post.readingMinutes} min read</>}
            </p>
          </div>
        </article>
      ))}
    </div>
  );
}
