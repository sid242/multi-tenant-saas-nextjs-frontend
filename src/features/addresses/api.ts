import { api } from "@/lib/api/http";

import type { Address, AddressInput } from "./schemas";

export type AddressScope =
  { kind: "me" } | { kind: "workspace" } | { kind: "member"; memberId: string };

const base = (s: AddressScope) =>
  s.kind === "me"
    ? "/addresses/me"
    : s.kind === "workspace"
      ? "/addresses/workspace"
      : `/addresses/members/${s.memberId}`;

/**
 * Lists addresses.
 */
export const listAddresses = (s: AddressScope, signal?: AbortSignal) =>
  api.get<Address[]>(base(s), { signal });

/**
 * Retrieves address.
 */
export const getAddress = (s: AddressScope, id: string, signal?: AbortSignal) =>
  api.get<Address>(`${base(s)}/${id}`, { signal });

/**
 * Creates address.
 */
export const createAddress = (s: AddressScope, body: AddressInput) =>
  api.post<Address>(base(s), body);

/**
 * Updates address.
 */
export const updateAddress = (s: AddressScope, id: string, body: Partial<AddressInput>) =>
  api.patch<Address>(`${base(s)}/${id}`, body);

/**
 * Deletes address.
 */
export const deleteAddress = (s: AddressScope, id: string) => api.delete(`${base(s)}/${id}`);

/**
 * Sets default address.
 */
export const setDefaultAddress = (s: AddressScope, id: string) =>
  api.post<Address>(`${base(s)}/${id}/default`);
