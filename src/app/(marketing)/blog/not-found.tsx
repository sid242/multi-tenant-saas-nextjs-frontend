import Link from "next/link";

import { ROUTES } from "@/config/routes";

export default function ArticleNotFound() {
  return (
    <div className="mx-auto max-w-3xl space-y-5 px-4 py-20">
      <h1 className="text-3xl font-bold">Article not found</h1>
      <p className="text-muted-foreground">This article or archive is unavailable.</p>
      <Link className="text-primary underline" href={ROUTES.MARKETING.BLOG}>
        Browse published articles
      </Link>
    </div>
  );
}
