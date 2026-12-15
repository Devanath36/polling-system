import type { PollResultsPayload } from '../types/polling';

/**
 * Validates whether an incoming parsed WebSocket message is a PollResultsPayload
 * (filtering out control frames such as `{"type":"pong"}`).
 */
export function isPollResultsPayload(raw: unknown): raw is PollResultsPayload {
  if (!raw || typeof raw !== 'object') return false;
  const candidate = raw as Record<string, unknown>;
  return (
    typeof candidate.poll_id === 'string' &&
    candidate.poll_id.length > 0 &&
    typeof candidate.question === 'string' &&
    (candidate.status === 'active' || candidate.status === 'closed') &&
    typeof candidate.total_votes === 'number' &&
    Array.isArray(candidate.options)
  );
}

/**
 * Guards against out-of-order or stale WebSocket/HTTP snapshots overwriting newer live results.
 * Lifecycle events (`poll.updated`, `poll.closed`, `poll.reopened`) are accepted unless strictly older
 * by timestamp, while vote snapshots additionally prevent total_votes regressions.
 */
export function shouldApplyResultsUpdate(
  prev: PollResultsPayload | null,
  next: PollResultsPayload
): boolean {
  if (!prev) return true;
  if (prev.poll_id !== next.poll_id) return false;

  const prevTs = Date.parse(prev.last_updated);
  const nextTs = Date.parse(next.last_updated);
  const hasValidTimestamps = !Number.isNaN(prevTs) && !Number.isNaN(nextTs);

  if (hasValidTimestamps && nextTs < prevTs) {
    return false;
  }

  const isLifecycleEvent =
    next.event === 'poll.updated' ||
    next.event === 'poll.closed' ||
    next.event === 'poll.reopened';

  if (!isLifecycleEvent) {
    if (next.total_votes < prev.total_votes) {
      return false;
    }
    if (
      next.total_votes === prev.total_votes &&
      hasValidTimestamps &&
      nextTs === prevTs &&
      next.status === prev.status &&
      next.question === prev.question &&
      next.options.length === prev.options.length
    ) {
      return false;
    }
  }

  return true;
}

/**
 * Resolves the WebSocket endpoint URL for a given poll ID from configured env overrides,
 * API base URL, or the current browser origin.
 */
export function buildPollWebSocketUrl(
  pollId: string,
  options?: {
    wsBaseUrl?: string;
    apiBaseUrl?: string;
    location?: { protocol: string; host: string };
  }
): string {
  const encodedId = encodeURIComponent(pollId);
  const explicitWs = options?.wsBaseUrl?.trim();
  if (explicitWs) {
    const normalized = explicitWs.replace(/\/+$/, '');
    if (normalized.endsWith('/api')) {
      return `${normalized}/ws/polls/${encodedId}`;
    }
    return `${normalized}/api/ws/polls/${encodedId}`;
  }

  const apiBase = options?.apiBaseUrl?.trim();
  if (apiBase && /^https?:\/\//i.test(apiBase)) {
    const parsed = new URL(apiBase);
    const wsProtocol = parsed.protocol === 'https:' ? 'wss:' : 'ws:';
    const basePath = parsed.pathname.replace(/\/+$/, '');
    const apiPrefix = basePath.endsWith('/api') ? basePath : `${basePath}/api`;
    return `${wsProtocol}//${parsed.host}${apiPrefix}/ws/polls/${encodedId}`;
  }

  const loc =
    options?.location ??
    (typeof window !== 'undefined'
      ? { protocol: window.location.protocol, host: window.location.host }
      : { protocol: 'http:', host: 'localhost:3000' });
  const wsProtocol = loc.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${wsProtocol}//${loc.host}/api/ws/polls/${encodedId}`;
}
