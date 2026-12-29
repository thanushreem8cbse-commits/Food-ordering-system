import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import type { User, UserRole } from '../types.ts';
import { getUserById } from '../db/queries.ts';

const TOKEN_SECRET = process.env['SESSION_SECRET'] || crypto.randomBytes(32).toString('hex');

export interface AuthRequest extends Request {
  dbUser?: User;
}

export function signSessionToken(userId: number, role: UserRole): string {
  const payload = Buffer.from(
    JSON.stringify({ sub: userId, role, exp: Date.now() + 7 * 24 * 3600 * 1000 })
  ).toString('base64url');
  const signature = crypto.createHmac('sha256', TOKEN_SECRET).update(payload).digest('base64url');
  return `${payload}.${signature}`;
}

function verifySessionToken(token: string): { sub: number; role: UserRole } | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, signature] = parts;
  const expected = crypto.createHmac('sha256', TOKEN_SECRET).update(payload).digest('base64url');
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf-8')) as {
      sub: number;
      role: UserRole;
      exp: number;
    };
    if (typeof parsed.sub !== 'number' || Date.now() > parsed.exp) return null;
    return { sub: parsed.sub, role: parsed.role };
  } catch {
    return null;
  }
}

export const requireSessionAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Please sign in to continue.' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  const verified = verifySessionToken(token);
  if (!verified) {
    res.status(401).json({ error: 'Session expired. Please sign in again.' });
    return;
  }

  try {
    const user = await getUserById(verified.sub);
    if (!user) {
      res.status(401).json({ error: 'Account not found.' });
      return;
    }
    req.dbUser = user;
    next();
  } catch (err) {
    console.error('Session lookup failed:', err);
    res.status(500).json({ error: 'Unable to verify session.' });
  }
};
