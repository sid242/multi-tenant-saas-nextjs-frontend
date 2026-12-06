"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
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
      onSubmit={(input) =>
        router.push(`${ROUTES.MARKETING.BLOG}?${new URLSearchParams({ search: input.search })}`)
      }
      className="my-6 flex flex-wrap items-end gap-3"
    >
      <ControlledInput name="search" label="Search articles" type="search" />
      <Button type="submit">Search</Button>
    </FormWrapper>
  );
}
