"use client";

import { useEffect, useState } from "react";

import { cn } from "@/lib/utils";

import type { BlogTocItem } from "./blog-toc.utils";

export function BlogTocNav({ items }: { items: BlogTocItem[] }) {
  const [activeId, setActiveId] = useState<string | null>(() => items[0]?.id ?? null);

  useEffect(() => {
    if (!items.length) return;

    const updateActiveHeading = () => {
      const threshold = 176;
      let current = items[0]?.id ?? null;

      for (const item of items) {
        const element = document.getElementById(item.id);
        if (!element) continue;
        if (element.getBoundingClientRect().top <= threshold) {
          current = item.id;
        } else {
          break;
        }
      }

      const atBottom =
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 24;
      if (atBottom && items.length > 0) {
        current = items[items.length - 1]?.id ?? current;
      }

      setActiveId(current);
    };

    updateActiveHeading();
    window.addEventListener("scroll", updateActiveHeading, { passive: true });
    window.addEventListener("resize", updateActiveHeading);
    return () => {
      window.removeEventListener("scroll", updateActiveHeading);
      window.removeEventListener("resize", updateActiveHeading);
    };
  }, [items]);

  const handleSelect = (event: React.MouseEvent<HTMLAnchorElement>, id: string) => {
    const target = document.getElementById(id);
    if (!target) return;
    event.preventDefault();
    setActiveId(id);
    target.scrollIntoView({ behavior: "smooth", block: "start" });
    if (window.location.hash !== `#${id}`) {
      window.history.replaceState(null, "", `#${id}`);
    }
  };

  return (
    <ul className="border-border/60 space-y-1 border-l text-sm">
      {items.map((item) => {
        const isActive = activeId === item.id;
        return (
          <li
            key={item.id}
            className={cn(
              "-ml-px border-l-2 transition-colors",
              isActive ? "border-primary" : "border-transparent",
              item.level === 2 && "pl-3",
              item.level === 3 && "pl-6",
              item.level === 4 && "pl-9",
            )}
          >
            <a
              href={`#${item.id}`}
              aria-current={isActive ? "location" : undefined}
              onClick={(event) => handleSelect(event, item.id)}
              className={cn(
                "block py-1 leading-snug transition-colors",
                isActive
                  ? "text-primary font-medium"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {item.text}
            </a>
          </li>
        );
      })}
    </ul>
  );
}
