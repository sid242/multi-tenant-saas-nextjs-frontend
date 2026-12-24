"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { SearchIcon, XIcon } from "lucide-react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { ControlledInput, FormWrapper } from "@/components/molecules/forms";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/config/routes";

const schema = z.object({ search: z.string().trim().max(200) });

export function BlogSearch({ search }: { search: string }) {
  const router = useRouter();
  const methods = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { search },
  });
  useEffect(() => methods.reset({ search }), [search, methods]);

  return (
    <FormWrapper
      methods={methods}
      onSubmit={(input) => {
        const trimmed = input.search.trim();
        router.push(
          trimmed
            ? `${ROUTES.MARKETING.BLOG}?${new URLSearchParams({ search: trimmed })}`
            : ROUTES.MARKETING.BLOG,
        );
      }}
      className="flex w-full max-w-xl flex-col gap-2.5 sm:flex-row sm:items-center"
    >
      <div className="relative flex-1">
        <ControlledInput
          name="search"
          aria-label="Search articles"
          type="search"
          placeholder="Search architecture notes, release updates, or guides…"
          prefix={<SearchIcon className="text-muted-foreground size-4" />}
          className="bg-card h-10 rounded-xl"
        />
      </div>
      <div className="flex items-center gap-2">
        <Button type="submit" size="default" className="h-10 flex-1 rounded-xl sm:flex-initial">
          Search
        </Button>
        {search && (
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Clear search"
            onClick={() => router.push(ROUTES.MARKETING.BLOG)}
            className="h-10 w-10 shrink-0 rounded-xl"
          >
            <XIcon className="size-4" />
          </Button>
        )}
      </div>
    </FormWrapper>
  );
}
