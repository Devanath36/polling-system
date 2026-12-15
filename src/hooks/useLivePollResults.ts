import { useCallback, useEffect, useRef, useState } from 'react';
import { API_BASE_URL, WS_BASE_URL, extractErrorMessage, pollsApi } from '../services/api';
import type { PollResultsPayload } from '../types/polling';
import { buildPollWebSocketUrl, isPollResultsPayload, shouldApplyResultsUpdate } from '../utils/realtime';

export type SocketStatus = 'connecting' | 'connected' | 'reconnecting' | 'error';

interface UseLivePollResultsOptions {
  initialResults?: PollResultsPayload | null;
  onEvent?: (payload: PollResultsPayload) => void;
}

export function useLivePollResults(
  pollId: string | undefined,
  options?: UseLivePollResultsOptions
) {
  const [results, setResults] = useState<PollResultsPayload | null>(options?.initialResults ?? null);
  const [loading, setLoading] = useState(Boolean(pollId) && !options?.initialResults);
  const [error, setError] = useState<string | null>(null);
  const [wsStatus, setWsStatus] = useState<SocketStatus>('connecting');

  const retryRef = useRef<number>(0);
  const wsRef = useRef<WebSocket | null>(null);
  const onEventRef = useRef(options?.onEvent);
  onEventRef.current = options?.onEvent;

  const applyPayload = useCallback((incoming: PollResultsPayload) => {
    setResults((prev) => {
      if (!shouldApplyResultsUpdate(prev, incoming)) {
        return prev;
      }
      return incoming;
    });
    onEventRef.current?.(incoming);
  }, []);

  useEffect(() => {
    if (options?.initialResults && (!pollId || options.initialResults.poll_id === pollId)) {
      applyPayload(options.initialResults);
      setLoading(false);
    }
  }, [options?.initialResults, pollId, applyPayload]);

  const refreshSnapshot = useCallback(async () => {
    if (!pollId) return;
    try {
      const data = await pollsApi.getResults(pollId);
      applyPayload(data);
      setError(null);
      setLoading(false);
    } catch (err) {
      setError(extractErrorMessage(err, 'Unable to load poll results'));
      setLoading(false);
    }
  }, [pollId, applyPayload]);

  useEffect(() => {
    if (!pollId) {
      setResults(null);
      setError(null);
      setLoading(false);
      return;
    }

    setResults((prev) => (prev?.poll_id === pollId ? prev : null));
    setError(null);
    setLoading(true);

    let disposed = false;
    let reconnectTimer: number | null = null;
    let heartbeatTimer: number | null = null;
    retryRef.current = 0;

    const closeActiveSocket = () => {
      if (heartbeatTimer !== null) {
        window.clearInterval(heartbeatTimer);
        heartbeatTimer = null;
      }
      const active = wsRef.current;
      if (active) {
        wsRef.current = null;
        if (active.readyState === WebSocket.OPEN || active.readyState === WebSocket.CONNECTING) {
          active.close();
        }
      }
    };

    const fetchInitial = async () => {
      try {
        const data = await pollsApi.getResults(pollId);
        if (!disposed) {
          applyPayload(data);
          setError(null);
          setLoading(false);
        }
      } catch (err) {
        if (!disposed) {
          setError(extractErrorMessage(err, 'Unable to load poll results'));
          setLoading(false);
        }
      }
    };

    const connectSocket = () => {
      if (disposed) return;
      closeActiveSocket();

      const wsUrl = buildPollWebSocketUrl(pollId, {
        wsBaseUrl: WS_BASE_URL,
        apiBaseUrl: API_BASE_URL,
      });

      setWsStatus(retryRef.current > 0 ? 'reconnecting' : 'connecting');
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        if (disposed || wsRef.current !== ws) {
          ws.close();
          return;
        }
        retryRef.current = 0;
        setWsStatus('connected');

        heartbeatTimer = window.setInterval(() => {
          if (ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({ type: 'ping' }));
          }
        }, 25_000);
      };

      ws.onmessage = (event) => {
        if (disposed || wsRef.current !== ws) return;
        try {
          const parsed: unknown = JSON.parse(event.data);
          if (!isPollResultsPayload(parsed)) {
            return;
          }
          applyPayload(parsed);
          setError(null);
          setLoading(false);
        } catch {
          // Ignore malformed frame
        }
      };

      ws.onerror = () => {
        if (!disposed && wsRef.current === ws) {
          setWsStatus(retryRef.current >= 4 ? 'error' : 'reconnecting');
        }
      };

      ws.onclose = () => {
        if (heartbeatTimer !== null) {
          window.clearInterval(heartbeatTimer);
          heartbeatTimer = null;
        }
        if (disposed || wsRef.current !== ws) return;
        wsRef.current = null;

        const attempt = retryRef.current;
        retryRef.current = attempt + 1;
        const delayMs = Math.min(1000 * Math.pow(1.6, attempt), 10_000);
        setWsStatus(attempt >= 4 ? 'error' : 'reconnecting');
        reconnectTimer = window.setTimeout(() => {
          void fetchInitial();
          connectSocket();
        }, delayMs);
      };
    };

    void fetchInitial();
    connectSocket();

    return () => {
      disposed = true;
      if (reconnectTimer !== null) {
        window.clearTimeout(reconnectTimer);
      }
      closeActiveSocket();
    };
  }, [pollId, applyPayload]);

  return { results, setResults: applyPayload, refreshSnapshot, loading, error, wsStatus };
}
