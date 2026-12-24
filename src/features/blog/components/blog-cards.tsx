import Image from "next/image";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Box } from "@/components/ui/box";
import { Typography } from "@/components/ui/typography";
import { ROUTES } from "@/config/routes";
import { toDayjs } from "@/lib/format";

import type { PublicPostSummary } from "../schemas";

export function BlogCards({ posts }: { posts: PublicPostSummary[] }) {
  return (
    <Box className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
      {posts?.map((post) => (
        <Box
          as="article"
          key={post.slug}
          className="bg-card border-border/80 group flex flex-col overflow-hidden rounded-2xl border shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
        >
          {post.coverUrl && (
            <div className="bg-muted/40 overflow-hidden">
              <Image
                src={post.coverUrl}
                alt={post.coverAlt ?? ""}
                width={640}
                height={360}
                unoptimized
                className="aspect-video w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
              />
            </div>
          )}
          <Box className="flex flex-1 flex-col justify-between space-y-4 p-6">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                {post.categories?.map((term) => (
                  <Link key={term.slug} href={ROUTES.MARKETING.BLOG_CATEGORY(term.slug)}>
                    <Badge variant="outline" className="hover:border-primary/40 hover:text-primary">
                      {term.name}
                    </Badge>
                  </Link>
                ))}
                {post.featured && <Badge variant="info">Featured</Badge>}
              </div>
              <Typography variant="h2" weight="semibold" className="text-lg lg:text-lg">
                <Link
                  className="hover:text-primary transition-colors"
                  href={ROUTES.MARKETING.BLOG_POST(post.slug)}
                >
                  {post.title}
                </Link>
              </Typography>
              {post.excerpt && (
                <Typography variant="muted" as="p" className="line-clamp-3 leading-relaxed">
                  {post.excerpt}
                </Typography>
              )}
            </div>
            <Typography variant="help" as="p" className="border-border/60 border-t pt-3">
              {post.author?.displayName}
              {post.publishedAt && (
                <>
                  {" "}
                  ·{" "}
                  <time dateTime={post.publishedAt}>
                    {toDayjs(post.publishedAt)?.utc().format("MMM D, YYYY") ?? "—"}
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
