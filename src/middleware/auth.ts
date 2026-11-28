import crypto from 'crypto';
import { NextFunction, Request, Response } from 'express';
import { DecodedIdToken } from 'firebase-admin/auth';
import { adminAuth } from '../lib/firebase-admin.ts';
import { getOrCreateUser } from '../db/users.ts';

export interface AppUserRecord {
  id: number;
  uid: string;
  email: string;
  displayName: string | null;
  photoUrl: string | null;
  role: string;
  permissions: string[] | null;
  isActive: boolean;
}

export interface AuthRequest extends Request {
  user?: DecodedIdToken;
  dbUser?: AppUserRecord;
  adminSession?: { email: string; role: string; permissions: string[] };
}

// Ephemeral signing secret fallback if SESSION_SECRET is not provided in env
const RUNTIME_SESSION_SECRET =
  process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

export function signAdminSessionToken(payload: {
  email: string;
  role: string;
  permissions: string[];
}): string {
  const data = {
    ...payload,
    exp: Date.now() + 1000 * 60 * 60 * 12, // 12 hours
  };
  const encoded = Buffer.from(JSON.stringify(data), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', RUNTIME_SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  return `va_adm.${encoded}.${sig}`;
}

export function verifyAdminSessionToken(
  token: string
): { email: string; role: string; permissions: string[] } | null {
  if (!token.startsWith('va_adm.')) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [, encoded, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', RUNTIME_SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
    if (!parsed.exp || Date.now() > parsed.exp) return null;
    return {
      email: String(parsed.email),
      role: String(parsed.role),
      permissions: Array.isArray(parsed.permissions) ? parsed.permissions : ['all'],
    };
  } catch {
    return null;
  }
}

export const optionalAuth = async (
  req: AuthRequest,
  _res: Response,
  next: NextFunction
) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next();
  }
  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) return next();

  if (token.startsWith('va_adm.')) {
    const adminSession = verifyAdminSessionToken(token);
    if (adminSession) {
      req.adminSession = adminSession;
    }
    return next();
  }

  try {
    const decoded = await adminAuth.verifyIdToken(token);
    req.user = decoded;
    if (decoded.email) {
      req.dbUser = await getOrCreateUser(
        decoded.uid,
        decoded.email,
        decoded.name ?? null,
        decoded.picture ?? null
      );
    }
  } catch {
    // Ignore invalid optional token
  }
  return next();
};

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  const token = authHeader.slice('Bearer '.length).trim();

  if (token.startsWith('va_adm.')) {
    const adminSession = verifyAdminSessionToken(token);
    if (!adminSession) {
      return res.status(401).json({ error: 'Invalid or expired admin session' });
    }
    req.adminSession = adminSession;
    return next();
  }

  try {
    const decodedToken = await adminAuth.verifyIdToken(token);
    req.user = decodedToken;
    if (!decodedToken.email) {
      return res.status(401).json({ error: 'Account email is required' });
    }
    const dbUser = await getOrCreateUser(
      decodedToken.uid,
      decodedToken.email,
      decodedToken.name ?? null,
      decodedToken.picture ?? null
    );
    if (!dbUser.isActive) {
      return res.status(403).json({ error: 'Account is deactivated' });
    }
    req.dbUser = dbUser;
    return next();
  } catch (error) {
    console.error('Error verifying Firebase ID token:', error);
    return res.status(401).json({ error: 'Invalid authentication token' });
  }
};

export const requireAdmin = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  await requireAuth(req, res, async () => {
    if (req.adminSession && (req.adminSession.role === 'admin' || req.adminSession.role === 'staff')) {
      return next();
    }
    if (req.dbUser && (req.dbUser.role === 'admin' || req.dbUser.role === 'staff')) {
      return next();
    }
    return res.status(403).json({ error: 'Administrator privileges required' });
  });
};
