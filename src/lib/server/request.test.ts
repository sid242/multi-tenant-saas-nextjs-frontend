import { afterEach, expect, it, vi } from "vitest";

import { forwardedClientIp, forwardedHeaders } from "./request";

afterEach(() => vi.unstubAllEnvs());

it("ignores browser-supplied IP headers without a configured ingress", () => {
  vi.stubEnv("CLIENT_IP_TRUSTED_HOPS", "0");
  const req = new Request("http://localhost/api/auth/login", {
    headers: { "x-client-ip": "192.0.2.1", "x-forwarded-for": "192.0.2.1" },
  });
  expect(forwardedHeaders(req)["x-client-ip"]).toBeUndefined();
  expect(forwardedHeaders(req)["x-forwarded-for"]).toBeUndefined();
});

it("takes the edge-appended address from the right and ignores spoofed prefixes", () => {
  vi.stubEnv("CLIENT_IP_TRUSTED_HOPS", "1");
  const req = new Request("http://localhost/", {
    headers: { "x-forwarded-for": "192.0.2.1, 198.51.100.9", "x-client-ip": "192.0.2.2" },
  });
  expect(forwardedHeaders(req)["x-client-ip"]).toBe("198.51.100.9");
  vi.stubEnv("CLIENT_IP_TRUSTED_HOPS", "2");
  expect(
    forwardedClientIp(
      new Request("http://localhost/", {
        headers: { "x-forwarded-for": "192.0.2.1, 198.51.100.9, 10.0.0.1" },
      }),
    ),
  ).toBe("198.51.100.9");
});

it("does not forward malformed or incomplete chains", () => {
  vi.stubEnv("CLIENT_IP_TRUSTED_HOPS", "2");
  expect(
    forwardedClientIp(
      new Request("http://localhost/", { headers: { "x-forwarded-for": "192.0.2.1" } }),
    ),
  ).toBeUndefined();
  vi.stubEnv("CLIENT_IP_TRUSTED_HOPS", "1");
  expect(
    forwardedClientIp(
      new Request("http://localhost/", { headers: { "x-forwarded-for": "invalid" } }),
    ),
  ).toBeUndefined();
});
