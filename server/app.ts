import cookieParser from 'cookie-parser';
import crypto from 'crypto';
import express, { type Express, type Request, type Response } from 'express';
import {
  type AuthenticatedRequest,
  clearAuthCookie,
  hashPassword,
  isSecureRequest,
  requireAuth,
  sanitizeUser,
  setAuthCookie,
  signToken,
  verifyPassword,
} from './auth.js';
import { LivePubSubEngine } from './pubsub.js';
import { createRateLimiter } from './ratelimit.js';
import { PersistentStore, StoreError } from './store.js';

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function validateOptions(raw: unknown): { options?: string[]; error?: string } {
  if (!Array.isArray(raw)) {
    return { error: 'Options must be an array of strings' };
  }
  const seen = new Set<string>();
  const cleaned: string[] = [];
  for (const item of raw) {
    if (typeof item !== 'string') {
      return { error: 'Each option must be text' };
    }
    const trimmed = item.trim();
    if (!trimmed) continue;
    if (trimmed.length > 150) {
      return { error: 'Each option must be 150 characters or fewer' };
    }
    const lower = trimmed.toLowerCase();
    if (seen.has(lower)) {
      return { error: 'Poll options must be unique' };
    }
    seen.add(lower);
    cleaned.push(trimmed);
  }
  if (cleaned.length < 2 || cleaned.length > 10) {
    return { error: 'Please provide between 2 and 10 unique answer options' };
  }
  return { options: cleaned };
}

function resolveParticipantId(req: Request, res: Response): string {
  const existingCookie = req.cookies?.quorum_voter_id;
  if (typeof existingCookie === 'string' && existingCookie.length >= 8 && existingCookie.length <= 128) {
    return existingCookie;
  }
  const headerId = req.headers['x-participant-id'];
  if (typeof headerId === 'string' && headerId.trim().length >= 4 && headerId.trim().length <= 128) {
    return headerId.trim();
  }

  // Derive deterministic fingerprint ID and persist that exact ID in the HttpOnly cookie
  const ip = req.ip || req.socket.remoteAddress || 'unknown';
  const ua = req.headers['user-agent'] || 'unknown';
  const fp = `fp:${crypto.createHash('sha256').update(`${ip}|${ua}`).digest('hex').slice(0, 24)}`;
  const secure = isSecureRequest(req);
  res.cookie('quorum_voter_id', fp, {
    httpOnly: true,
    secure,
    sameSite: secure ? 'none' : 'lax',
    partitioned: secure,
    maxAge: 365 * 24 * 60 * 60 * 1000,
    path: '/',
  });

  return fp;
}

export function buildAllowedOriginChecker() {
  const envOrigins = (process.env.ALLOWED_ORIGINS || 'http://localhost:3000,http://localhost:5173')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  if (process.env.FRONTEND_URL) {
    envOrigins.push(process.env.FRONTEND_URL.trim().replace(/\/+$/, ''));
  }
  if (process.env.APP_URL) {
    envOrigins.push(process.env.APP_URL.trim().replace(/\/+$/, ''));
  }
  const allowSet = new Set(envOrigins);

  return (origin: string | undefined, hostHeader: string | undefined): boolean => {
    if (!origin) return true;
    if (allowSet.has(origin)) return true;
    if (hostHeader) {
      try {
        const parsed = new URL(origin);
        const expectedHost = hostHeader.split(',')[0].trim();
        if (parsed.host === expectedHost) return true;
      } catch {
        return false;
      }
    }
    return false;
  };
}

