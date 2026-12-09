import Link from "next/link";

import { SectionWrapper } from "@/components/molecules/section-wrapper";
import { Typography } from "@/components/ui/typography";
import { ROUTES } from "@/config/routes";

export default function ArticleNotFound() {
  return (
    <SectionWrapper wrapperClassName="px-4 sm:px-6" containerClassName="max-w-3xl space-y-5 py-20">
      <Typography variant="h1" weight="bold" className="text-3xl lg:text-3xl">
        Article not found
      </Typography>
      <Typography variant="p" color="muted">
        This article or archive is unavailable.
      </Typography>
      <Link className="text-primary underline" href={ROUTES.MARKETING.BLOG}>
        Browse published articles
      </Link>
    </SectionWrapper>
  );
}
