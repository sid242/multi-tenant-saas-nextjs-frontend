export interface BlogTocItem {
  id: string;
  text: string;
  level: 2 | 3 | 4;
}

function slugifyHeading(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

function stripHtmlTags(raw: string): string {
  return raw
    .replace(/<[^>]*>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Extracts h2-h4 headings for a Table of Contents and injects unique anchor IDs into the HTML.
 */
export function extractBlogToc(html: string): { html: string; items: BlogTocItem[] } {
  if (!html) return { html: "", items: [] };

  const items: BlogTocItem[] = [];
  const usedIds = new Map<string, number>();

  const updatedHtml = html.replace(
    /<h([2-4])([^>]*)>([\s\S]*?)<\/h\1>/gi,
    (fullMatch, levelStr: string, attrs: string, innerHtml: string) => {
      const text = stripHtmlTags(innerHtml);
      if (!text) return fullMatch;

      const existingIdMatch = attrs.match(/\sid=["']([^"']+)["']/i);
      const baseSlug = existingIdMatch?.[1] || slugifyHeading(text) || `section-${items.length + 1}`;
      const seenCount = usedIds.get(baseSlug) ?? 0;
      usedIds.set(baseSlug, seenCount + 1);
      const id = seenCount === 0 ? baseSlug : `${baseSlug}-${seenCount + 1}`;

      items.push({
        id,
        text,
        level: Number(levelStr) as 2 | 3 | 4,
      });

      const cleanedAttrs = attrs.replace(/\sid=["'][^"']*["']/gi, "");
      return `<h${levelStr}${cleanedAttrs} id="${id}">${innerHtml}</h${levelStr}>`;
    },
  );

  return { html: updatedHtml, items };
}
