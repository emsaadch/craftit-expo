import { useEffect, useRef, useCallback } from "react";
import EventSource from "react-native-sse";
import * as SecureStore from "expo-secure-store";

/**
 * Generic SSE connection hook for React Native.
 * Opens an SSE stream on mount, calls onMessage on each event,
 * reconnects automatically with exponential backoff.
 * Cleans up on unmount.
 *
 * @param {string|null} url - SSE endpoint URL (null = disabled)
 * @param {function} onMessage - Called with each SSE event object { type, data }
 * @param {boolean} enabled - Whether the connection should be active
 */
export function useSSE(url, onMessage, { enabled = true } = {}) {
  const esRef = useRef(null);
  const reconnectTimerRef = useRef(null);
  const reconnectDelayRef = useRef(1000); // Start at 1 second
  const mountedRef = useRef(true);
  const enabledRef = useRef(enabled);
  const urlRef = useRef(url);
  const onMessageRef = useRef(onMessage);

  useEffect(() => {
    enabledRef.current = enabled;
    urlRef.current = url;
    onMessageRef.current = onMessage;
  }, [enabled, onMessage, url]);

  const connect = useCallback(async () => {
    if (!urlRef.current || !enabledRef.current || !mountedRef.current) return;

    const activeUrl = urlRef.current;

    // Get access token for auth header
    const token = await SecureStore.getItemAsync("accessToken");

    // For mobile SSE endpoints, avoid connecting without Bearer token.
    if (!token) {
      const delay = Math.min(reconnectDelayRef.current, 30000);
      reconnectDelayRef.current = delay * 2;

      reconnectTimerRef.current = setTimeout(() => {
        if (mountedRef.current && enabledRef.current) connect();
      }, delay);
      return;
    }

    const headers = token ? { Authorization: `Bearer ${token}` } : {};

    const es = new EventSource(activeUrl, { headers });

    es.addEventListener("message", (event) => {
      if (!mountedRef.current) return;
      try {
        const parsed =
          typeof event.data === "string" ? JSON.parse(event.data) : event.data;
        onMessageRef.current(parsed);
      } catch (_) {
        onMessageRef.current({ type: "raw", data: event.data });
      }
      // Reset backoff on successful message
      reconnectDelayRef.current = 1000;
    });

    // Handle named events (new_message, SESSION_INVALIDATED, etc.)
    es.addEventListener("new_message", (event) => {
      if (!mountedRef.current) return;
      try {
        const parsed = JSON.parse(event.data);
        onMessageRef.current({ type: "new_message", message: parsed });
      } catch (_) {}
    });

    es.addEventListener("SESSION_INVALIDATED", (event) => {
      if (!mountedRef.current) return;
      try {
        const parsed = JSON.parse(event.data);
        onMessageRef.current({ type: "SESSION_INVALIDATED", ...parsed });
      } catch (_) {
        onMessageRef.current({ type: "SESSION_INVALIDATED" });
      }
    });

    es.addEventListener("error", (event) => {
      if (!mountedRef.current) return;
      es.close();
      esRef.current = null;

      const rawError = String(event?.message || event?.data || "");
      const isUnauthorized = /(^|\b)(401|unauthorized)(\b|$)/i.test(rawError);
      if (isUnauthorized) {
        onMessageRef.current({ type: "SSE_UNAUTHORIZED", status: 401 });
        return;
      }

      // Exponential backoff — cap at 30 seconds
      const delay = Math.min(reconnectDelayRef.current, 30000);
      reconnectDelayRef.current = delay * 2;

      reconnectTimerRef.current = setTimeout(() => {
        if (
          mountedRef.current &&
          enabledRef.current &&
          urlRef.current === activeUrl
        ) {
          connect();
        }
      }, delay);
    });

    esRef.current = es;
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    connect();

    return () => {
      mountedRef.current = false;
      clearTimeout(reconnectTimerRef.current);
      if (esRef.current) {
        esRef.current.close();
        esRef.current = null;
      }
    };
  }, [connect]);
}
