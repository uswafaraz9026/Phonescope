import type { Request, Response, NextFunction } from 'express';
import type { DecodedIdToken } from 'firebase-admin/auth';
import { eq } from 'drizzle-orm';
import { adminAuth } from '../lib/firebase-admin.ts';
import { db } from '../db/index.ts';
import { users } from '../db/schema.ts';

export interface DbUser {
  id: number;
  uid: string;
  email: string;
  displayName: string;
  role: string;
  avatarUrl: string | null;
}

export interface AuthRequest extends Request {
  user?: DecodedIdToken;
  dbUser?: DbUser;
}

function isBootstrapAdmin(email: string): boolean {
  const configured = (process.env['INITIAL_ADMIN_EMAIL'] ?? '').trim().toLowerCase();
  if (!configured || !email) return false;
  return email.toLowerCase() === configured;
}

export async function syncUserFromToken(token: DecodedIdToken): Promise<DbUser> {
  const email = token.email ?? '';
  const displayName =
    token.name || (email ? email.split('@')[0] : 'Reader');
  const avatarUrl = token.picture ?? null;
  const shouldBeAdmin = isBootstrapAdmin(email);

  try {
    const existing = await db
      .select()
      .from(users)
      .where(eq(users.uid, token.uid))
      .limit(1);

    if (existing[0]) {
      const row = existing[0];
      const targetRole = shouldBeAdmin ? 'admin' : row.role;
      const updated = await db
        .update(users)
        .set({
          email,
          displayName: row.displayName || displayName,
          avatarUrl,
          role: targetRole,
          updatedAt: new Date(),
        })
        .where(eq(users.uid, token.uid))
        .returning({
          id: users.id,
          uid: users.uid,
          email: users.email,
          displayName: users.displayName,
          role: users.role,
          avatarUrl: users.avatarUrl,
        });
      return updated[0];
    }

    const inserted = await db
      .insert(users)
      .values({
        uid: token.uid,
        email,
        displayName,
        avatarUrl,
        role: shouldBeAdmin ? 'admin' : 'user',
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: { email, avatarUrl, updatedAt: new Date() },
      })
      .returning({
        id: users.id,
        uid: users.uid,
        email: users.email,
        displayName: users.displayName,
        role: users.role,
        avatarUrl: users.avatarUrl,
      });
    return inserted[0];
  } catch (error) {
    console.error('Database user sync failed:', error);
    throw new Error('Unable to synchronize account profile.', { cause: error });
  }
}

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Authentication token is empty.' });
    return;
  }

  try {
    const decoded = await adminAuth.verifyIdToken(token);
    req.user = decoded;
    req.dbUser = await syncUserFromToken(decoded);
    next();
  } catch (error) {
    console.error('Auth verification failed:', error);
    res.status(401).json({ error: 'Invalid or expired session token.' });
  }
};

export const optionalAuth = async (
  req: AuthRequest,
  _res: Response,
  next: NextFunction
): Promise<void> => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    next();
    return;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    next();
    return;
  }
  try {
    const decoded = await adminAuth.verifyIdToken(token);
    req.user = decoded;
    req.dbUser = await syncUserFromToken(decoded);
  } catch {
    // Proceed unauthenticated for optional routes
  }
  next();
};

export const requireAdmin = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  await requireAuth(req, res, () => {
    if (!req.dbUser || (req.dbUser.role !== 'admin' && req.dbUser.role !== 'editor')) {
      res.status(403).json({ error: 'Administrator access required.' });
      return;
    }
    next();
  });
};

export const requireSuperAdmin = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  await requireAuth(req, res, () => {
    if (!req.dbUser || req.dbUser.role !== 'admin') {
      res.status(403).json({ error: 'Full administrator role required.' });
      return;
    }
    next();
  });
};
