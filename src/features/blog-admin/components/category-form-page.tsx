"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { ErrorState } from "@/components/molecules/error-state";
import {
  ControlledInput,
  ControlledSwitch,
  ControlledTextarea,
  FormWrapper,
} from "@/components/molecules/forms";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Typography } from "@/components/ui/typography";
import { PLATFORM_PERMISSION_KEYS } from "@/config/permissions";
import { ROUTES } from "@/config/routes";
import { PlatformPermissionGate } from "@/features/platform";
import { getErrorMessage } from "@/lib/api/errors";
import { api } from "@/lib/api/http";

import { suggestPostSlug } from "../slug.utils";
import { getTerms, termFormSchema } from "../taxonomy";

const schema = termFormSchema.extend({
  seoTitle: z.string().max(200),
  metaDescription: z.string().max(320),
  displayOrder: z.string().regex(/^\d{1,6}$/),
});

export function CategoryFormPage({ id }: { id?: string }) {
  return (
    <PlatformPermissionGate permission={PLATFORM_PERMISSION_KEYS.BLOG_TAXONOMY}>
      <CategoryForm id={id} />
    </PlatformPermissionGate>
  );
}

function CategoryForm({ id }: { id?: string }) {
  const router = useRouter();
  const client = useQueryClient();
  const query = useQuery({
    queryKey: ["blog-admin", "category-form", id],
    enabled: !!id,
    queryFn: async ({ signal }) => {
      const rows = await getTerms("categories", signal);
      const row = rows.find((item) => item.id === id);
      if (!row) throw new Error("Category not found");
      return row;
    },
  });
  const methods = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: "",
      slug: "",
      description: "",
      isActive: true,
      seoTitle: "",
      metaDescription: "",
      displayOrder: "0",
    },
  });
  useEffect(() => {
    if (query.data) {
      const row = query.data;
      methods.reset({
        ...row,
        description: row.description ?? "",
        seoTitle: row.seoTitle ?? "",
        metaDescription: row.metaDescription ?? "",
        displayOrder: String(row.displayOrder ?? 0),
      });
    }
  }, [query.data, methods]);

  const mutation = useMutation({
    mutationFn: (values: z.infer<typeof schema>) => {
      const body = { ...values, displayOrder: Number(values.displayOrder) };
      return id
        ? api.patch(`/platform/blog/categories/${id}`, body)
        : api.post("/platform/blog/categories", body);
    },
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: ["blog-admin"] });
      toast.success(id ? "Category updated." : "Category created.");
      router.replace(ROUTES.PLATFORM.BLOG_TAXONOMY);
    },
  });

  if (id && query.isPending) {
    return (
      <div role="status" aria-label="Loading category" className="mx-auto max-w-3xl space-y-6">
        <Skeleton className="h-9 w-36 rounded-lg" />
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    );
  }
  if (query.isError) {
    return (
      <ErrorState message={getErrorMessage(query.error)} onRetry={() => void query.refetch()} />
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Button asChild variant="ghost" size="sm" className="-ml-2">
        <Link href={ROUTES.PLATFORM.BLOG_TAXONOMY}>
          <ArrowLeft aria-hidden="true" className="size-4" />
          Back to taxonomy
        </Link>
      </Button>
      <Typography variant="h1" weight="bold" className="text-2xl">
        {id ? "Edit category" : "Create category"}
      </Typography>
      <FormWrapper
        methods={methods}
        onSubmit={(value) => mutation.mutate(value)}
        className="space-y-5"
      >
        <fieldset
          disabled={mutation.isPending}
          className="bg-card border-border/80 grid gap-4 rounded-2xl border p-6 shadow-xs"
        >
          <legend className="px-2 text-sm font-semibold">Category</legend>
          <ControlledInput
            name="name"
            label="Name"
            required
            handleChange={(event) => {
              if (!id && !methods.getFieldState("slug").isDirty) {
                methods.setValue("slug", suggestPostSlug(event?.target?.value ?? ""), {
                  shouldValidate: false,
                });
              }
            }}
          />
          <ControlledInput name="slug" label="URL slug" required />
          <ControlledTextarea name="description" label="Description" />
          <ControlledInput name="displayOrder" label="Display order" inputMode="numeric" />
          <ControlledSwitch name="isActive" label="Active" />
        </fieldset>
        <fieldset
          disabled={mutation.isPending}
          className="bg-card border-border/80 grid gap-4 rounded-2xl border p-6 shadow-xs"
        >
          <legend className="px-2 text-sm font-semibold">Search metadata</legend>
          <ControlledInput name="seoTitle" label="SEO title" />
          <ControlledTextarea name="metaDescription" label="Meta description" />
        </fieldset>
        {mutation.isError && (
          <Alert variant="destructive">
            <AlertDescription>{getErrorMessage(mutation.error)}</AlertDescription>
          </Alert>
        )}
        <div className="flex flex-col-reverse gap-3 sm:flex-row">
          <Button asChild variant="outline" className="w-full sm:w-auto">
            <Link href={ROUTES.PLATFORM.BLOG_TAXONOMY}>Cancel</Link>
          </Button>
          <Button type="submit" disabled={mutation.isPending} className="w-full sm:w-auto">
            {mutation.isPending ? "Saving…" : "Save"}
          </Button>
        </div>
      </FormWrapper>
    </div>
  );
}
