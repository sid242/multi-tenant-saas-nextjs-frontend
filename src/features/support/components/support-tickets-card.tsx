"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { LifeBuoy, Loader2, MessageSquare, Plus, RefreshCw, Send } from "lucide-react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { AccessRestrictedState } from "@/components/molecules/access-restricted-state";
import { ErrorState } from "@/components/molecules/error-state";
import {
  ControlledInput,
  ControlledSelect,
  ControlledTextarea,
  FormWrapper,
} from "@/components/molecules/forms";
import { DataTable } from "@/components/organisms/data-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { Typography } from "@/components/ui/typography";
import { TENANT_PERMISSIONS } from "@/config/permissions";
import { useActiveTenant } from "@/features/tenants";
import { useCan, usePermission } from "@/lib/auth/capabilities";
import { formatDateTime } from "@/lib/format";

import {
  useAddTicketMessage,
  useCreateTicket,
  useTenantTickets,
  useTicketDetails,
} from "../queries";

const ticketSchema = z.object({
  subject: z.string().trim().min(1, "Enter a subject").max(200),
  description: z.string().trim().min(1, "Describe the issue").max(10000),
  category: z.enum(["GENERAL", "TECHNICAL", "BILLING", "SECURITY"]),
  priority: z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]),
});
const replySchema = z.object({ message: z.string().trim().min(1, "Enter a reply").max(10000) });

