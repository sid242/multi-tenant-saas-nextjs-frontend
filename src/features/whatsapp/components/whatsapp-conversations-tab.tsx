"use client";

import { useEffect, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircleIcon,
  CheckCheckIcon,
  ClockIcon,
  MessageSquareIcon,
  SendIcon,
  UserIcon,
} from "lucide-react";
import { useForm, useWatch } from "react-hook-form";

import { AccessRestrictedState } from "@/components/molecules/access-restricted-state";
import { ErrorState } from "@/components/molecules/error-state";
import { ControlledInput, FormWrapper } from "@/components/molecules/forms";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { TENANT_PERMISSIONS } from "@/config/permissions";
import { useSocket, useSocketEvent } from "@/features/realtime";
import { useActiveTenant } from "@/features/tenants";
import { getErrorMessage, isApiError } from "@/lib/api/errors";
import { useCan, usePermission } from "@/lib/auth/capabilities";

import { whatsappKeys } from "../keys";
import {
  useReplyConversationMutation,
  whatsAppConversationMessagesQueryOptions,
  whatsAppConversationsQueryOptions,
  whatsAppTemplatesQueryOptions,
} from "../queries";
import { replyConversationSchema, type ReplyConversationFormValues } from "../schemas";
import type { WhatsAppMessage } from "../types";
import { resolveTemplateMessageDisplay } from "../utils/template-render";

