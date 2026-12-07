import Image from "next/image";

import { RichTextPreview } from "@/components/organisms/rich-text-editor";

import { BlogReadingTools } from "./blog-reading-tools";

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
  return (
    <article className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <h1 className="text-4xl font-bold tracking-tight text-balance">{title}</h1>
      {excerpt && <p className="text-muted-foreground mt-5 text-lg leading-relaxed">{excerpt}</p>}
      <p className="text-muted-foreground my-5 text-sm">
        {author}
        {date && (
          <>
            {" "}
            ·{" "}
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
        {readingMinutes && (
          <span className="bg-muted text-muted-foreground ml-2 inline-flex rounded-full px-2.5 py-1 text-xs font-medium">
            {readingMinutes} min read
          </span>
        )}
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
      <BlogReadingTools>
        <div className="mt-10 space-y-5 leading-relaxed">
          {html ? (
            <RichTextPreview
              className="[&_.ProseMirror-static]:min-h-0! [&_.ProseMirror-static]:border-0! [&_.ProseMirror-static]:p-0! [&_.ProseMirror-static]:text-base! [&_.ProseMirror-static]:leading-relaxed! [&_table]:block [&_table]:overflow-x-auto"
              content={
                preview
                  ? html.replace(/(src="\/api\/blog\/media\/[0-9a-f-]{36})"/g, '$1?preview=1"')
                  : html
              }
            />
          ) : (
            paragraphs?.map((paragraph, index) => <p key={index}>{paragraph}</p>)
          )}
        </div>
      </BlogReadingTools>
    </article>
  );
}
