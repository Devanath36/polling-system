import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import type { PublicUser, UserRecord } from './types.js';

export interface AuthClaims {
  user_id: string;
  email: string;
}

export interface AuthenticatedRequest extends Request {
  user?: AuthClaims;
}

const EPHEMERAL_SECRET = crypto.randomBytes(32).toString('hex');

const INSECURE_EXAMPLES = new Set([
  'secret',
  'changeme',
  'change-me',
  'change-me-in-production',
  'change-me-in-production-32-chars-min',
  'your-secret-key',
  'your_jwt_secret',
  'my_jwt_secret',
  'jwt_secret',
  'dev-secret',
  'my-secret',
]);

export function getJwtSecret(): string {
  const configured = process.env.JWT_SECRET?.trim();
  const isProd = process.env.NODE_ENV === 'production';
  if (configured) {
    if (INSECURE_EXAMPLES.has(configured.toLowerCase())) {
      if (isProd) {
        throw new Error('JWT_SECRET must not use an example placeholder in production');
      }
      return EPHEMERAL_SECRET;
    }
    if (configured.length >= (isProd ? 32 : 16)) {
      return configured;
    }
  }
  return EPHEMERAL_SECRET;
}

function getJwtExpiresInSeconds(): number {
  const raw = (process.env.JWT_EXPIRES_IN || '24h').trim().toLowerCase();
  const match = /^(\d+)([smhd])$/.exec(raw);
  if (!match) return 24 * 60 * 60;
  const amount = Number(match[1]);
  if (amount <= 0) return 24 * 60 * 60;
  const multipliers: Record<string, number> = { s: 1, m: 60, h: 3600, d: 86400 };
  const seconds = amount * multipliers[match[2]];
  return Math.min(Math.max(seconds, 60), 30 * 86400);
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function signToken(user: UserRecord): string {
  return jwt.sign(
    { user_id: user.id, email: user.email },
    getJwtSecret(),
    { algorithm: 'HS256', expiresIn: getJwtExpiresInSeconds() }
  );
}

export function verifyToken(token: string): AuthClaims {
  const decoded = jwt.verify(token, getJwtSecret(), { algorithms: ['HS256'] });
  if (typeof decoded !== 'object' || !decoded || typeof decoded.user_id !== 'string') {
    throw new Error('Invalid token payload');
  }
  return {
    user_id: decoded.user_id,
    email: typeof decoded.email === 'string' ? decoded.email : '',
  };
}

export function sanitizeUser(user: UserRecord): PublicUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    created_at: user.created_at,
  };
}

export function isSecureRequest(req: Request): boolean {
  const proto = req.headers['x-forwarded-proto'];
  if (typeof proto === 'string' && proto.split(',')[0].trim() === 'https') {
    return true;
  }
  return req.secure;
}

export function setAuthCookie(res: Response, req: Request, token: string): void {
  const secure = isSecureRequest(req);
  res.cookie('quorum_auth', token, {
    httpOnly: true,
    secure,
    sameSite: secure ? 'none' : 'lax',
    partitioned: secure,
    maxAge: getJwtExpiresInSeconds() * 1000,
    path: '/',
  });
}

export function clearAuthCookie(res: Response, req: Request): void {
  const secure = isSecureRequest(req);
  res.clearCookie('quorum_auth', {
    httpOnly: true,
    secure,
    sameSite: secure ? 'none' : 'lax',
    partitioned: secure,
    path: '/',
  });
}

export function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  let token = '';
  let usedCookie = false;

  if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    token = authHeader.slice(7).trim();
  } else if (typeof req.cookies?.quorum_auth === 'string' && req.cookies.quorum_auth.length > 0) {
    token = req.cookies.quorum_auth;
    usedCookie = true;
  }

  if (!token) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }

  // CSRF Origin/Referer verification when authenticating via cookie on state-changing requests
  if (usedCookie && ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
    const origin = req.headers.origin;
    const referer = req.headers.referer;
    const host = req.headers['x-forwarded-host'] || req.headers.host;
    const expectedHost = Array.isArray(host) ? host[0] : (host || '').split(',')[0].trim();

    if (origin) {
      if (origin === 'null') {
        res.status(403).json({ error: 'Cross-origin mutation rejected' });
        return;
      }
      try {
        const originHost = new URL(origin).host;
        if (!expectedHost || originHost !== expectedHost) {
          res.status(403).json({ error: 'Cross-origin mutation rejected' });
          return;
        }
      } catch {
        res.status(403).json({ error: 'Invalid origin header' });
        return;
      }
    } else if (referer) {
      try {
        const refererHost = new URL(referer).host;
        if (!expectedHost || refererHost !== expectedHost) {
          res.status(403).json({ error: 'Cross-origin mutation rejected' });
          return;
        }
      } catch {
        res.status(403).json({ error: 'Invalid referer header' });
        return;
      }
    } else {
      res.status(403).json({ error: 'Origin header required for cookie-authenticated mutations' });
      return;
    }
  }

  try {
    req.user = verifyToken(token);
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired authentication token' });
  }
}