export function createApiApp(dbPath: string): {
  app: Express;
  store: PersistentStore;
  pubsub: LivePubSubEngine;
  isAllowedOrigin: (origin: string | undefined, hostHeader: string | undefined) => boolean;
} {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '64kb' }));
  app.use(cookieParser());

  const store = new PersistentStore(dbPath);
  const pubsub = new LivePubSubEngine();
  const isAllowedOrigin = buildAllowedOriginChecker();

  app.use('/api', (req, res, next) => {
    const origin = req.headers.origin;
    const host = (req.headers['x-forwarded-host'] as string | undefined) || req.headers.host;
    if (origin && isAllowedOrigin(origin, host)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Credentials', 'true');
      res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type, X-Participant-Id');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    }
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });

  const authLimiter = createRateLimiter(40);
  const voteLimiter = createRateLimiter(120);

  // Health checks
  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'quorum-live-polling',
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/api/health/redis', (_req, res) => {
    res.json({
      status: 'up',
      endpoint: 'in-process-pubsub',
      latency_ms: 0,
    });
  });

  // --- Auth Endpoints ---
  app.post('/api/auth/register', authLimiter, async (req, res) => {
    try {
      const { name, email, password } = req.body ?? {};
      if (typeof name !== 'string' || typeof email !== 'string' || typeof password !== 'string') {
        res.status(400).json({ error: 'Name, email, and password are required' });
        return;
      }
      const trimmedName = name.trim();
      const trimmedEmail = email.trim().toLowerCase();
      if (trimmedName.length < 2 || trimmedName.length > 80) {
        res.status(400).json({ error: 'Name must be between 2 and 80 characters' });
        return;
      }
      if (!isValidEmail(trimmedEmail)) {
        res.status(400).json({ error: 'Please enter a valid email address' });
        return;
      }
      if (password.length < 8 || Buffer.byteLength(password, 'utf8') > 72) {
        res.status(400).json({ error: 'Password must be between 8 and 72 characters' });
        return;
      }

      const passwordHash = await hashPassword(password);
      const user = await store.createUser(trimmedName, trimmedEmail, passwordHash);
      const token = signToken(user);
      setAuthCookie(res, req, token);

      res.status(201).json({
        user: sanitizeUser(user),
        token,
      });
    } catch (err) {
      if (err instanceof StoreError) {
        res.status(err.status).json({ error: err.message });
        return;
      }
      res.status(500).json({ error: 'Failed to create account' });
    }
  });

  app.post('/api/auth/login', authLimiter, async (req, res) => {
    try {
      const { email, password } = req.body ?? {};
      if (typeof email !== 'string' || typeof password !== 'string') {
        res.status(400).json({ error: 'Email and password are required' });
        return;
      }
      const user = store.findUserByEmail(email);
      if (!user) {
        res.status(401).json({ error: 'Invalid email or password' });
        return;
      }
      const valid = await verifyPassword(password, user.password_hash);
      if (!valid) {
        res.status(401).json({ error: 'Invalid email or password' });
        return;
      }

      const token = signToken(user);
      setAuthCookie(res, req, token);
      res.json({
        user: sanitizeUser(user),
        token,
      });
    } catch {
      res.status(500).json({ error: 'Failed to sign in' });
    }
  });

  app.post('/api/auth/logout', (req, res) => {
    clearAuthCookie(res, req);
    res.json({ message: 'Signed out' });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = req.user ? store.findUserById(req.user.user_id) : undefined;
    if (!user) {
      res.status(401).json({ error: 'User not found' });
      return;
    }
    const token = signToken(user);
    res.json({
      user: sanitizeUser(user),
      token,
    });
  });

  // --- Protected Poll Management Endpoints ---
  app.post('/api/polls', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const { question, options } = req.body ?? {};
      if (typeof question !== 'string') {
        res.status(400).json({ error: 'Poll question is required' });
        return;
      }
      const trimmedQuestion = question.trim();
      if (trimmedQuestion.length < 3 || trimmedQuestion.length > 300) {
        res.status(400).json({ error: 'Question must be between 3 and 300 characters' });
        return;
      }
      const optCheck = validateOptions(options);
      if (!optCheck.options) {
        res.status(400).json({ error: optCheck.error });
        return;
      }

      const poll = await store.createPoll(req.user!.user_id, trimmedQuestion, optCheck.options);
      pubsub.reconcilePoll(poll);
      res.status(201).json({ poll });
    } catch (err) {
      if (err instanceof StoreError) {
        res.status(err.status).json({ error: err.message });
        return;
      }
      res.status(500).json({ error: 'Failed to create poll' });
    }
  });

  app.get('/api/polls', requireAuth, (req: AuthenticatedRequest, res) => {
    const polls = store.listPollsByOwner(req.user!.user_id).map((p) => pubsub.hydratePoll(p));
    res.json({ polls });
  });

  app.get('/api/polls/:id', requireAuth, (req: AuthenticatedRequest, res) => {
    const poll = store.findPollById(req.params.id);
    if (!poll) {
      res.status(404).json({ error: 'Poll not found' });
      return;
    }
    if (poll.owner_id !== req.user!.user_id) {
      res.status(403).json({ error: 'You do not have permission to access this poll' });
      return;
    }
    res.json({ poll: pubsub.hydratePoll(poll) });
  });

  app.put('/api/polls/:id', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const { question, options, status } = req.body ?? {};
      if (typeof question !== 'string') {
        res.status(400).json({ error: 'Poll question is required' });
        return;
      }
      const trimmedQuestion = question.trim();
      if (trimmedQuestion.length < 3 || trimmedQuestion.length > 300) {
        res.status(400).json({ error: 'Question must be between 3 and 300 characters' });
        return;
      }
      const optCheck = validateOptions(options);
      if (!optCheck.options) {
        res.status(400).json({ error: optCheck.error });
        return;
      }

      const updated = await store.updatePoll(
        req.params.id,
        req.user!.user_id,
        trimmedQuestion,
        optCheck.options,
        status === 'active' || status === 'closed' ? status : undefined
      );
      pubsub.reconcilePoll(updated);
      pubsub.publish(updated.id, pubsub.buildResultsPayload(updated));
      res.json({ poll: updated });
    } catch (err) {
      if (err instanceof StoreError) {
        res.status(err.status).json({ error: err.message });
        return;
      }
      res.status(500).json({ error: 'Failed to update poll' });
    }
  });

  app.post('/api/polls/:id/close', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const updated = await store.setPollStatus(req.params.id, req.user!.user_id, 'closed');
      pubsub.publish(updated.id, pubsub.buildResultsPayload(updated));
      res.json({ poll: updated });
    } catch (err) {
      if (err instanceof StoreError) {
        res.status(err.status).json({ error: err.message });
        return;
      }
      res.status(500).json({ error: 'Failed to close poll' });
    }
  });

  app.post('/api/polls/:id/reopen', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const updated = await store.setPollStatus(req.params.id, req.user!.user_id, 'active');
      pubsub.publish(updated.id, pubsub.buildResultsPayload(updated));
      res.json({ poll: updated });
    } catch (err) {
      if (err instanceof StoreError) {
        res.status(err.status).json({ error: err.message });
        return;
      }
      res.status(500).json({ error: 'Failed to reopen poll' });
    }
  });

  app.delete('/api/polls/:id', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      await store.deletePoll(req.params.id, req.user!.user_id);
      pubsub.deletePoll(req.params.id);
      res.json({ message: 'Poll deleted' });
    } catch (err) {
      if (err instanceof StoreError) {
        res.status(err.status).json({ error: err.message });
        return;
      }
      res.status(500).json({ error: 'Failed to delete poll' });
    }
  });

  // --- Public Voting & Results Endpoints ---
  app.get('/api/public/polls/:slug', (req, res) => {
    const poll = store.findPollBySlug(req.params.slug);
    if (!poll) {
      res.status(404).json({ error: 'Poll not found' });
      return;
    }
    const participantId = resolveParticipantId(req, res);
    const votedOptionId = store.hasVoted(poll.id, participantId);
    res.json({
      poll: pubsub.hydratePoll(poll),
      has_voted: Boolean(votedOptionId),
      voted_option_id: votedOptionId,
    });
  });

  app.post('/api/public/polls/:slug/vote', voteLimiter, async (req, res) => {
    try {
      const { option_id } = req.body ?? {};
      if (typeof option_id !== 'string' || !option_id.trim()) {
        res.status(400).json({ error: 'option_id is required' });
        return;
      }

      const participantId = resolveParticipantId(req, res);
      const updatedPoll = await store.castVote(req.params.slug, option_id.trim(), participantId);

      // Update live Redis-compatible counters & broadcast via Pub/Sub -> WebSockets
      pubsub.incrementVote(updatedPoll, option_id.trim());
      const results = pubsub.buildResultsPayload(updatedPoll);
      pubsub.publish(updatedPoll.id, results);

      res.status(201).json({
        message: 'Vote recorded successfully',
        voted_option_id: option_id.trim(),
        results,
      });
    } catch (err) {
      if (err instanceof StoreError) {
        res.status(err.status).json({ error: err.message });
        return;
      }
      res.status(500).json({ error: 'Failed to record vote' });
    }
  });

  app.get('/api/polls/:id/results', (req, res) => {
    const poll = store.findPollById(req.params.id) || store.findPollBySlug(req.params.id);
    if (!poll) {
      res.status(404).json({ error: 'Poll not found' });
      return;
    }
    res.json(pubsub.buildResultsPayload(poll));
  });

  return { app, store, pubsub, isAllowedOrigin };
}
