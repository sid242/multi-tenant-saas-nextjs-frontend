"use client";

import { useEffect, useRef } from "react";

export interface SseOptions<T = unknown> {
  enabled?: boolean;
  onMessage?: (data: T) => void;
  onError?: (err: Event) => void;
  onOpen?: (e: Event) => void;
  eventListeners?: Record<string, (payload: unknown) => void>;
}

/**
 * Universal Server-Sent Events (SSE) hook for real-time unidirectional streaming.
 * Uses latest-callback refs so inline listener objects never thrash the EventSource connection.
 */
export function useServerSentEvents(url: string | null | undefined, options: SseOptions = {}) {
  const { enabled = true, onMessage, onError, onOpen, eventListeners } = options;

  const onMessageRef = useRef(onMessage);
  const onErrorRef = useRef(onError);
  const onOpenRef = useRef(onOpen);
  const listenersRef = useRef(eventListeners);

  useEffect(() => {
    onMessageRef.current = onMessage;
    onErrorRef.current = onError;
    onOpenRef.current = onOpen;
    listenersRef.current = eventListeners;
  });

  const eventNamesKey = Object.keys(eventListeners ?? {})
    .sort()
    .join(",");

  useEffect(() => {
    if (!enabled || !url) return;

    let source: EventSource | null = null;
    try {
      source = new EventSource(url, { withCredentials: true });
    } catch {
      return;
    }

    source.onopen = (e) => {
      onOpenRef.current?.(e);
    };

    source.onerror = (e) => {
      onErrorRef.current?.(e);
    };

    source.onmessage = (e) => {
      const handler = onMessageRef.current;
      if (!handler) return;
      try {
        const parsed: unknown = JSON.parse(e?.data);
        handler(parsed as Parameters<NonNullable<typeof onMessage>>[0]);
      } catch {
        handler(e?.data as Parameters<NonNullable<typeof onMessage>>[0]);
      }
    };

    const cleanups: (() => void)[] = [];
    const registeredNames = eventNamesKey ? eventNamesKey.split(",") : [];
    for (const eventName of registeredNames) {
      const listener = (event: MessageEvent) => {
        const handler = listenersRef.current?.[eventName];
        if (!handler) return;
        try {
          const parsed: unknown = JSON.parse(event?.data);
          handler(parsed);
        } catch {
          handler(event?.data);
        }
      };
      source.addEventListener(eventName, listener);
      cleanups.push(() => source?.removeEventListener(eventName, listener));
    }

    return () => {
      for (const cleanup of cleanups) {
        cleanup();
      }
      source?.close?.();
    };
  }, [url, enabled, eventNamesKey]);
}
