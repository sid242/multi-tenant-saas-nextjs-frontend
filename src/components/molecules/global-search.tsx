"use client";

import { useEffect, useId, useState, type KeyboardEvent } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { ClockIcon, LoaderCircleIcon, SearchIcon } from "lucide-react";
import { z } from "zod";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { PLATFORM_ROUTES, TENANT_PATHS } from "@/config/routes";
import { api } from "@/lib/api/http";
import { useDebouncedValue } from "@/lib/hooks";
import { useTenantHref } from "@/lib/tenancy/use-tenant-href";
import { cn } from "@/lib/utils";

const searchItemSchema = z.object({
  id: z.string(),
  title: z.string(),
  subtitle: z.string().nullish(),
  category: z.enum([
    "Pages",
    "Actions",
    "Members",
    "Files",
    "Roles",
    "Groups",
    "Templates",
    "Leads",
    "Invoices",
    "Organization",
    "Support",
    "WhatsApp",
    "Workspaces",
    "Staff",
    "Users",
    "Plans",
    "Posts",
  ]),
  href: z.string().regex(/^\/(?!\/)[^\\\s]*$/),
  icon: z.string().optional(),
  badge: z.string().optional(),
});

const searchResultSchema = z.object({ results: z.array(searchItemSchema) });
const recentSchema = z.array(z.string().min(1).max(100)).max(5);
const tenantStartPage: SearchItem = {
  id: "tenant-dashboard",
  title: "Dashboard",
  category: "Pages",
  href: TENANT_PATHS.DASHBOARD,
};

export type SearchItem = z.infer<typeof searchItemSchema>;

type SearchOption = { id: string; title: string; category: "Recent searches" } | SearchItem;

interface GlobalSearchProps {
  surface: "tenant" | "platform";
  scope?: string;
  platformItems?: readonly SearchItem[];
}

function readRecentQueries(key: string | undefined): string[] {
  if (!key) return [];
  try {
    const parsed = recentSchema.safeParse(JSON.parse(sessionStorage.getItem(key) ?? "[]"));
    return parsed.data ?? [];
  } catch {
    return [];
  }
}

function saveRecentQuery(key: string | undefined, query: string) {
  if (!key || !query) return;
  const queries = readRecentQueries(key).filter(
    (value) => value.toLowerCase() !== query.toLowerCase(),
  );
  try {
    sessionStorage.setItem(key, JSON.stringify([query, ...queries].slice(0, 5)));
  } catch {
    // Search still works when session storage is unavailable.
  }
}

