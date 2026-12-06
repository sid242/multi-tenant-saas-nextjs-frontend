"use client";

import { Button } from "@/components/ui/button";

export default function BlogError({ reset }: { reset: () => void }) {
  return (
    <div role="alert" className="mx-auto max-w-3xl space-y-5 px-4 py-20">
      <h1 className="text-2xl font-bold">Articles are temporarily unavailable</h1>
      <p className="text-muted-foreground">Please try again in a moment.</p>
      <Button onClick={reset}>Try again</Button>
    </div>
  );
}
