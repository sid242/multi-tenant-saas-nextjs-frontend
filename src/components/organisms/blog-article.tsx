import Image from "next/image";
import Link from "next/link";
import { ListOrderedIcon } from "lucide-react";

import { RichTextPreview } from "@/components/molecules/forms/rich-text-editor";
import { Box } from "@/components/ui/box";
import { Typography } from "@/components/ui/typography";
import { ROUTES } from "@/config/routes";
import { cn } from "@/lib/utils";

import { BlogReadingTools } from "./blog-reading-tools";
import { BlogTocNav } from "./blog-toc-nav";
import { extractBlogToc } from "./blog-toc.utils";

export function BlogArticle({
  title,
  excerpt,
  paragraphs,
  html,
  author,
  authorSlug,
  date,
  coverUrl,
  coverAlt,
  readingMinutes,
  preview,
  className,
}: {
  title: string;
  excerpt?: string | null;
  paragraphs: string[];
  html?: string;
  author?: string;
  authorSlug?: string;
  date?: string | null;
  coverUrl?: string | null;
  coverAlt?: string | null;
  readingMinutes?: number;
  preview?: boolean;
  className?: string;
}) {
  const preparedHtml = html
    ? preview
      ? html.replace(/(src="\/api\/blog\/media\/[0-9a-f-]{36})"/g, '$1?preview=1"')
      : html
    : undefined;
  const toc = preparedHtml ? extractBlogToc(preparedHtml) : { html: "", items: [] };
  const hasToc = toc.items.length > 0;

  return (
    <Box
      as="article"
      className={cn("mx-auto px-4 py-12 sm:px-6", hasToc ? "max-w-7xl" : "max-w-4xl", className)}
    >
      <Box className={cn(hasToc && "lg:grid lg:grid-cols-[minmax(0,1fr)_280px] lg:gap-12")}>
        <Box className="min-w-0">
          <Typography
            variant="h1"
            weight="bold"
            className="text-4xl leading-tight tracking-tight text-balance lg:text-4xl"
          >
            {title}
          </Typography>
          {excerpt && (
            <Typography variant="lead" as="p" className="mt-5 text-lg leading-relaxed">
              {excerpt}
            </Typography>
          )}
          <Typography variant="muted" as="p" className="my-5">
            {author && authorSlug && !preview ? (
              <Link
                href={ROUTES.MARKETING.BLOG_AUTHOR(authorSlug)}
                className="text-foreground font-medium underline-offset-4 hover:underline"
              >
                {author}
              </Link>
            ) : (
              author
            )}
            {date && (
              <>
                {author ? " · " : ""}
                <time dateTime={date}>
                  {new Date(date).toLocaleDateString("en", {
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                    timeZone: "UTC",
                  })}
                </time>
              </>
            )}
            {readingMinutes ? (
              <span className="bg-muted text-muted-foreground ml-2 inline-flex rounded-full px-2.5 py-1 text-xs font-medium">
                {readingMinutes} min read
              </span>
            ) : null}
          </Typography>
          {coverUrl && (
            <Image
              unoptimized
              src={preview ? `${coverUrl}?preview=1` : coverUrl}
              alt={coverAlt ?? ""}
              width={1200}
              height={675}
              className="aspect-video w-full rounded-2xl object-cover"
            />
          )}

          {hasToc && (
            <details
              open
              className="border-border/80 bg-muted/30 mt-8 rounded-2xl border p-4 lg:hidden"
            >
              <summary className="flex cursor-pointer items-center gap-2 text-sm font-semibold">
                <ListOrderedIcon className="text-muted-foreground size-4" />
                Table of contents
              </summary>
              <nav aria-label="Table of contents" className="mt-3">
                <BlogTocNav items={toc.items} />
              </nav>
            </details>
          )}

          <BlogReadingTools>
            <div className="mt-10 leading-relaxed">
              {preparedHtml ? (
                <RichTextPreview
                  className="[&_.ProseMirror-static]:text-base! [&_.ProseMirror-static]:leading-relaxed! [&_table]:block [&_table]:overflow-x-auto"
                  content={toc.html}
                />
              ) : (
                <div className="space-y-5">
                  {paragraphs?.map((paragraph, index) => (
                    <p key={index}>{paragraph}</p>
                  ))}
                </div>
              )}
            </div>
          </BlogReadingTools>
        </Box>

        {hasToc && (
          <aside className="hidden lg:sticky lg:top-24 lg:z-10 lg:block lg:max-h-[calc(100vh-7rem)] lg:self-start lg:overflow-y-auto">
            <nav
              aria-label="Table of contents"
              className="border-border/80 bg-card/80 rounded-2xl border p-4 backdrop-blur-sm"
            >
              <p className="mb-3 flex items-center gap-2 text-xs font-semibold tracking-wide uppercase">
                <ListOrderedIcon className="text-muted-foreground size-3.5" />
                On this page
              </p>
              <BlogTocNav items={toc.items} />
            </nav>
          </aside>
        )}
      </Box>
    </Box>
  );
}
