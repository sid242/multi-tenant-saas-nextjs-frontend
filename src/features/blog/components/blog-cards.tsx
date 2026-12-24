import Image from "next/image";
import Link from "next/link";
import { ArrowUpRightIcon, BookOpenIcon, ClockIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Box } from "@/components/ui/box";
import { Typography } from "@/components/ui/typography";
import { ROUTES } from "@/config/routes";
import { toDayjs } from "@/lib/format";

import type { PublicPostSummary } from "../schemas";

export function BlogCards({ posts }: { posts: PublicPostSummary[] }) {
  return (
    <Box className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {posts?.map((post) => {
        const initials = post.author?.displayName
          ?.split(/\s+/)
          .map((part) => part[0] ?? "")
          .join("")
          .slice(0, 2)
          .toUpperCase();

        return (
          <Box
            as="article"
            key={post.slug}
            className="bg-card border-border/80 shadow-specular group flex h-full flex-col overflow-hidden rounded-2xl border transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
          >
            {post.coverUrl ? (
              <Link
                href={ROUTES.MARKETING.BLOG_POST(post.slug)}
                className="bg-muted/40 block overflow-hidden"
              >
                <Image
                  src={post.coverUrl}
                  alt={post.coverAlt ?? post.title}
                  width={640}
                  height={360}
                  unoptimized
                  className="aspect-video w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
              </Link>
            ) : (
              <Link
                href={ROUTES.MARKETING.BLOG_POST(post.slug)}
                aria-hidden="true"
                tabIndex={-1}
                className="from-primary/10 via-muted/60 to-accent/15 border-border/50 relative flex aspect-video items-center justify-center overflow-hidden border-b bg-gradient-to-br"
              >
                <div
                  className="pointer-events-none absolute inset-0 bg-[radial-gradient(var(--border)_1px,transparent_1px)] opacity-55"
                  style={{ backgroundSize: "18px 18px" }}
                />
                <span className="bg-card/90 border-border/80 text-primary relative flex size-11 items-center justify-center rounded-2xl border shadow-xs">
                  <BookOpenIcon className="size-5" />
                </span>
              </Link>
            )}

            <Box className="flex flex-1 flex-col justify-between gap-4 p-5 sm:p-6">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  {post.categories?.slice(0, 2).map((term) => (
                    <Link key={term.slug} href={ROUTES.MARKETING.BLOG_CATEGORY(term.slug)}>
                      <Badge
                        variant="outline"
                        className="hover:border-primary/40 hover:text-primary rounded-full text-xs transition-colors"
                      >
                        {term.name}
                      </Badge>
                    </Link>
                  ))}
                  {post.featured && (
                    <Badge variant="info" className="rounded-full text-xs">
                      Featured
                    </Badge>
                  )}
                </div>

                <Typography variant="h2" weight="semibold" className="text-lg leading-snug">
                  <Link
                    className="hover:text-primary inline-flex items-start gap-1.5 transition-colors"
                    href={ROUTES.MARKETING.BLOG_POST(post.slug)}
                  >
                    <span>{post.title}</span>
                    <ArrowUpRightIcon
                      aria-hidden="true"
                      className="mt-1 size-4 shrink-0 opacity-0 transition-opacity group-hover:opacity-100"
                    />
                  </Link>
                </Typography>

                {post.excerpt && (
                  <Typography
                    variant="muted"
                    as="p"
                    className="line-clamp-3 text-sm leading-relaxed"
                  >
                    {post.excerpt}
                  </Typography>
                )}
              </div>

              <div className="border-border/60 flex flex-wrap items-center justify-between gap-2 border-t pt-3.5 text-xs">
                <div className="flex min-w-0 items-center gap-2">
                  {post.author?.displayName && (
                    <>
                      {post.author.avatarUrl ? (
                        <Image
                          src={post.author.avatarUrl}
                          alt={post.author.displayName}
                          width={24}
                          height={24}
                          unoptimized
                          className="size-6 shrink-0 rounded-full object-cover"
                        />
                      ) : (
                        <span className="bg-primary/10 text-primary flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold">
                          {initials || "AU"}
                        </span>
                      )}
                      <span className="text-foreground/85 truncate font-medium">
                        {post.author.displayName}
                      </span>
                    </>
                  )}
                </div>

                <div className="text-muted-foreground flex items-center gap-2">
                  {post.publishedAt && (
                    <time dateTime={post.publishedAt}>
                      {toDayjs(post.publishedAt)?.utc().format("MMM D, YYYY") ?? "—"}
                    </time>
                  )}
                  {post.readingMinutes ? (
                    <span className="inline-flex items-center gap-1">
                      <ClockIcon aria-hidden="true" className="size-3" />
                      {post.readingMinutes}m
                    </span>
                  ) : null}
                </div>
              </div>
            </Box>
          </Box>
        );
      })}
    </Box>
  );
}
