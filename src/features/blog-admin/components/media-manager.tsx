"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, CopyIcon, ImageIcon, ImagePlusIcon } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { EmptyState } from "@/components/molecules/empty-state";
import { ControlledInput, FormWrapper } from "@/components/molecules/forms";
import { FormFileInput, isSupportedBlogImage } from "@/components/molecules/forms/file-input";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { Typography } from "@/components/ui/typography";
import { PLATFORM_PERMISSION_KEYS } from "@/config/permissions";
import { ROUTES } from "@/config/routes";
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
  const [drawerOpen, setDrawerOpen] = useState(false);
  const client = useQueryClient();
  const query = useQuery({
    queryKey: ["blog-admin", "media", pagination.page],
    queryFn: ({ signal }) => getMedia(signal, pagination.page),
  });
  const methods = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { alt: "" },
  });

  const closeDrawer = () => {
    setDrawerOpen(false);
    methods.reset({ alt: "" });
  };

  const mutation = useMutation({
    mutationFn: ({ file, alt }: z.infer<typeof schema>) => uploadMedia(file, alt),
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: ["blog-admin", "media"] });
      closeDrawer();
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <Button asChild variant="ghost" size="sm">
          <Link href={ROUTES.PLATFORM.BLOG}>
            <ArrowLeft aria-hidden="true" className="size-4" /> Back to blog
          </Link>
        </Button>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Typography variant="h1" weight="bold" className="text-2xl">
            Blog media
          </Typography>
          <Typography variant="muted" as="p" className="text-sm">
            Upload and manage verified images for articles and author avatars.
          </Typography>
        </div>
        <Button type="button" onClick={() => setDrawerOpen(true)} className="gap-1.5">
          <ImagePlusIcon className="size-4" />
          Upload image
        </Button>
      </div>

      {query.isPending ? (
        <div
          role="status"
          aria-label="Loading media"
          className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
        >
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="space-y-3 rounded-xl border p-4">
              <Skeleton className="aspect-video w-full rounded-lg" />
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-3 w-full" />
              <Skeleton className="h-8 w-24 rounded-md" />
            </div>
          ))}
        </div>
      ) : query.isError ? (
        <p role="alert">{getErrorMessage(query.error)}</p>
      ) : (query.data ?? []).length === 0 ? (
        <EmptyState
          icon={<ImageIcon />}
          title="No media uploaded yet"
          description="Upload PNG or JPEG images to use in blog posts and author avatars."
          action={
            <Button type="button" size="sm" onClick={() => setDrawerOpen(true)}>
              Upload first image
            </Button>
          }
        />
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
                size="sm"
                className="gap-1.5"
                onClick={() => {
                  void navigator.clipboard.writeText(`/api/blog/media/${media.id}`);
                  toast.success("Image URL copied to clipboard");
                }}
              >
                <CopyIcon aria-hidden="true" className="size-3.5" />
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

      <Sheet
        open={drawerOpen}
        onOpenChange={(open) => {
          if (!open) closeDrawer();
          else setDrawerOpen(true);
        }}
      >
        <SheetContent side="right" className="w-full overflow-y-auto p-6 sm:max-w-lg">
          <SheetHeader className="p-0">
            <SheetTitle>Upload blog image</SheetTitle>
            <SheetDescription>
              PNG or JPEG, up to 5 MB. Uploaded images are verified before use.
            </SheetDescription>
          </SheetHeader>
          <FormWrapper
            methods={methods}
            onSubmit={(input) => mutation.mutate(input)}
            className="mt-4 space-y-4"
          >
            <FormFileInput name="file" label="Image file" disabled={mutation.isPending} />
            <ControlledInput
              name="alt"
              label="Image description (alt text)"
              disabled={mutation.isPending}
            />
            {mutation.isError && (
              <p role="alert" className="text-destructive text-sm">
                {getErrorMessage(mutation.error)}
              </p>
            )}
            <div className="flex gap-2 pt-2">
              <Button disabled={mutation.isPending} type="submit">
                {mutation.isPending ? "Uploading…" : "Upload image"}
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={mutation.isPending}
                onClick={closeDrawer}
              >
                Cancel
              </Button>
            </div>
          </FormWrapper>
        </SheetContent>
      </Sheet>
    </div>
  );
}
