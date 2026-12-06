"use client";

import { useState } from "react";
import Image from "next/image";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { ControlledInput, FormWrapper } from "@/components/molecules/forms";
import { FormFileInput, isSupportedBlogImage } from "@/components/molecules/forms/file-input";
import { Button } from "@/components/ui/button";
import { PLATFORM_PERMISSION_KEYS } from "@/config/permissions";
import { PlatformPermissionGate } from "@/features/platform";
import { getErrorMessage } from "@/lib/api/errors";

import { getMedia, uploadMedia } from "../media";

const schema = z.object({
  file: z.custom<File>(
    (file) => file instanceof File && isSupportedBlogImage(file),
    "Choose a PNG or JPEG up to 5 MB",
  ),
  alt: z.string().trim().min(1).max(300),
});
export function MediaManager() {
  return (
    <PlatformPermissionGate permission={PLATFORM_PERMISSION_KEYS.BLOG_MEDIA}>
      <MediaContent />
    </PlatformPermissionGate>
  );
}
function MediaContent() {
  const [pagination, setPagination] = useState({ page: 1 });
  const client = useQueryClient();
  const query = useQuery({
    queryKey: ["blog-admin", "media", pagination.page],
    queryFn: ({ signal }) => getMedia(signal, pagination.page),
  });
  const methods = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { alt: "" },
  });
  const mutation = useMutation({
    mutationFn: ({ file, alt }: z.infer<typeof schema>) => uploadMedia(file, alt),
    onSuccess: async () => {
      methods.reset();
      await client.invalidateQueries({ queryKey: ["blog-admin", "media"] });
    },
  });
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Blog media</h1>
      <FormWrapper
        methods={methods}
        onSubmit={(input) => mutation.mutate(input)}
        className="grid max-w-xl gap-4 rounded-2xl border p-6"
      >
        <FormFileInput name="file" label="Image file" disabled={mutation.isPending} />
        <ControlledInput
          name="alt"
          label="Image description (alt text)"
          disabled={mutation.isPending}
        />
        <p className="text-muted-foreground text-sm">
          PNG or JPEG, up to 5 MB. Uploaded images are verified before use.
        </p>
        <Button disabled={mutation.isPending} type="submit">
          {mutation.isPending ? "Uploading…" : "Upload image"}
        </Button>
        {mutation.isError && <p role="alert">{getErrorMessage(mutation.error)}</p>}
      </FormWrapper>
      {query.isPending ? (
        <p role="status">Loading media…</p>
      ) : query.isError ? (
        <p role="alert">{getErrorMessage(query.error)}</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {query.data?.map((media) => (
            <article key={media.id} className="space-y-2 rounded-xl border p-4">
              <Image
                unoptimized
                src={`/api/blog/media/${media.id}?preview=1`}
                alt={media.alt}
                width={media.width ?? 400}
                height={media.height ?? 300}
                className="aspect-video w-full rounded-lg object-contain"
              />
              <p className="text-sm font-medium">{media.filename}</p>
              <p className="text-muted-foreground text-xs break-all">/api/blog/media/{media.id}</p>
              <Button
                variant="outline"
                onClick={() => navigator.clipboard.writeText(`/api/blog/media/${media.id}`)}
              >
                Copy image URL
              </Button>
            </article>
          ))}
        </div>
      )}
      <nav aria-label="Media pages" className="flex gap-3">
        <Button
          variant="outline"
          disabled={pagination.page === 1 || query.isFetching}
          onClick={() => setPagination((p) => ({ page: p.page - 1 }))}
        >
          Previous
        </Button>
        <span>Page {pagination.page}</span>
        <Button
          variant="outline"
          disabled={(query.data?.length ?? 0) < 50 || query.isFetching}
          onClick={() => setPagination((p) => ({ page: p.page + 1 }))}
        >
          Next
        </Button>
      </nav>
    </div>
  );
}
