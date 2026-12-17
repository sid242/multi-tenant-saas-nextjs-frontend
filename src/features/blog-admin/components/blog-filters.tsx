"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { FilterBar } from "@/components/molecules/filter-bar";
import {
  ControlledDatePicker,
  ControlledInput,
  ControlledSelect,
  FormWrapper,
} from "@/components/molecules/forms";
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
  const values = methods.watch();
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

  const handleReset = () => {
    methods.reset(initialBlogFilters);
    onApply(initialBlogFilters);
  };

  return (
    <FormWrapper methods={methods} onSubmit={onApply}>
      <FilterBar
        label="Filter blog posts"
        onResetFilters={handleReset}
        filters={[
          {
            id: "search",
            label: "Search",
            priority: "always",
            active: Boolean(values.search),
            render: (
              <ControlledInput
                name="search"
                aria-label="Search title, slug or author"
                placeholder="Search title, slug or author…"
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    void methods.handleSubmit(onApply)();
                  }
                }}
              />
            ),
          },
          {
            id: "status",
            label: "Status",
            priority: "primary",
            active: values.status !== "all",
            render: (
              <div className="md:w-36">
                <ControlledSelect
                  name="status"
                  aria-label="Status"
                  returnPrimitiveValue
                  options={["all", "draft", "in_review", "scheduled", "published", "archived"].map(
                    (value) => ({
                      value,
                      label: value === "all" ? "All statuses" : value.replace("_", " "),
                    }),
                  )}
                />
              </div>
            ),
          },
          {
            id: "category",
            label: "Category",
            priority: "primary",
            active: values.category !== "all",
            render: (
              <div className="md:w-44">
                <ControlledSelect
                  name="category"
                  aria-label="Category"
                  returnPrimitiveValue
                  options={[
                    { value: "all", label: "All categories" },
                    ...(categories.data?.map((row) => ({ value: row.slug, label: row.name })) ??
                      []),
                  ]}
                />
              </div>
            ),
          },
          {
            id: "tag",
            label: "Tag",
            priority: "secondary",
            active: values.tag !== "all",
            render: (
              <ControlledSelect
                name="tag"
                aria-label="Tag"
                returnPrimitiveValue
                options={[
                  { value: "all", label: "All tags" },
                  ...(tags.data?.map((row) => ({ value: row.slug, label: row.name })) ?? []),
                ]}
              />
            ),
          },
          {
            id: "author",
            label: "Author",
            priority: "secondary",
            active: values.author !== "all",
            render: (
              <ControlledSelect
                name="author"
                aria-label="Author"
                returnPrimitiveValue
                options={[
                  { value: "all", label: "All authors" },
                  ...(authors.data?.map((row) => ({ value: row.id, label: row.name })) ?? []),
                ]}
              />
            ),
          },
          {
            id: "sortBy",
            label: "Sort by",
            priority: "secondary",
            active: values.sortBy !== "updated",
            render: (
              <ControlledSelect
                name="sortBy"
                aria-label="Sort by"
                returnPrimitiveValue
                options={["updated", "created", "published", "title"].map((value) => ({
                  value,
                  label: value,
                }))}
              />
            ),
          },
          {
            id: "sortOrder",
            label: "Sort direction",
            priority: "secondary",
            active: values.sortOrder !== "desc",
            render: (
              <ControlledSelect
                name="sortOrder"
                aria-label="Sort direction"
                returnPrimitiveValue
                options={[
                  { value: "desc", label: "Descending" },
                  { value: "asc", label: "Ascending" },
                ]}
              />
            ),
          },
          {
            id: "publishedFrom",
            label: "Published from (UTC)",
            priority: "secondary",
            active: Boolean(values.publishedFrom),
            render: <ControlledDatePicker name="publishedFrom" aria-label="Published from" />,
          },
          {
            id: "publishedTo",
            label: "Published through (UTC)",
            priority: "secondary",
            active: Boolean(values.publishedTo),
            render: <ControlledDatePicker name="publishedTo" aria-label="Published through" />,
          },
        ]}
        actions={
          <Button type="submit" size="sm" className="h-9 rounded-xl">
            Apply
          </Button>
        }
      />
    </FormWrapper>
  );
}
