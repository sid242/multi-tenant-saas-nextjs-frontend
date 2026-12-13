import DOMPurify from "dompurify";

const FORBIDDEN_CONTAINER_TAGS =
  /<\s*(script|style|iframe|frame|object|embed|form|noscript)\b[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi;
const FORBIDDEN_SINGLE_TAGS =
  /<\s*\/?\s*(script|style|iframe|frame|object|embed|form|input|button|base|link|meta)\b[^>]*\/?>/gi;
const EVENT_HANDLER_ATTRS = /\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi;
const DATA_ATTRS = /\s+data-[a-z0-9_-]+\s*(?:=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?/gi;
const UNSAFE_URI_ATTRS =
  /\s+(href|src|xlink:href|action|formaction)\s*=\s*(?:"\s*(?:javascript|vbscript|data):[^"]*"|'\s*(?:javascript|vbscript|data):[^']*'|(?:javascript|vbscript|data):[^\s>]+)/gi;

/**
 * Lightweight, jsdom-free server fallback sanitizer for SSR and Node test environments.
 * Browser rendering always uses full DOMPurify against the real DOM.
 */
function sanitizeHtmlServerFallback(html: string): string {
  let out = html;
  let prev: string;
  do {
    prev = out;
    out = out
      .replace(FORBIDDEN_CONTAINER_TAGS, "")
      .replace(FORBIDDEN_SINGLE_TAGS, "")
      .replace(EVENT_HANDLER_ATTRS, "")
      .replace(DATA_ATTRS, "")
      .replace(UNSAFE_URI_ATTRS, "");
  } while (out !== prev);
  return out;
}

/**
 * Strips active script tags, executable event handlers, iframes, forms, and embed elements
 * from user-supplied email template HTML to prevent Stored XSS attacks in preview contexts.
 *
 * Note on <style> tags: <style> elements remain explicitly forbidden because email previews
 * in device-preview.tsx and version-history-drawer.tsx are currently rendered in-DOM via
 * dangerouslySetInnerHTML without iframe/Shadow DOM boundary isolation. Allowing arbitrary
 * <style> blocks would permit CSS injection that bleeds into the host application DOM
 * (e.g. defacing UI, hiding navigation, or clickjacking). Inline style="..." attributes on
 * safe elements are preserved. If full <style> tag preview is needed in the future,
 * the preview components should be refactored to an isolated <iframe srcDoc={...}>.
 */
export function sanitizeEmailHtml(html: string | null | undefined): string {
  if (!html) return "";
  if (typeof window === "undefined") {
    return sanitizeHtmlServerFallback(html);
  }

  return DOMPurify.sanitize(html, {
    FORBID_TAGS: [
      "script",
      "style",
      "iframe",
      "frame",
      "object",
      "embed",
      "form",
      "input",
      "button",
      "base",
      "link",
      "meta",
    ],
    ALLOW_DATA_ATTR: false,
  });
}
