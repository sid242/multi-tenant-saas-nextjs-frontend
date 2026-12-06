"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import {
  ControlledInput,
  ControlledSwitch,
  ControlledTextarea,
  FormWrapper,
} from "@/components/molecules/forms";
import { Button } from "@/components/ui/button";
import { PLATFORM_PERMISSION_KEYS } from "@/config/permissions";
import { ROUTES } from "@/config/routes";
import { PlatformPermissionGate } from "@/features/platform";
import { getErrorMessage } from "@/lib/api/errors";
import { api } from "@/lib/api/http";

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
      const row = rows.find((row) => row.id === id);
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
      router.replace(ROUTES.PLATFORM.BLOG_TAXONOMY);
    },
  });
  if (id && query.isPending) return <p role="status">Loading category…</p>;
  if (query.isError) return <p role="alert">{getErrorMessage(query.error)}</p>;
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Button asChild variant="ghost">
        <Link href={ROUTES.PLATFORM.BLOG_TAXONOMY}>
          <ArrowLeft />
          Back to taxonomy
        </Link>
      </Button>
      <h1 className="text-2xl font-bold">{id ? "Edit category" : "Create category"}</h1>
      <FormWrapper
        methods={methods}
        onSubmit={(value) => mutation.mutate(value)}
        className="space-y-5"
      >
        <fieldset
          disabled={mutation.isPending}
          className="bg-card grid gap-4 rounded-2xl border p-6"
        >
          <legend>Category</legend>
          <ControlledInput name="name" label="Name" />
          <ControlledInput name="slug" label="URL slug" />
          <ControlledTextarea name="description" label="Description" />
          <ControlledInput name="displayOrder" label="Display order" inputMode="numeric" />
          <ControlledSwitch name="isActive" label="Active" />
        </fieldset>
        <fieldset
          disabled={mutation.isPending}
          className="bg-card grid gap-4 rounded-2xl border p-6"
        >
          <legend>Search metadata</legend>
          <ControlledInput name="seoTitle" label="SEO title" />
          <ControlledTextarea name="metaDescription" label="Meta description" />
        </fieldset>
        {mutation.isError && <p role="alert">{getErrorMessage(mutation.error)}</p>}
        <div className="flex gap-3">
          <Button type="submit" disabled={mutation.isPending}>
            Save
          </Button>
          <Button asChild variant="outline">
            <Link href={ROUTES.PLATFORM.BLOG_TAXONOMY}>Cancel</Link>
          </Button>
        </div>
      </FormWrapper>
    </div>
  );
}
