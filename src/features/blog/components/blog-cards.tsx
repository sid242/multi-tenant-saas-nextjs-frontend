import Image from "next/image";
import Link from "next/link";

import { Box } from "@/components/ui/box";
import { Typography } from "@/components/ui/typography";
import { ROUTES } from "@/config/routes";

import type { PublicPostSummary } from "../schemas";

export function BlogCards({ posts }: { posts: PublicPostSummary[] }) {
  return (
    <Box className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
      {posts?.map((post) => (
        <Box
          as="article"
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
          <Box className="space-y-3 p-6">
            {post.categories?.map((term) => (
              <Link
                key={term.slug}
                href={ROUTES.MARKETING.BLOG_CATEGORY(term.slug)}
                className="text-primary mr-3 text-xs underline"
              >
                {term.name}
              </Link>
            ))}
            {post.featured && (
              <Typography variant="help" weight="semibold" color="primary" as="p">
                Featured
              </Typography>
            )}
            <Typography variant="h2" weight="semibold" className="text-lg lg:text-lg">
              <Link className="hover:underline" href={ROUTES.MARKETING.BLOG_POST(post.slug)}>
                {post.title}
              </Link>
            </Typography>
            {post.excerpt && (
              <Typography variant="muted" as="p" className="leading-relaxed">
                {post.excerpt}
              </Typography>
            )}
            <Typography variant="help" as="p">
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
            </Typography>
          </Box>
        </Box>
      ))}
    </Box>
  );
}
