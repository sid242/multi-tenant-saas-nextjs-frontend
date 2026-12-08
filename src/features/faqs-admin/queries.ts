import { queryOptions } from "@tanstack/react-query";

import { api } from "@/lib/api/http";

export const FAQ_SURFACES = ["home", "pricing", "signup", "help"] as const;
export type FaqSurface = (typeof FAQ_SURFACES)[number];

export interface AdminFaq {
  id: string;
  groupId: string | null;
  status: "draft" | "published" | "archived";
  displayOrder: number;
  version: number;
  surfaces: FaqSurface[];
  translations: {
    en?: { question: string; answer: string };
    hi?: { question: string; answer: string };
  };
}

export interface FaqGroup {
  id: string;
  key: string;
  displayOrder: number;
  isActive: boolean;
}

export const faqKeys = {
  all: ["faqs-admin"] as const,
  list: (surface: FaqSurface | "all") => ["faqs-admin", surface] as const,
  groups: () => ["faqs-admin", "groups"] as const,
};

export const adminFaqsQueryOptions = (surface: FaqSurface | "all" = "all") =>
  queryOptions({
    queryKey: faqKeys.list(surface),
    queryFn: ({ signal }) =>
      api.get<AdminFaq[]>(
        surface === "all" ? "/platform/faqs" : `/platform/faqs?surface=${surface}`,
        { signal },
      ),
    staleTime: 30_000,
  });

export const faqGroupsQueryOptions = () =>
  queryOptions({
    queryKey: faqKeys.groups(),
    queryFn: ({ signal }) => api.get<FaqGroup[]>("/platform/faqs/groups", { signal }),
    staleTime: 60_000,
  });
