"use client";

import { cn } from "@/lib/utils";

import type { BlogTocItem } from "./blog-toc.utils";

export function BlogTocNav({ items }: { items: BlogTocItem[] }) {
  const handleSelect = (event: React.MouseEvent<HTMLAnchorElement>, id: string) => {
    const target = document.getElementById(id);
    if (!target) return;
    event.preventDefault();
    target.scrollIntoView({ behavior: "smooth", block: "start" });
    if (window.location.hash !== `#${id}`) {
      window.history.replaceState(null, "", `#${id}`);
    }
  };

  return (
    <ul className="space-y-1.5 text-sm">
      {items.map((item) => (
        <li
          key={item.id}
          className={cn(item.level === 3 && "pl-3", item.level === 4 && "pl-6")}
        >
          <a
            href={`#${item.id}`}
            onClick={(event) => handleSelect(event, item.id)}
            className="text-muted-foreground hover:text-foreground block py-0.5 leading-snug transition-colors"
          >
            {item.text}
          </a>
        </li>
      ))}
    </ul>
  );
}
