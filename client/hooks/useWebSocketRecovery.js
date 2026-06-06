'use client';
import { useEffect, useRef, useCallback } from 'react';

export function useWebSocketRecovery({ url, onMessage, onStatusChange }) {
  const wsRef = useRef(null);
  const retryDelay = useRef(1000);
  const maxDelay = 30000;

  const connect = useCallback(() => {
    if (!url) return;
    onStatusChange?.('connecting');

    const ws = new WebSocket(url);
    wsRef.current = ws;

    ws.onopen = () => {
      retryDelay.current = 1000;
      onStatusChange?.('connected');
    };

    ws.onmessage = (e) => {
      try {
        onMessage?.(JSON.parse(e.data));
      } catch {}
    };

    ws.onclose = () => {
      onStatusChange?.('reconnecting');
      setTimeout(() => {
        retryDelay.current = Math.min(retryDelay.current * 2, maxDelay);
        connect();
      }, retryDelay.current);
    };

    ws.onerror = () => ws.close();
  }, [url, onMessage, onStatusChange]);

  useEffect(() => {
    connect();
    return () => wsRef.current?.close();
  }, [connect]);

  return wsRef;
}
