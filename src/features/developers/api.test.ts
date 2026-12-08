import { describe, expect, it, vi } from "vitest";

import { api } from "@/lib/api/http";

import { listWebhookDeliveries, redeliverWebhook } from "./api";

vi.mock("@/lib/api/http", () => ({ api: { get: vi.fn(), post: vi.fn() } }));
describe("Webhook delivery API contract", () => {
  it("maps backend delivery fields without losing status, payload, pagination or cancellation", async () => {
    vi.mocked(api.get).mockResolvedValueOnce({
      items: [
        {
          id: "delivery",
          endpointId: "endpoint",
          eventType: "member.invited",
          status: "FAILED",
          responseStatus: 503,
          responseBodySnippet: "Unavailable",
          attempt: 2,
          durationMs: 80,
          createdAt: "2026-12-08T00:00:00Z",
          updatedAt: "2026-12-08T00:01:00Z",
          payload: { invitation: "sample" },
        },
      ],
      total: 21,
      page: 2,
      limit: 20,
    });
    const signal = new AbortController().signal;
    const page = await listWebhookDeliveries(
      "tenant",
      "endpoint",
      { status: "FAILED", httpStatus: 503, page: 2, limit: 20 },
      signal,
    );
    expect(api.get).toHaveBeenCalledWith(
      "/tenants/tenant/developers/webhooks/endpoint/deliveries",
      { params: { status: "FAILED", httpStatus: 503, page: 2, limit: 20 }, signal },
    );
    expect(page).toMatchObject({
      total: 21,
      page: 2,
      items: [
        {
          event: "member.invited",
          deliveryStatus: "FAILED",
          httpStatus: 503,
          attemptNumber: 2,
          payload: { invitation: "sample" },
        },
      ],
    });
  });
  it("retries a delivery under its owning endpoint", async () => {
    vi.mocked(api.post).mockResolvedValueOnce({ success: true, message: "Queued" });
    await redeliverWebhook("tenant", "endpoint", "delivery");
    expect(api.post).toHaveBeenCalledWith(
      "/tenants/tenant/developers/webhooks/endpoint/deliveries/delivery/redeliver",
    );
  });
});
