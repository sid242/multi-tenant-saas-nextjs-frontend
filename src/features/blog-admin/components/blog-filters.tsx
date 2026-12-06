"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { ControlledInput, ControlledSelect, FormWrapper } from "@/components/molecules/forms";
import { Button } from "@/components/ui/button";

import { getTerms } from "../taxonomy";

const dateFilter = z.union([z.literal(""), z.iso.date()]);
export const filtersSchema = z
  .object({
    search: z.string().trim().max(200),
    status: z.string(),
    author: z.string(),
    category: z.string(),
    tag: z.string(),
    sortBy: z.string(),
    sortOrder: z.string(),
    publishedFrom: dateFilter,
    publishedTo: dateFilter,
  })
  .refine(
    (value) =>
      !value.publishedFrom || !value.publishedTo || value.publishedFrom <= value.publishedTo,
    { message: "End date must follow the start date", path: ["publishedTo"] },
  );
export type BlogFiltersValue = z.infer<typeof filtersSchema>;
export const initialBlogFilters: BlogFiltersValue = {
  search: "",
  status: "all",
  author: "all",
  category: "all",
  tag: "all",
  sortBy: "updated",
  sortOrder: "desc",
  publishedFrom: "",
  publishedTo: "",
};
export function BlogFilters({ onApply }: { onApply: (value: BlogFiltersValue) => void }) {
  const methods = useForm<BlogFiltersValue>({
    resolver: zodResolver(filtersSchema),
    defaultValues: initialBlogFilters,
  });
  const categories = useQuery({
    queryKey: ["blog-admin", "categories"],
    queryFn: ({ signal }) => getTerms("categories", signal),
  });
  const tags = useQuery({
    queryKey: ["blog-admin", "tags"],
    queryFn: ({ signal }) => getTerms("tags", signal),
  });
  const authors = useQuery({
    queryKey: ["blog-admin", "authors"],
    queryFn: ({ signal }) => getTerms("authors", signal),
  });
  return (
    <FormWrapper
      methods={methods}
      onSubmit={onApply}
      className="grid gap-3 rounded-2xl border p-5 sm:grid-cols-2 lg:grid-cols-4"
    >
      <ControlledInput name="search" label="Search title, slug or author" />
      <ControlledSelect
        name="status"
        label="Status"
        returnPrimitiveValue
        options={["all", "draft", "in_review", "scheduled", "published", "archived"].map(
          (value) => ({ value, label: value.replace("_", " ") }),
        )}
      />
      <ControlledSelect
        name="category"
        label="Category"
        returnPrimitiveValue
        options={[
          { value: "all", label: "All categories" },
          ...(categories.data?.map((row) => ({ value: row.slug, label: row.name })) ?? []),
        ]}
      />
      <ControlledSelect
        name="tag"
        label="Tag"
        returnPrimitiveValue
        options={[
          { value: "all", label: "All tags" },
          ...(tags.data?.map((row) => ({ value: row.slug, label: row.name })) ?? []),
        ]}
      />
      <ControlledSelect
        name="author"
        label="Author"
        returnPrimitiveValue
        options={[
          { value: "all", label: "All authors" },
          ...(authors.data?.map((row) => ({ value: row.id, label: row.name })) ?? []),
        ]}
      />
      <ControlledSelect
        name="sortBy"
        label="Sort by"
        returnPrimitiveValue
        options={["updated", "created", "published", "title"].map((value) => ({
          value,
          label: value,
        }))}
      />
      <ControlledSelect
        name="sortOrder"
        label="Sort direction"
        returnPrimitiveValue
        options={[
          { value: "desc", label: "Descending" },
          { value: "asc", label: "Ascending" },
        ]}
      />
      <ControlledInput name="publishedFrom" label="Published from (UTC)" type="date" />
      <ControlledInput name="publishedTo" label="Published through (UTC)" type="date" />
      <Button type="submit" className="self-end">
        Apply filters
      </Button>
    </FormWrapper>
  );
}
