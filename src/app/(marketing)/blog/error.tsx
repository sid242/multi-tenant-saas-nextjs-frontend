"use client";

import { SectionWrapper } from "@/components/molecules/section-wrapper";
import { Button } from "@/components/ui/button";
import { Typography } from "@/components/ui/typography";

export default function BlogError({ reset }: { reset: () => void }) {
  return (
    <SectionWrapper
      role="alert"
      wrapperClassName="px-4 sm:px-6"
      containerClassName="max-w-3xl space-y-5 py-20"
    >
      <Typography variant="h1" weight="bold">
        Articles are temporarily unavailable
      </Typography>
      <Typography variant="p" color="muted">
        Please try again in a moment.
      </Typography>
      <Button onClick={reset}>Try again</Button>
    </SectionWrapper>
  );
}
