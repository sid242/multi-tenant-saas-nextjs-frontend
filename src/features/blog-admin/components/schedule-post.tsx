"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { ControlledInput, FormWrapper } from "@/components/molecules/forms";
import { Button } from "@/components/ui/button";
import { getErrorMessage } from "@/lib/api/errors";
import { api } from "@/lib/api/http";

import { blogKeys } from "../keys";

const schema = z.object({
  date: z
    .string()
    .min(1)
    .refine((value) => new Date(value).getTime() > Date.now(), "Choose a future date"),
});
export function SchedulePost({ id, version }: { id: string; version: number }) {
  const client = useQueryClient();
  const methods = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { date: "" },
  });
  const mutation = useMutation({
    mutationFn: ({ date }: z.infer<typeof schema>) =>
      api.post(`/platform/blog/posts/${id}/schedule`, {
        version,
        scheduledAt: new Date(date).toISOString(),
      }),
    onSuccess: async () => {
      methods.reset();
      await client.invalidateQueries({ queryKey: blogKeys.all });
    },
  });
  return (
    <details className="mt-4 w-full">
      <summary className="cursor-pointer text-sm font-medium">Schedule publication</summary>
      <FormWrapper
        methods={methods}
        onSubmit={(values) => mutation.mutate(values)}
        className="mt-3 flex flex-wrap items-end gap-3"
      >
        <ControlledInput
          name="date"
          type="datetime-local"
          label="Publish at (your local time)"
          disabled={mutation.isPending}
        />
        <Button type="submit" disabled={mutation.isPending}>
          Schedule
        </Button>
        {mutation.isError && <p role="alert">{getErrorMessage(mutation.error)}</p>}
      </FormWrapper>
    </details>
  );
}