export function GlobalSearch({ surface, scope, platformItems = [] }: GlobalSearchProps) {
  const [state, setState] = useState({ open: false, query: "", selectedIndex: 0 });
  const listId = useId();
  const tenantHref = useTenantHref();
  const router = useRouter();
  const isTenant = surface === "tenant";
  const label = isTenant ? "Search workspace" : "Search platform";
  const workspacePath = isTenant ? tenantHref(TENANT_PATHS.DASHBOARD) : "";
  const storageKey = scope
    ? ["command-search", surface, scope, workspacePath].join(":")
    : undefined;
  const query = state.query.trim();
  const normalizedQuery = query.toLowerCase();
  const debouncedQuery = useDebouncedValue(normalizedQuery, 150);
  const waitingForDebounce = normalizedQuery !== debouncedQuery;

  const search = useQuery({
    queryKey: ["global-search", surface, scope, workspacePath, debouncedQuery],
    queryFn: async ({ signal }) => {
      const params = new URLSearchParams({ q: debouncedQuery, limit: "20" });
      const endpoint = isTenant ? "/search" : "/platform/search";
      const response = await api.get<unknown>(endpoint + "?" + params.toString(), { signal });
      return searchResultSchema.parse(response);
    },
    enabled:
      state.open &&
      (isTenant || Boolean(scope)) &&
      normalizedQuery.length > 0 &&
      !waitingForDebounce,
    staleTime: 30_000,
  });

  useEffect(() => {
    function handleShortcut(event: globalThis.KeyboardEvent) {
      if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== "k") return;
      event.preventDefault();
      setState((previous) => ({ open: !previous.open, query: "", selectedIndex: 0 }));
    }

    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, []);

  const pending = Boolean(query) && (waitingForDebounce || search.isLoading);
  const hasError = Boolean(query) && !waitingForDebounce && search.isError;
  const recent: SearchOption[] =
    state.open && !query
      ? readRecentQueries(storageKey).map((value) => ({
          id: "recent-" + value,
          title: value,
          category: "Recent searches",
        }))
      : [];
  const remote = query && !pending && !hasError ? (search.data?.results ?? []) : [];
  const results = isTenant
    ? query
      ? remote
      : [tenantStartPage]
    : [
        ...platformItems.filter((item) =>
          [item.title, item.subtitle].some((text) => text?.toLowerCase().includes(normalizedQuery)),
        ),
        ...remote.filter((item) => item.href.startsWith(PLATFORM_ROUTES.ROOT + "/")),
      ];

  const groups = new Map<string, SearchOption[]>();
  for (const option of [...recent, ...results]) {
    const group = groups.get(option.category) ?? [];
    group.push(option);
    groups.set(option.category, group);
  }
  const options = Array.from(groups.values()).flat();
  const selectedIndex = Math.min(state.selectedIndex, Math.max(options.length - 1, 0));
  const selected = options[selectedIndex];

  function setQuery(value: string) {
    setState((previous) => ({ ...previous, query: value, selectedIndex: 0 }));
  }

  function select(option: SearchOption) {
    if (!("href" in option)) {
      setQuery(option.title);
      return;
    }
    saveRecentQuery(storageKey, query);
    setState({ open: false, query: "", selectedIndex: 0 });
    router.push(isTenant ? tenantHref(option.href) : option.href);
  }

  function handleInputKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (!selected || event.nativeEvent.isComposing) return;
    if (event.key === "Enter") {
      event.preventDefault();
      select(selected);
      return;
    }
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    event.preventDefault();
    const direction = event.key === "ArrowDown" ? 1 : -1;
    const index = (selectedIndex + direction + options.length) % options.length;
    setState((previous) => ({ ...previous, selectedIndex: index }));
    document.getElementById(listId + "-" + index)?.scrollIntoView({ block: "nearest" });
  }

  return (
    <Dialog
      open={state.open}
      onOpenChange={(open) => setState({ open, query: "", selectedIndex: 0 })}
    >
      <DialogTrigger asChild>
        <Button
          variant="outline"
          size="icon-sm"
          aria-label={`${label} ⌘K`}
          aria-keyshortcuts="Control+K Meta+K"
          className="bg-muted/50 text-muted-foreground gap-2 lg:w-48 lg:justify-start lg:px-3"
        >
          <SearchIcon aria-hidden="true" />
          <span className="hidden truncate text-xs lg:block">{label}</span>
          <kbd className="ml-auto hidden text-xs lg:block" aria-hidden="true">
            ⌘K
          </kbd>
        </Button>
      </DialogTrigger>

      <DialogContent className="gap-0 overflow-hidden p-0 sm:max-w-xl">
        <DialogHeader className="sr-only">
          <DialogTitle>{label}</DialogTitle>
          <DialogDescription>
            Use the arrow keys to navigate results and Enter to open a result.
          </DialogDescription>
        </DialogHeader>
        <div className="focus-within:border-ring flex items-center gap-2 border-b py-2 pr-12 pl-3">
          <SearchIcon aria-hidden="true" className="text-muted-foreground size-4 shrink-0" />
          <Input
            role="combobox"
            aria-label={label}
            aria-autocomplete="list"
            aria-expanded={state.open}
            aria-controls={listId}
            aria-activedescendant={selected ? listId + "-" + selectedIndex : undefined}
            value={state.query}
            maxLength={100}
            onChange={(event) => setQuery(event?.target?.value ?? "")}
            onKeyDown={handleInputKeyDown}
            placeholder={label + "…"}
            className="border-0 shadow-none focus-visible:ring-0"
          />
          {pending && (
            <LoaderCircleIcon
              aria-hidden="true"
              className="text-muted-foreground size-4 shrink-0 motion-safe:animate-spin"
            />
          )}
        </div>

        <div
          id={listId}
          role="listbox"
          aria-label="Search results"
          aria-busy={pending}
          className="max-h-96 overflow-y-auto p-2"
        >
          {Array.from(groups, ([category, group]) => (
            <div key={category} role="group" aria-label={category} className="mb-2 last:mb-0">
              <p
                aria-hidden="true"
                className="text-muted-foreground px-3 py-1.5 text-xs font-semibold"
              >
                {category}
              </p>
              {group.map((item) => {
                const index = options.indexOf(item);
                return (
                  <div
                    id={listId + "-" + index}
                    key={item.id}
                    role="option"
                    aria-selected={index === selectedIndex}
                    onMouseDown={(event) => event.preventDefault()}
                    onMouseMove={() =>
                      setState((previous) =>
                        previous.selectedIndex === index
                          ? previous
                          : { ...previous, selectedIndex: index },
                      )
                    }
                    onClick={() => select(item)}
                    className={cn(
                      "flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-sm",
                      index === selectedIndex && "bg-accent text-accent-foreground",
                    )}
                  >
                    {!("href" in item) && (
                      <ClockIcon aria-hidden="true" className="size-4 shrink-0" />
                    )}
                    <span className="min-w-0">
                      <span className="block truncate font-medium">{item.title}</span>
                      {"subtitle" in item && item.subtitle && (
                        <span className="block truncate text-xs">{item.subtitle}</span>
                      )}
                    </span>
                    {"badge" in item && item.badge && (
                      <Badge variant="neutral" className="ml-auto">
                        {item.badge}
                      </Badge>
                    )}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
        {hasError ? (
          <div role="alert" className="flex items-center justify-between gap-3 px-4 pb-4 text-sm">
            <span>Search is temporarily unavailable.</span>
            <Button size="sm" variant="outline" onClick={() => void search.refetch()}>
              Retry
            </Button>
          </div>
        ) : pending || options.length === 0 ? (
          <p role="status" className="text-muted-foreground px-4 pb-4 text-sm">
            {pending ? "Searching…" : "No matching results."}
          </p>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
