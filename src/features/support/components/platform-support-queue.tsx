"use client";

import { useMemo, useState } from "react";
import { LifeBuoy, RefreshCw, Search } from "lucide-react";

import { ErrorState } from "@/components/molecules/error-state";
import { ResponsiveFilterChips } from "@/components/molecules/responsive-filter-chips";
import { DataTable } from "@/components/organisms/data-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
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
import { hasPlatformPermission, usePlatformMe } from "@/features/platform";
import { formatDateTime } from "@/lib/format";

import { usePlatformFeedback, usePlatformTickets } from "../queries";
import type { SupportTicket } from "../types";

/** Renders the platform support queue component. */
export function PlatformSupportQueue() {
  const { data: staff } = usePlatformMe();
  const canReadTickets = hasPlatformPermission(
    staff,
    PLATFORM_PERMISSION_KEYS.SUPPORT_TICKETS_READ,
  );
  const canReadFeedback = hasPlatformPermission(staff, PLATFORM_PERMISSION_KEYS.FEEDBACK_READ);
  const [ticketStatus, setTicketStatus] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [page, setPage] = useState<number>(1);
  const [selectedTicket, setSelectedTicket] = useState<SupportTicket | null>(null);
  const pageSize = 15;
  const {
    data: tickets = [],
    isLoading: isTicketsLoading,
    isError: isTicketsError,
    refetch: refetchTickets,
  } = usePlatformTickets(ticketStatus || undefined, { enabled: canReadTickets });

  const filteredTickets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return tickets;
    return tickets.filter(
      (t) =>
        t.ticketRef.toLowerCase().includes(q) ||
        t.subject.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q),
    );
  }, [tickets, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredTickets.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedTickets = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredTickets.slice(start, start + pageSize);
  }, [filteredTickets, safePage]);

  const { data: feedback = [], isLoading: isFeedbackLoading } = usePlatformFeedback(20, {
    enabled: canReadFeedback,
  });

  return (
    <div className="space-y-6">
      {canReadTickets && (
        <Card className="border-border/60">
          <CardHeader className="flex flex-col gap-3 pb-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="flex items-center gap-2 text-base font-semibold">
                <LifeBuoy className="text-primary size-4" /> Incoming Customer Support Tickets
              </CardTitle>
              <CardDescription className="text-xs">
                Review, triage, and resolve issues reported by customer organization members.
              </CardDescription>
            </div>
            <div className="flex min-w-0 flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="text-muted-foreground absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2" />
                <Input
                  aria-label="Search support tickets"
                  placeholder="Search ticket ref or subject…"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setPage(1);
                  }}
                  className="h-7 w-48 pl-7 text-xs sm:w-56"
                />
              </div>
              <ResponsiveFilterChips
                label="Ticket status filters"
                inactiveVariant="ghost"
                buttonClassName="h-7 px-2 text-xs"
                value={ticketStatus}
                onChange={(next) => {
                  setTicketStatus(next);
                  setPage(1);
                }}
                options={[
                  { value: "", label: "All" },
                  { value: "OPEN", label: "OPEN" },
                  { value: "PENDING", label: "PENDING" },
                  { value: "RESOLVED", label: "RESOLVED" },
                ]}
              />
              <Button
                variant="outline"
                size="sm"
                onClick={() => refetchTickets()}
                className="h-7 shrink-0 text-xs"
              >
                <RefreshCw className="mr-1 size-3" /> Refresh
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {isTicketsLoading ? (
              <div className="space-y-2">
                {Array.from({ length: 4 }).map((_, i) => (
                  <Skeleton key={i} className="h-10 w-full" />
                ))}
              </div>
            ) : isTicketsError ? (
              <ErrorState
                message="Could not load support tickets."
                onRetry={() => void refetchTickets()}
              />
            ) : filteredTickets.length === 0 ? (
              <Typography variant="help" className="py-8 text-center">
                No tickets found matching the selected filter.
              </Typography>
            ) : (
              <div className="border-border/60 overflow-x-auto rounded-md border">
                <DataTable
                  label="platform support queue"
                  rows={paginatedTickets}
                  getRowId={(t) => t.id}
                  loading={false}
                  emptyState={null}
                  pagination={{
                    currentPage: safePage,
                    pageSize,
                    totalPages,
                    totalItems: filteredTickets.length,
                    itemLabel: "tickets",
                    onPageChange: setPage,
                  }}
                  columns={[
                    {
                      id: "column-0",
                      heading: <>Reference</>,
                      className: "text-foreground font-mono text-xs font-medium",
                      cell: (t) => {
                        return <>{t.ticketRef}</>;
                      },
                    },
                    {
                      id: "column-1",
                      heading: <>Subject</>,
                      className: "max-w-60 truncate text-xs font-medium",
                      cell: (t) => {
                        return <>{t.subject}</>;
                      },
                    },
                    {
                      id: "column-2",
                      heading: <>Category</>,
                      className: "text-xs font-semibold",
                      cell: (t) => {
                        return (
                          <>
                            <Badge variant="outline" className="font-mono text-xs uppercase">
                              {t.category}
                            </Badge>
                          </>
                        );
                      },
                    },
                    {
                      id: "column-3",
                      heading: <>Priority</>,
                      className: "text-xs font-semibold",
                      cell: (t) => {
                        return (
                          <>
                            <Badge
                              variant={
                                t.priority === "URGENT" || t.priority === "HIGH"
                                  ? "destructive"
                                  : "secondary"
                              }
                              className="font-mono text-xs"
                            >
                              {t.priority}
                            </Badge>
                          </>
                        );
                      },
                    },
                    {
                      id: "column-4",
                      heading: <>Status</>,
                      className: "text-xs font-semibold",
                      cell: (t) => {
                        return (
                          <>
                            <Badge
                              variant={
                                t.status === "OPEN"
                                  ? "default"
                                  : t.status === "RESOLVED"
                                    ? "secondary"
                                    : "outline"
                              }
                              className="font-mono text-xs"
                            >
                              {t.status}
                            </Badge>
                          </>
                        );
                      },
                    },
                    {
                      id: "column-5",
                      heading: <>Created</>,
                      className: "text-muted-foreground text-xs",
                      cell: (t) => {
                        return <>{formatDateTime(t.createdAt)}</>;
                      },
                    },
                    {
                      id: "actions",
                      heading: <>Actions</>,
                      className: "text-right",
                      cell: (t) => (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-7 text-xs"
                          onClick={() => setSelectedTicket(t)}
                        >
                          View
                        </Button>
                      ),
                    },
                  ]}
                />
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Customer Feedback Submissions */}
      {canReadFeedback && (
        <Card className="border-border/60">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold">Recent In-App User Feedback</CardTitle>
            <CardDescription className="text-xs">
              Direct ratings and suggestions received from end-users.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isFeedbackLoading ? (
              <div className="space-y-2">
                {Array.from({ length: 3 }).map((_, i) => (
                  <Skeleton key={i} className="h-10 w-full" />
                ))}
              </div>
            ) : feedback.length === 0 ? (
              <Typography variant="help" className="py-4 text-center">
                No feedback recorded yet.
              </Typography>
            ) : (
              <div className="space-y-2.5">
                {feedback.map((item) => (
                  <div
                    key={item.id}
                    className="border-border/50 bg-muted/20 flex items-start justify-between gap-3 rounded-lg border p-3 text-xs"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-foreground font-semibold">
                          Rating: {item.rating}/5
                        </span>
                        <Badge variant="secondary" className="text-xs">
                          {item.category}
                        </Badge>
                      </div>
                      <p className="text-foreground">{item.comment}</p>
                    </div>
                    <span className="text-muted-foreground shrink-0 text-xs">
                      {formatDateTime(item.createdAt)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}
      <Sheet
        open={Boolean(selectedTicket)}
        onOpenChange={(open) => {
          if (!open) setSelectedTicket(null);
        }}
      >
        <SheetContent className="w-full overflow-y-auto p-6 sm:max-w-lg">
          {selectedTicket ? (
            <>
              <SheetHeader className="p-0">
                <div className="flex flex-wrap items-center gap-2 pr-8">
                  <span className="text-primary font-mono text-xs font-semibold">
                    {selectedTicket.ticketRef}
                  </span>
                  <Badge variant="outline" className="font-mono text-xs">
                    {selectedTicket.status}
                  </Badge>
                  <Badge
                    variant={
                      selectedTicket.priority === "URGENT" || selectedTicket.priority === "HIGH"
                        ? "destructive"
                        : "secondary"
                    }
                    className="font-mono text-xs"
                  >
                    {selectedTicket.priority}
                  </Badge>
                </div>
                <SheetTitle className="pt-2 text-base font-semibold">
                  {selectedTicket.subject}
                </SheetTitle>
                <SheetDescription className="text-xs">
                  {selectedTicket.category} · Opened {formatDateTime(selectedTicket.createdAt)}
                </SheetDescription>
              </SheetHeader>
              <div className="mt-4 space-y-3 text-sm">
                <div className="bg-muted/30 rounded-lg border p-3 text-xs leading-relaxed">
                  {selectedTicket.description || "No additional ticket description provided."}
                </div>
              </div>
            </>
          ) : null}
        </SheetContent>
      </Sheet>
    </div>
  );
}
