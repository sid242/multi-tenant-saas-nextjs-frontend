import { api } from "@/lib/api/http";

import type { GeoItem, GeoPointLookup, PinDetails } from "./types";

/**
 * Retrieves states.
 * @param signal - Input parameter.
 */
export const getStates = (signal?: AbortSignal): Promise<GeoItem[]> =>
  api.get<GeoItem[]>("/geo/states", { signal });

/**
 * Retrieves children.
 * @param parentId - Input parameter.
 * @param level - Input parameter.
 * @param q - Input parameter.
 * @param signal - Input parameter.
 */
export const getChildren = (
  parentId: number,
  level: number,
  q?: string,
  signal?: AbortSignal,
): Promise<GeoItem[]> =>
  api.get<GeoItem[]>("/geo/children", {
    params: { parentId, level, ...(q ? { q } : {}) },
    signal,
  });

/**
 * Handles lookup pin.
 * @param pin - Input parameter.
 * @param signal - Input parameter.
 */
export const lookupPin = (pin: string, signal?: AbortSignal): Promise<PinDetails> =>
  api.get<PinDetails>(`/geo/pincode/${pin}`, { signal });

/**
 * Handles lookup point.
 * @param lat - Input parameter.
 * @param lng - Input parameter.
 * @param signal - Input parameter.
 */
export const lookupPoint = (
  lat: number,
  lng: number,
  signal?: AbortSignal,
): Promise<GeoPointLookup[]> =>
  api.get<GeoPointLookup[]>("/geo/lookup", {
    params: { lat, lng },
    signal,
  });
