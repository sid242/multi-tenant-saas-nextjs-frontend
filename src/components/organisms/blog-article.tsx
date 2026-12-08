import Image from "next/image";
import { ListOrderedIcon } from "lucide-react";

import { RichTextPreview } from "@/components/organisms/rich-text-editor";
import { cn } from "@/lib/utils";

import { BlogReadingTools } from "./blog-reading-tools";
import { extractBlogToc, type BlogTocItem } from "./blog-toc.utils";

function TableOfContentsList({ items }: { items: BlogTocItem[] }) {
  return (
    <ul className="space-y-1.5 text-sm">
      {items.map((item) => (
        <li
          key={item.id}
          className={cn(
            item.level === 3 && "pl-3",
            item.level === 4 && "pl-6",
          )}
        >
          <a
            href={`#${item.id}`}
            className="text-muted-foreground hover:text-foreground block py-0.5 leading-snug transition-colors"
          >
            {item.text}
          </a>
        </li>
      ))}
    </ul>
  );
}

export function BlogArticle({
  title,
  excerpt,
  paragraphs,
  html,
  author,
  date,
  coverUrl,
  coverAlt,
  readingMinutes,
  preview,
}: {
  title: string;
  excerpt?: string | null;
  paragraphs: string[];
  html?: string;
  author?: string;
  date?: string | null;
  coverUrl?: string | null;
  coverAlt?: string | null;
  readingMinutes?: number;
  preview?: boolean;
}) {
  const preparedHtml = html
    ? preview
      ? html.replace(/(src="\/api\/blog\/media\/[0-9a-f-]{36})"/g, '$1?preview=1"')
      : html
    : undefined;
  const toc = preparedHtml ? extractBlogToc(preparedHtml) : { html: "", items: [] };
  const hasToc = toc.items.length > 0;

  return (
    <article className={cn("mx-auto px-4 py-12 sm:px-6", hasToc ? "max-w-5xl" : "max-w-3xl")}>
      <div className={cn(hasToc && "lg:grid lg:grid-cols-[minmax(0,1fr)_240px] lg:gap-12")}>
        <div className="min-w-0">
          <h1 className="text-4xl font-bold tracking-tight text-balance">{title}</h1>
          {excerpt && (
            <p className="text-muted-foreground mt-5 text-lg leading-relaxed">{excerpt}</p>
          )}
          <p className="text-muted-foreground my-5 text-sm">
            {author}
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
          </p>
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
                <TableOfContentsList items={toc.items} />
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
        </div>

        {hasToc && (
          <aside className="hidden lg:block">
            <nav
              aria-label="Table of contents"
              className="border-border/80 bg-card/60 sticky top-24 rounded-2xl border p-4"
            >
              <p className="mb-3 flex items-center gap-2 text-xs font-semibold tracking-wide uppercase">
                <ListOrderedIcon className="text-muted-foreground size-3.5" />
                On this page
              </p>
              <TableOfContentsList items={toc.items} />
            </nav>
          </aside>
        )}
      </div>
    </article>
  );
}
