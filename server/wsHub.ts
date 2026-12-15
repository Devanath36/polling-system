import type { IncomingMessage, Server } from 'http';
import { WebSocket, WebSocketServer } from 'ws';
import type { LivePubSubEngine } from './pubsub.js';
import type { PersistentStore } from './store.js';
import type { PollResultsPayload } from './types.js';

export function attachWebSocketHub(
  httpServer: Server,
  store: PersistentStore,
  pubsub: LivePubSubEngine,
  isAllowedOrigin: (origin: string | undefined, hostHeader: string | undefined) => boolean
): WebSocketServer {
  const wss = new WebSocketServer({ noServer: true });
  const roomClients = new Map<string, Set<WebSocket>>();
  const roomUnsubs = new Map<string, () => void>();

  const heartbeat = setInterval(() => {
    wss.clients.forEach((ws) => {
      const socket = ws as WebSocket & { isAlive?: boolean };
      if (socket.isAlive === false) {
        socket.terminate();
        return;
      }
      socket.isAlive = false;
      socket.ping();
    });
  }, 30_000);
  heartbeat.unref();

  wss.on('close', () => clearInterval(heartbeat));
  httpServer.on('close', () => wss.close());

  httpServer.on('upgrade', (req: IncomingMessage, socket, head) => {
    const urlPath = (req.url || '').split('?')[0];
    const matchById = urlPath.match(/^\/api\/ws\/polls\/([^/]+)$/);
    const matchBySlug = urlPath.match(/^\/api\/ws\/polls\/slug\/([^/]+)$/);

    if (!matchById && !matchBySlug) {
      return;
    }

    const origin = req.headers.origin;
    const host = (req.headers['x-forwarded-host'] as string | undefined) || req.headers.host;
    if (!isAllowedOrigin(origin, host)) {
      socket.write('HTTP/1.1 403 Forbidden\r\n\r\n');
      socket.destroy();
      return;
    }

    const poll = matchBySlug
      ? store.findPollBySlug(decodeURIComponent(matchBySlug[1]))
      : store.findPollById(decodeURIComponent(matchById![1]));

    if (!poll) {
      socket.write('HTTP/1.1 404 Not Found\r\n\r\n');
      socket.destroy();
      return;
    }

    wss.handleUpgrade(req, socket, head, (ws) => {
      const liveSocket = ws as WebSocket & { isAlive?: boolean };
      liveSocket.isAlive = true;
      liveSocket.on('pong', () => {
        liveSocket.isAlive = true;
      });

      const pollId = poll.id;
      let set = roomClients.get(pollId);
      if (!set) {
        set = new Set();
        roomClients.set(pollId, set);
        const unsub = pubsub.subscribe(pollId, (payload: PollResultsPayload) => {
          const message = JSON.stringify(payload);
          const clients = roomClients.get(pollId);
          if (!clients) return;
          for (const client of clients) {
            if (client.readyState === WebSocket.OPEN) {
              client.send(message);
            }
          }
        });
        roomUnsubs.set(pollId, unsub);
      }
      set.add(liveSocket);

      // Send immediate initial state snapshot
      const initial = pubsub.buildResultsPayload(poll);
      liveSocket.send(JSON.stringify(initial));

      liveSocket.on('close', () => {
        const currentSet = roomClients.get(pollId);
        if (!currentSet) return;
        currentSet.delete(liveSocket);
        if (currentSet.size === 0) {
          roomClients.delete(pollId);
          const unsub = roomUnsubs.get(pollId);
          if (unsub) {
            unsub();
            roomUnsubs.delete(pollId);
          }
        }
      });
    });
  });

  return wss;
}
