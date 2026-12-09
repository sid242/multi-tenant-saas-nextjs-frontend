import Link from "next/link";

import { SectionWrapper } from "@/components/molecules/section-wrapper";
import { Box } from "@/components/ui/box";
import { Typography } from "@/components/ui/typography";
import { ROUTES } from "@/config/routes";
import { BlogCards, getPublicPosts } from "@/features/blog";

export async function LatestInsights() {
  let posts;
  try {
    posts = await getPublicPosts(1, 6);
  } catch {
    return null;
  }
  if (!posts.length) return null;
  return (
    <SectionWrapper wrapperClassName="px-4 sm:px-6" containerClassName="py-20">
      <Box className="flex flex-wrap items-end justify-between gap-4">
        <Box>
          <Typography
            variant="small"
            weight="semibold"
            color="primary"
            as="p"
            className="leading-normal uppercase"
          >
            Insights
          </Typography>
          <Typography
            variant="h2"
            weight="bold"
            className="mt-3 text-3xl tracking-tight lg:text-3xl"
          >
            Latest articles
          </Typography>
        </Box>
        <Link
          href={ROUTES.MARKETING.BLOG}
          className="text-primary text-sm underline underline-offset-4"
        >
          View all articles
        </Link>
      </Box>
      <BlogCards posts={posts} />
    </SectionWrapper>
  );
}