/** Renders the WhatsApp conversations tab component. */
export function WhatsAppConversationsTab() {
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [selectedConversationId, setSelectedConversationId] = useState<string | null>(null);
  const replyForm = useForm<ReplyConversationFormValues>({
    resolver: zodResolver(replyConversationSchema),
    defaultValues: { text: "" },
  });
  const replyText = useWatch({ control: replyForm?.control, name: "text" });
  const replyPermission = usePermission(TENANT_PERMISSIONS.WHATSAPP_CONVERSATION_REPLY);
  const replyPolicy = useCan("whatsapp-conversations", "reply");
  const contactPolicy = useCan("whatsapp-contacts", "read");
  const contactPermission = usePermission(TENANT_PERMISSIONS.WHATSAPP_CONTACT_READ);
  const templatePermission = usePermission(TENANT_PERMISSIONS.WHATSAPP_TEMPLATE_READ);
  const templatePolicy = useCan("whatsapp-templates", "read");

  const {
    data: conversations = [],
    isLoading: isLoadingConversations,
    error: conversationsError,
    refetch: reloadConversations,
  } = useQuery(
    whatsAppConversationsQueryOptions(statusFilter === "all" ? undefined : statusFilter),
  );

  const selectedConversation =
    conversations.find((c) => c.id === selectedConversationId) || conversations[0];
  const activeConversationId = selectedConversation?.id;
  useEffect(() => replyForm.reset({ text: "" }), [activeConversationId, replyForm]);
  const canReply =
    replyPermission &&
    replyPolicy &&
    contactPolicy &&
    contactPermission &&
    selectedConversation?.canReply === true;

  const {
    data: messages = [],
    isLoading: isLoadingMessages,
    error: messagesError,
    refetch: reloadMessages,
  } = useQuery(whatsAppConversationMessagesQueryOptions(activeConversationId));
  const { data: templatesData } = useQuery({
    ...whatsAppTemplatesQueryOptions(),
    enabled: templatePermission && templatePolicy,
  });
  const templates = templatesData?.items ?? [];

  const replyMutation = useReplyConversationMutation(activeConversationId || "");
  const queryClient = useQueryClient();
  const socket = useSocket();
  const { activeTenant } = useActiveTenant();

  // Join dedicated WhatsApp room for the active tenant
  useEffect(() => {
    if (!socket || !activeTenant?.id) return;
    const roomId = `tenant:${activeTenant.id}:whatsapp`;
    socket.emit("room:join", { roomId });
    return () => {
      socket.emit("room:leave", { roomId });
    };
  }, [socket, activeTenant?.id]);

  // Real-time inbound messages: instantly refresh conversations and active thread
  useSocketEvent("whatsapp:message:received", () => {
    queryClient.invalidateQueries({ queryKey: whatsappKeys.conversations() });
    if (activeConversationId) {
      queryClient.invalidateQueries({
        queryKey: whatsappKeys.conversationMessages(activeConversationId),
      });
    }
  });

  // Real-time status updates: refresh message bubbles
  useSocketEvent("whatsapp:status:updated", () => {
    if (activeConversationId) {
      queryClient.invalidateQueries({
        queryKey: whatsappKeys.conversationMessages(activeConversationId),
      });
    }
    queryClient.invalidateQueries({ queryKey: whatsappKeys.messages() });
  });

  const handleSendReply = async (values: ReplyConversationFormValues) => {
    if (!canReply || !values?.text?.trim() || !activeConversationId) return;
    try {
      await replyMutation.mutateAsync(values?.text?.trim());
      replyForm.reset();
    } catch (error) {
      replyForm.setError("root", { message: getErrorMessage(error) });
    }
  };

  const isWindowActive = selectedConversation?.customerServiceWindowExpiresAt
    ? new Date(selectedConversation.customerServiceWindowExpiresAt) > new Date()
    : false;

  const formatTime = (isoString?: string | null) => {
    if (!isoString) return "";
    const date = new Date(isoString);
    return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  };

  if (isApiError(conversationsError, 403) || isApiError(messagesError, 403))
    return <AccessRestrictedState description="You cannot view these conversations." />;
  if (conversationsError || messagesError)
    return (
      <ErrorState
        message={getErrorMessage(conversationsError ?? messagesError)}
        onRetry={() => {
          void reloadConversations();
          if (activeConversationId) void reloadMessages();
        }}
      />
    );
  return (
    <Card className="overflow-hidden border shadow-sm">
      <CardHeader className="bg-muted/20 border-b px-6 py-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="text-xl">Customer Conversations Inbox</CardTitle>
            <CardDescription>
              Manage real-time 2-way customer inquiries within Meta&apos;s 24-hour customer service
              window.
            </CardDescription>
          </div>
          <div className="w-45">
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="h-9">
                <SelectValue placeholder="Filter status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Conversations</SelectItem>
                <SelectItem value="OPEN">Open</SelectItem>
                <SelectItem value="PENDING">Pending</SelectItem>
                <SelectItem value="CLOSED">Closed</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </CardHeader>

      <div className="grid h-160 grid-cols-1 md:grid-cols-12">
        {/* Left pane: Conversation List */}
        <div className="flex flex-col border-r md:col-span-4 lg:col-span-4">
          <div className="overflow-y-auto">
            {isLoadingConversations ? (
              <div className="text-muted-foreground p-6 text-center text-sm">
                Loading conversations...
              </div>
            ) : conversations.length === 0 ? (
              <div className="text-muted-foreground p-8 text-center text-sm">
                <MessageSquareIcon className="text-muted-foreground/50 mx-auto mb-2 h-8 w-8" />
                No WhatsApp conversations found.
              </div>
            ) : (
              conversations.map((conv) => {
                const isSelected = (selectedConversationId || conversations[0]?.id) === conv.id;
                const windowOpen = conv.customerServiceWindowExpiresAt
                  ? new Date(conv.customerServiceWindowExpiresAt) > new Date()
                  : false;

                return (
                  <button
                    key={conv.id}
                    type="button"
                    onClick={() => {
                      setSelectedConversationId(conv.id);
                      replyForm.reset();
                    }}
                    className={`hover:bg-muted/50 w-full border-b p-4 text-left transition-colors ${
                      isSelected ? "bg-muted/80" : ""
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <div className="bg-primary/10 text-primary flex h-8 w-8 items-center justify-center rounded-full">
                          <UserIcon className="h-4 w-4" />
                        </div>
                        <div>
                          <div className="text-foreground font-semibold">
                            {conv.contactName || conv.contactPhone || "WhatsApp User"}
                          </div>
                          <div className="text-muted-foreground text-xs">
                            {conv.contactPhone || conv.contactId}
                          </div>
                        </div>
                      </div>
                      {conv.unreadCount > 0 && (
                        <Badge className="h-5 px-1.5 text-xs font-semibold">
                          {conv.unreadCount}
                        </Badge>
                      )}
                    </div>
                    <div className="mt-2 flex items-center justify-between text-xs">
                      <Badge
                        variant="outline"
                        className={
                          windowOpen
                            ? "border-success bg-success/10 text-success dark:bg-success/10"
                            : "border-muted text-muted-foreground"
                        }
                      >
                        {windowOpen ? "Window Active" : "Window Expired"}
                      </Badge>
                      <span className="text-muted-foreground">
                        {formatTime(conv.lastMessageAt)}
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right pane: Active Conversation & Reply */}
        <div className="flex flex-col md:col-span-8 lg:col-span-8">
          {selectedConversation ? (
            <>
              {/* Header */}
              <div className="bg-card flex items-center justify-between border-b px-6 py-3">
                <div className="flex items-center gap-3">
                  <div className="bg-primary/10 text-primary flex h-10 w-10 items-center justify-center rounded-full">
                    <UserIcon className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-medium">
                      {selectedConversation.contactName ||
                        selectedConversation.contactPhone ||
                        "WhatsApp Customer"}
                    </h3>
                    <p className="text-muted-foreground text-xs">
                      {selectedConversation.contactPhone}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {isWindowActive ? (
                    <Badge variant="outline" className="border-success text-success">
                      <ClockIcon className="mr-1 h-3.5 w-3.5" />
                      24h Window Open
                    </Badge>
                  ) : (
                    <Badge variant="outline" className="border-warning text-warning">
                      <AlertCircleIcon className="mr-1 h-3.5 w-3.5" />
                      Window Closed (Template Required)
                    </Badge>
                  )}
                </div>
              </div>

              {/* Messages Thread */}
              <div className="bg-muted/10 flex-1 space-y-3 overflow-y-auto p-4">
                {isLoadingMessages ? (
                  <div className="text-muted-foreground p-8 text-center text-sm">
                    Loading messages...
                  </div>
                ) : messages.length === 0 ? (
                  <div className="text-muted-foreground p-8 text-center text-sm">
                    No messages in this conversation thread yet.
                  </div>
                ) : (
                  messages.map((msg: WhatsAppMessage) => {
                    const isOutbound = msg.direction === "OUTBOUND";
                    const renderedTemplate = resolveTemplateMessageDisplay(msg, templates);
                    return (
                      <div
                        key={msg.id}
                        className={`flex flex-col ${isOutbound ? "items-end" : "items-start"}`}
                      >
                        <div
                          className={`max-w-[75%] rounded-2xl px-4 py-2 text-sm shadow-xs ${
                            isOutbound
                              ? "bg-primary text-primary-foreground rounded-br-xs"
                              : "bg-card text-card-foreground rounded-bl-xs border"
                          }`}
                        >
                          {renderedTemplate &&
                          (renderedTemplate.body || renderedTemplate.header) ? (
                            <div className="space-y-1.5">
                              <div
                                className={`text-xs font-medium tracking-wide uppercase ${
                                  isOutbound
                                    ? "text-primary-foreground/75"
                                    : "text-muted-foreground"
                                }`}
                              >
                                Template: {renderedTemplate.name}
                              </div>
                              {renderedTemplate.header?.text && (
                                <div className="font-semibold">{renderedTemplate.header.text}</div>
                              )}
                              {renderedTemplate.header &&
                                renderedTemplate.header.format &&
                                renderedTemplate.header.format !== "TEXT" && (
                                  <div
                                    className={`rounded px-2 py-1 text-xs font-medium ${
                                      isOutbound
                                        ? "bg-background/15"
                                        : "bg-muted text-muted-foreground"
                                    }`}
                                  >
                                    [{renderedTemplate.header.format}] Media Header
                                  </div>
                                )}
                              {renderedTemplate.body && (
                                <div className="whitespace-pre-wrap">{renderedTemplate.body}</div>
                              )}
                              {renderedTemplate.footer && (
                                <div
                                  className={`border-t pt-1 text-xs ${
                                    isOutbound
                                      ? "border-primary-foreground/20 text-primary-foreground/75"
                                      : "text-muted-foreground"
                                  }`}
                                >
                                  {renderedTemplate.footer}
                                </div>
                              )}
                              {renderedTemplate.buttons && renderedTemplate.buttons.length > 0 && (
                                <div className="flex flex-wrap gap-1 pt-1">
                                  {renderedTemplate.buttons.map((btn, bIdx) => (
                                    <span
                                      key={bIdx}
                                      className={`rounded border px-2 py-0.5 text-xs font-medium ${
                                        isOutbound
                                          ? "border-primary-foreground/30 bg-background/10"
                                          : "bg-muted/50"
                                      }`}
                                    >
                                      {btn.text}
                                    </span>
                                  ))}
                                </div>
                              )}
                            </div>
                          ) : (
                            <div className="whitespace-pre-wrap">
                              {msg.body || `[${msg.messageType}]`}
                            </div>
                          )}
                          <div
                            className={`mt-1 flex items-center justify-end gap-1 text-xs ${
                              isOutbound ? "text-primary-foreground/70" : "text-muted-foreground"
                            }`}
                          >
                            <span>{formatTime(msg.createdAt)}</span>
                            {isOutbound && (
                              <CheckCheckIcon
                                className={`h-3 w-3 ${
                                  msg.internalStatus === "READ"
                                    ? "text-info"
                                    : "text-primary-foreground/70"
                                }`}
                              />
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              <Separator />

              {/* Footer Reply Composer */}
              {canReply && (
                <div className="bg-card p-4">
                  {isWindowActive ? (
                    <FormWrapper
                      methods={replyForm}
                      onSubmit={handleSendReply}
                      className="flex items-end gap-2 space-y-0"
                    >
                      <ControlledInput
                        name="text"
                        label="Reply"
                        placeholder="Type a WhatsApp reply..."
                        disabled={replyMutation.isPending}
                        className="flex-1"
                      />
                      <Button type="submit" disabled={replyMutation.isPending || !replyText.trim()}>
                        <SendIcon className="h-4 w-4" />
                        <span className="sr-only">Send reply</span>
                      </Button>
                      {replyForm?.formState?.errors?.root?.message && (
                        <p role="alert">{replyForm?.formState?.errors?.root?.message}</p>
                      )}
                    </FormWrapper>
                  ) : (
                    <div className="border-warning bg-warning/10 text-warning dark:border-warning/50 dark:bg-warning/10 dark:text-warning rounded-md border p-3 text-xs">
                      <p className="font-medium">
                        Meta 24-Hour Customer Service Window has expired.
                      </p>
                      <p className="mt-0.5">
                        You cannot send free-form text messages. Send an approved template message
                        from the <strong>Compose &amp; Logs</strong> tab to re-open the conversation
                        window.
                      </p>
                    </div>
                  )}
                </div>
              )}
            </>
          ) : (
            <div className="text-muted-foreground flex h-full items-center justify-center p-8 text-center text-sm">
              Select a conversation from the left to view messages.
            </div>
          )}
        </div>
      </div>
    </Card>
  );
}
