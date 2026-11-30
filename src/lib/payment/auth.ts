import crypto from 'node:crypto';
import { cookies } from 'next/headers';

export const ADMIN_COOKIE_NAME = 'uufff_admin_session';
const SESSION_TTL_MS = 8 * 60 * 60 * 1000; // 8 hours

function getSessionSecret(): string | null {
  const dedicated =
    process.env.AUTH_SECRET || process.env.ADMIN_SESSION_SECRET || '';
  if (dedicated.length > 0) return dedicated;
  if (process.env.NODE_ENV === 'production') {
    return null;
  }
  const devFallback =
    process.env.ADMIN_PASSWORD_HASH || process.env.ADMIN_PASSWORD || '';
  return devFallback.length > 0 ? devFallback : null;
}

export function isAdminPasswordConfigured(): boolean {
  return Boolean(
    (process.env.ADMIN_PASSWORD_HASH &&
      process.env.ADMIN_PASSWORD_HASH.includes(':')) ||
      (process.env.ADMIN_PASSWORD && process.env.ADMIN_PASSWORD.length > 0)
  );
}

/**
 * Verifies admin password against either scrypt-hashed ADMIN_PASSWORD_HASH (`salt:hex`)
 * or fallback ADMIN_PASSWORD using constant-time comparison.
 */
export function verifyAdminPassword(candidate: string): boolean {
  if (!candidate) return false;

  const hashed = process.env.ADMIN_PASSWORD_HASH;
  if (hashed && hashed.includes(':')) {
    const [salt, keyHex] = hashed.split(':');
    if (!salt || !keyHex) return false;
    try {
      const derived = crypto.scryptSync(candidate, salt, 64);
      const expected = Buffer.from(keyHex, 'hex');
      if (derived.length !== expected.length) return false;
      return crypto.timingSafeEqual(derived, expected);
    } catch {
      return false;
    }
  }

  const expected = process.env.ADMIN_PASSWORD;
  if (!expected) return false;
  const a = Buffer.from(candidate, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function createAdminSessionToken(): string {
  const secret = getSessionSecret();
  if (!secret) {
    throw new Error('Admin session secret is not configured.');
  }
  const payload = `admin:${Date.now()}:${crypto.randomBytes(8).toString('hex')}`;
  const sig = crypto.createHmac('sha256', secret).update(payload).digest('hex');
  return `${payload}.${sig}`;
}

export function verifyAdminSessionToken(token: string | undefined): boolean {
  const secret = getSessionSecret();
  if (!token || !secret || !isAdminPasswordConfigured()) return false;

  const dotIdx = token.lastIndexOf('.');
  if (dotIdx <= 0) return false;

  const payload = token.slice(0, dotIdx);
  const sig = token.slice(dotIdx + 1);

  const parts = payload.split(':');
  if (parts.length < 2 || parts[0] !== 'admin') return false;
  const issuedAt = Number(parts[1]);
  if (!Number.isFinite(issuedAt)) return false;
  const age = Date.now() - issuedAt;
  if (age < 0 || age > SESSION_TTL_MS) return false;

  const expectedSig = crypto
    .createHmac('sha256', secret)
    .update(payload)
    .digest('hex');

  const a = Buffer.from(sig, 'utf8');
  const b = Buffer.from(expectedSig, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export async function isAdminAuthenticated(): Promise<boolean> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  return verifyAdminSessionToken(token);
}

/**
 * CSRF protection: when an Origin header is present, verify it matches the Host header.
 */
export function isSameOriginRequest(req: Request): boolean {
  const origin = req.headers.get('origin');
  if (!origin) return true;
  const host =
    req.headers.get('x-forwarded-host')?.split(',')[0]?.trim() ||
    req.headers.get('host');
  if (!host) return false;
  try {
    const parsed = new URL(origin);
    return parsed.host === host;
  } catch {
    return false;
  }
}
