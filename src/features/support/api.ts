import { api } from "@/lib/api/http";

import type {
  AddTicketMessageInput,
  CreateFeedbackInput,
  CreateTicketInput,
  FeedbackItem,
  SupportTicket,
  SupportTicketMessage,
  TicketDetailsResponse,
  UpdateTicketInput,
} from "./types";

// ─── Tenant Support API ──────────────────────────────────────────────────────

/**
 * Lists tenant tickets.
 * @param tenantId - Input parameter.
 * @param status - Input parameter.
 */
export const listTenantTickets = (tenantId: string, status?: string) => {
  const query = status ? `?status=${encodeURIComponent(status)}` : "";
  return api.get<SupportTicket[]>(`/tenants/${tenantId}/support/tickets${query}`);
};

/**
 * Creates tenant ticket.
 * @param tenantId - Input parameter.
 * @param input - Input parameter.
 */
export const createTenantTicket = (tenantId: string, input: CreateTicketInput) =>
  api.post<SupportTicket>(`/tenants/${tenantId}/support/tickets`, input);

/**
 * Retrieves ticket details.
 * @param tenantId - Input parameter.
 * @param ticketId - Input parameter.
 */
export const getTicketDetails = (tenantId: string, ticketId: string) =>
  api.get<TicketDetailsResponse>(`/tenants/${tenantId}/support/tickets/${ticketId}`);

/**
 * Adds ticket message.
 * @param tenantId - Input parameter.
 * @param ticketId - Input parameter.
 * @param input - Input parameter.
 */
export const addTicketMessage = (
  tenantId: string,
  ticketId: string,
  input: AddTicketMessageInput,
) =>
  api.post<SupportTicketMessage>(
    `/tenants/${tenantId}/support/tickets/${ticketId}/messages`,
    input,
  );

/**
 * Updates tenant ticket.
 * @param tenantId - Input parameter.
 * @param ticketId - Input parameter.
 * @param input - Input parameter.
 */
export const updateTenantTicket = (tenantId: string, ticketId: string, input: UpdateTicketInput) =>
  api.patch<SupportTicket>(`/tenants/${tenantId}/support/tickets/${ticketId}`, input);

// ─── Feedback API ────────────────────────────────────────────────────────────

/**
 * Handles submit feedback.
 * @param input - Input parameter.
 */
export const submitFeedback = (input: CreateFeedbackInput) =>
  api.post<FeedbackItem>("/feedback", input);

// ─── Platform Support Queue API ──────────────────────────────────────────────

/**
 * Lists platform tickets.
 * @param status - Input parameter.
 */
export const listPlatformTickets = (status?: string) => {
  const query = status ? `?status=${encodeURIComponent(status)}` : "";
  return api.get<SupportTicket[]>(`/platform/support/tickets${query}`);
};

/**
 * Lists platform feedback.
 * @param limit - Input parameter.
 */
export const listPlatformFeedback = (limit = 50) =>
  api.get<FeedbackItem[]>(`/platform/support/feedback?limit=${limit}`);
