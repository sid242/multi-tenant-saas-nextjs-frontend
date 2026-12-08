"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";

export function BlogReadingTools({
  children,
  showTocDropdown = false,
}: {
  children: ReactNode;
  showTocDropdown?: boolean;
}) {
  const content = useRef<HTMLDivElement>(null);
  const [reading, setReading] = useState({
    progress: 0,
    headings: [] as { id: string; label: string }[],
  });

  useEffect(() => {
    const element = content.current;
    if (!element) return;
    const headings = Array.from(element.querySelectorAll("h2, h3")).map((heading, index) => {
      if (!heading.id) {
        heading.id = `article-section-${index + 1}`;
      }
      return { id: heading.id, label: heading.textContent ?? "Section" };
    });
    const update = () => {
      const rect = element.getBoundingClientRect();
      const distance = Math.max(1, rect.height - window.innerHeight);
      const progress = Math.round(Math.min(1, Math.max(0, -rect.top / distance)) * 100);
      setReading({ headings, progress });
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [children]);

  return (
    <>
      <div className="bg-background/95 sticky top-16 z-10 space-y-2 border-b py-3 backdrop-blur-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {showTocDropdown && reading.headings?.length > 0 ? (
            <details className="relative">
              <summary className="cursor-pointer text-sm font-medium">On this page</summary>
              <nav
                aria-label="Article sections"
                className="bg-popover absolute top-full z-20 mt-2 max-h-80 w-64 overflow-y-auto rounded-xl border p-3 shadow-md"
              >
                {reading.headings?.map((heading) => (
                  <a
                    key={heading.id}
                    href={`#${heading.id}`}
                    className="hover:text-primary block py-2 text-sm"
                  >
                    {heading.label}
                  </a>
                ))}
              </nav>
            </details>
          ) : (
            <span className="text-muted-foreground text-xs font-medium tabular-nums">
              {reading.progress}% read
            </span>
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(window.location.href);
                toast.success("Article link copied");
              } catch {
                toast.error("Could not copy the link. Copy it from your address bar.");
              }
            }}
          >
            Copy link
          </Button>
        </div>
        <progress
          aria-label="Reading progress"
          max={100}
          value={reading.progress}
          className="accent-primary h-1 w-full"
        />
      </div>
      <div
        ref={content}
        className="[&_h2]:scroll-mt-38 [&_h3]:scroll-mt-38 [&_h4]:scroll-mt-38"
      >
        {children}
      </div>
    </>
  );
}