/** Renders the support tickets card component. */
export function SupportTicketsCard() {
  const { activeTenantId } = useActiveTenant();
  const canReadRbac = usePermission(TENANT_PERMISSIONS.SUPPORT_READ, activeTenantId);
  const canReadPolicy = useCan("support-tickets", "read", activeTenantId);
  const canRead = canReadRbac && canReadPolicy;
  const canCreateRbac = usePermission(TENANT_PERMISSIONS.SUPPORT_CREATE, activeTenantId);
  const canCreatePolicy = useCan("support-tickets", "create", activeTenantId);
  const canCreate = canCreateRbac && canCreatePolicy;
  const canReplyRbac = usePermission(TENANT_PERMISSIONS.SUPPORT_REPLY, activeTenantId);
  const canReplyPolicy = useCan("support-tickets", "reply", activeTenantId);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);

  const createForm = useForm<z.infer<typeof ticketSchema>>({
    resolver: zodResolver(ticketSchema),
    defaultValues: { subject: "", description: "", category: "TECHNICAL", priority: "MEDIUM" },
  });
  const replyForm = useForm<z.infer<typeof replySchema>>({
    resolver: zodResolver(replySchema),
    defaultValues: { message: "" },
  });

  const {
    data: tickets = [],
    isLoading,
    error,
    refetch,
  } = useTenantTickets(activeTenantId, undefined, {
    enabled: canRead,
  });

  const {
    data: ticketDetails,
    isLoading: isDetailsLoading,
    isError: isDetailsError,
    refetch: refetchDetails,
  } = useTicketDetails(activeTenantId, selectedTicketId);

  const createMutation = useCreateTicket(activeTenantId);
  const addMessageMutation = useAddTicketMessage(activeTenantId, selectedTicketId);

  const handleCreate = async (values: z.infer<typeof ticketSchema>) => {
    if (!canCreate || createMutation.isPending) return;

    try {
      await createMutation.mutateAsync({
        ...values,
        metadata: {
          userAgent: typeof navigator !== "undefined" ? navigator.userAgent : "Unknown",
          url: typeof window !== "undefined" ? window.location.href : "Unknown",
        },
      });
      createForm.reset();
      setIsCreateOpen(false);
    } catch {
      // handled by react query
    }
  };

  const handleSendReply = async (values: z.infer<typeof replySchema>) => {
    if (
      !selectedTicketId ||
      !canReplyRbac ||
      !(ticketDetails?.ticket?.canReply ?? canReplyPolicy) ||
      addMessageMutation.isPending
    )
      return;

    try {
      await addMessageMutation.mutateAsync({
        message: values.message,
      });
      replyForm.reset();
    } catch {
      // handled by react query
    }
  };

  if (!canRead)
    return (
      <AccessRestrictedState description="Your workspace role or policy does not grant access to support tickets." />
    );
  return (
    <div className="space-y-6">
      <Card className="border-border/60">
        <CardHeader className="flex flex-col justify-between gap-3 pb-3 sm:flex-row sm:items-center">
          <div>
            <CardTitle className="flex items-center gap-2 text-base font-semibold">
              <LifeBuoy className="text-primary size-4" /> Support Tickets
            </CardTitle>
            <CardDescription className="text-xs">
              Direct assistance from our technical engineering and billing operations team.
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => refetch()} className="h-8 text-xs">
              <RefreshCw className="mr-1 size-3.5" /> Refresh
            </Button>
            {canCreate && (
              <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
                <DialogTrigger asChild>
                  <Button size="sm" className="h-8 text-xs">
                    <Plus className="mr-1 size-3.5" /> New Ticket
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-120">
                  <FormWrapper methods={createForm} onSubmit={handleCreate}>
                    <DialogHeader>
                      <DialogTitle className="text-base">Submit Support Ticket</DialogTitle>
                      <DialogDescription className="text-xs">
                        Describe the issue you are experiencing. Diagnostics will be automatically
                        attached.
                      </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                      <ControlledInput
                        name="subject"
                        label="Subject"
                        required
                        disabled={createMutation.isPending}
                      />
                      <div className="grid gap-3 sm:grid-cols-2">
                        <ControlledSelect
                          name="category"
                          label="Category"
                          returnPrimitiveValue
                          options={[
                            { value: "GENERAL", label: "General inquiry" },
                            { value: "TECHNICAL", label: "Technical / API" },
                            { value: "BILLING", label: "Plans & billing" },
                            { value: "SECURITY", label: "Security & access" },
                          ]}
                          disabled={createMutation.isPending}
                        />
                        <ControlledSelect
                          name="priority"
                          label="Priority"
                          returnPrimitiveValue
                          options={[
                            { value: "LOW", label: "Low" },
                            { value: "MEDIUM", label: "Medium" },
                            { value: "HIGH", label: "High" },
                            { value: "URGENT", label: "Urgent" },
                          ]}
                          disabled={createMutation.isPending}
                        />
                      </div>
                      <ControlledTextarea
                        name="description"
                        label="Details"
                        rows={4}
                        required
                        disabled={createMutation.isPending}
                      />
                    </div>
                    <DialogFooter>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setIsCreateOpen(false)}
                        className="text-xs"
                      >
                        Cancel
                      </Button>
                      <Button
                        type="submit"
                        size="sm"
                        disabled={createMutation.isPending}
                        className="text-xs"
                      >
                        {createMutation.isPending && (
                          <Loader2 className="mr-1.5 size-3 animate-spin" />
                        )}
                        Submit Ticket
                      </Button>
                    </DialogFooter>
                  </FormWrapper>
                </DialogContent>
              </Dialog>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {error ? (
            <ErrorState message="Could not load support tickets." onRetry={() => void refetch()} />
          ) : isLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-10 w-full" />
              ))}
            </div>
          ) : tickets.length === 0 ? (
            <p className="text-muted-foreground py-6 text-center text-xs">
              No support tickets found. Click &quot;New Ticket&quot; if you need technical or
              billing assistance.
            </p>
          ) : (
            <div className="border-border/60 overflow-hidden rounded-md border">
              <DataTable
                label="support tickets card"
                rows={tickets ?? []}
                getRowId={(t) => t.id}
                loading={false}
                emptyState={null}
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
                    className: "max-w-50 truncate text-xs font-medium",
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
                    heading: <>Action</>,
                    className: "text-right",
                    cell: (t) => {
                      return (
                        <>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setSelectedTicketId(t.id)}
                            className="h-7 px-2 text-xs"
                          >
                            <MessageSquare className="mr-1 size-3" /> View Thread
                          </Button>
                        </>
                      );
                    },
                  },
                ]}
              />
            </div>
          )}
        </CardContent>
      </Card>

      {/* Ticket Details & Thread Sheet */}
      <Sheet
        open={Boolean(selectedTicketId)}
        onOpenChange={(open) => !open && setSelectedTicketId(null)}
      >
        <SheetContent className="flex h-full flex-col sm:max-w-xl">
          <SheetHeader className="border-b pb-3">
            <div className="flex items-center gap-2">
              <span className="text-primary font-mono text-xs font-semibold">
                {ticketDetails?.ticket?.ticketRef}
              </span>
              <Badge variant="outline" className="font-mono text-xs">
                {ticketDetails?.ticket?.status}
              </Badge>
            </div>
            <SheetTitle className="text-base font-semibold">
              {ticketDetails?.ticket?.subject}
            </SheetTitle>
            <SheetDescription className="text-xs">
              Opened on{" "}
              {ticketDetails?.ticket ? formatDateTime(ticketDetails.ticket.createdAt) : ""}
            </SheetDescription>
          </SheetHeader>

          {isDetailsLoading ? (
            <div className="flex-1 space-y-3 py-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          ) : isDetailsError || !ticketDetails ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
              <Typography variant="muted" className="text-sm">
                Could not load ticket conversation.
              </Typography>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void refetchDetails()}
              >
                Retry
              </Button>
            </div>
          ) : (
            <div className="flex-1 space-y-3 overflow-y-auto py-4 pr-1">
              {ticketDetails?.messages?.map((msg) => {
                const isStaff = msg.senderType === "STAFF";
                return (
                  <div
                    key={msg.id}
                    className={`space-y-1.5 rounded-lg p-3 text-xs ${
                      isStaff
                        ? "bg-primary/10 border-primary/20 mr-4 border"
                        : "bg-muted/40 border-border/50 ml-4 border"
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-foreground font-semibold">
                        {isStaff ? "Support Engineer" : (msg.senderName ?? "You")}
                      </span>
                      <span className="text-muted-foreground">{formatDateTime(msg.createdAt)}</span>
                    </div>
                    <p className="text-foreground whitespace-pre-wrap">{msg.message}</p>
                  </div>
                );
              })}
            </div>
          )}

          {ticketDetails?.ticket?.status !== "CLOSED" &&
            canReplyRbac &&
            (ticketDetails?.ticket?.canReply ?? canReplyPolicy) && (
              <FormWrapper
                methods={replyForm}
                onSubmit={handleSendReply}
                className="flex gap-2 border-t pt-3"
              >
                <ControlledTextarea
                  name="message"
                  label="Reply"
                  placeholder="Type a message or response..."
                  rows={2}
                  disabled={addMessageMutation.isPending}
                  className="resize-none text-xs"
                />
                <Button
                  type="submit"
                  size="sm"
                  disabled={addMessageMutation.isPending}
                  aria-label="Send reply"
                  className="h-10 self-end text-xs"
                >
                  {addMessageMutation.isPending ? (
                    <Loader2 className="size-3 animate-spin" />
                  ) : (
                    <Send className="size-3.5" />
                  )}
                </Button>
              </FormWrapper>
            )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
