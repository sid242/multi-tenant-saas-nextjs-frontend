import { queryOptions, useQuery } from "@tanstack/react-query";

import * as api from "./api";
import { geoKeys } from "./keys";
import type { GeoItem, GeoPointLookup, PinDetails } from "./types";

const STALE_TIME_24H = 1000 * 60 * 60 * 24;

/** Handles countries query options. */
export const countriesQueryOptions = () =>
  queryOptions<GeoItem[]>({
    queryKey: geoKeys.countries(),
    queryFn: ({ signal }) => api.getCountries(signal),
    staleTime: STALE_TIME_24H,
  });

/** Handles states query options. */
export const statesQueryOptions = () =>
  queryOptions<GeoItem[]>({
    queryKey: geoKeys.states(),
    queryFn: ({ signal }) => api.getStates(signal),
    staleTime: STALE_TIME_24H,
  });

/**
 * Handles children query options.
 */
export const childrenQueryOptions = (parentId?: number | null, level?: number | null, q?: string) =>
  queryOptions<GeoItem[]>({
    queryKey: geoKeys.children(parentId, level, q),
    queryFn: ({ signal }) => {
      if (!parentId || !level) return Promise.resolve([]);
      return api.getChildren(parentId, level, q, signal);
    },
    enabled: Boolean(parentId && level),
    staleTime: STALE_TIME_24H,
  });

/**
 * Handles pin query options.
 */
export const pinQueryOptions = (pin?: string) =>
  queryOptions<PinDetails | null>({
    queryKey: geoKeys.pin(pin ?? ""),
    queryFn: ({ signal }) => {
      if (!pin || !/^[1-9]\d{5}$/.test(pin)) return Promise.resolve(null);
      return api.lookupPin(pin, signal);
    },
    enabled: Boolean(pin && /^[1-9]\d{5}$/.test(pin)),
    staleTime: STALE_TIME_24H,
  });

/**
 * Handles point lookup query options.
 */
export const pointLookupQueryOptions = (lat?: number | null, lng?: number | null) =>
  queryOptions<GeoPointLookup[]>({
    queryKey: geoKeys.point(lat ?? 0, lng ?? 0),
    queryFn: ({ signal }) => {
      if (lat === undefined || lat === null || lng === undefined || lng === null) {
        return Promise.resolve([]);
      }
      return api.lookupPoint(lat, lng, signal);
    },
    enabled: lat !== undefined && lat !== null && lng !== undefined && lng !== null,
    staleTime: STALE_TIME_24H,
  });

/** React hook for geo countries. */
export function useGeoCountries() {
  return useQuery(countriesQueryOptions());
}

/** React hook for geo states. */
export function useGeoStates() {
  return useQuery(statesQueryOptions());
}

/**
 * React hook for geo children.
 */
export function useGeoChildren(
  parentId?: number | null,
  level?: number | null,
  q?: string,
  options?: { enabled?: boolean },
) {
  return useQuery({
    ...childrenQueryOptions(parentId, level, q),
    enabled: Boolean(parentId && level && (options?.enabled ?? true)),
  });
}

/**
 * React hook for geo pin.
 */
export function useGeoPin(pin?: string, options?: { enabled?: boolean }) {
  return useQuery({
    ...pinQueryOptions(pin),
    enabled: Boolean(pin && /^[1-9]\d{5}$/.test(pin) && (options?.enabled ?? true)),
  });
}
