import crypto from 'node:crypto';
import { cookies } from 'next/headers';
import { isSessionJtiRevoked, revokeSessionJti } from '@/lib/payment/store';

export const ADMIN_COOKIE_NAME = 'uufff_admin_session';
export const ADMIN_SESSION_TTL_SECONDS = 8 * 60 * 60; // 8 hours
const SESSION_TTL_MS = ADMIN_SESSION_TTL_SECONDS * 1000;

function getSessionSecret(): string | null {
  const dedicated =
    process.env.AUTH_SECRET?.trim() ||
    process.env.ADMIN_SESSION_SECRET?.trim() ||
    '';
  if (dedicated.length > 0) return dedicated;
  if (process.env.NODE_ENV === 'production') {
    return null;
  }
  const devFallback =
    process.env.ADMIN_PASSWORD_HASH?.trim() ||
    process.env.ADMIN_PASSWORD?.trim() ||
    '';
  return devFallback.length > 0 ? devFallback : null;
}

export function isAdminSessionSecretConfigured(): boolean {
  return getSessionSecret() !== null;
}

export function isAdminPasswordConfigured(): boolean {
  const hash = process.env.ADMIN_PASSWORD_HASH?.trim() ?? '';
  const plain = process.env.ADMIN_PASSWORD ?? '';
  const hasValidHashFormat =
    hash.includes(':') &&
    hash.split(':').length === 2 &&
    hash.split(':')[0].length > 0 &&
    /^[0-9a-fA-F]{128}$/.test(hash.split(':')[1] ?? '');
  return hasValidHashFormat || plain.length > 0;
}

/**
 * Fingerprint of the active admin credential so changing ADMIN_PASSWORD or
 * ADMIN_PASSWORD_HASH immediately invalidates all previously issued sessions.
 */
function getPasswordFingerprint(): string {
  const material =
    process.env.ADMIN_PASSWORD_HASH?.trim() ||
    process.env.ADMIN_PASSWORD ||
    '';
  return crypto
    .createHash('sha256')
    .update(material)
    .digest('hex')
    .slice(0, 16);
}

/**
 * Verifies admin password against either scrypt-hashed ADMIN_PASSWORD_HASH (`salt:128-hex`)
 * or fallback ADMIN_PASSWORD using constant-time comparison.
 */
export function verifyAdminPassword(candidate: string): boolean {
  if (!candidate || typeof candidate !== 'string') return false;

  const hashed = process.env.ADMIN_PASSWORD_HASH?.trim();
  if (hashed && hashed.includes(':')) {
    const parts = hashed.split(':');
    if (parts.length !== 2) return false;
    const [salt, keyHex] = parts;
    if (!salt || !keyHex || !/^[0-9a-fA-F]{128}$/.test(keyHex)) {
      return false;
    }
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

export function getAdminCookieOptions(maxAgeSeconds: number) {
  return {
    httpOnly: true,
    sameSite: 'strict' as const,
    path: '/',
    secure: process.env.NODE_ENV === 'production',
    maxAge: maxAgeSeconds,
  };
}

export function createAdminSessionToken(): string {
  const secret = getSessionSecret();
  if (!secret) {
    throw new Error('Admin session secret is not configured.');
  }
  const jti = crypto.randomBytes(16).toString('hex');
  const pwdFp = getPasswordFingerprint();
  const payload = `admin:${Date.now()}:${jti}:${pwdFp}`;
  const sig = crypto.createHmac('sha256', secret).update(payload).digest('hex');
  return `${payload}.${sig}`;
}

function parseAndVerifyTokenPayload(token: string | undefined): {
  issuedAt: number;
  jti: string;
} | null {
  const secret = getSessionSecret();
  if (!token || !secret || !isAdminPasswordConfigured()) return null;

  const dotIdx = token.lastIndexOf('.');
  if (dotIdx <= 0) return null;

  const payload = token.slice(0, dotIdx);
  const sig = token.slice(dotIdx + 1);

  const parts = payload.split(':');
  if (parts.length !== 4 || parts[0] !== 'admin') return null;

  const issuedAt = Number(parts[1]);
  const jti = parts[2];
  const pwdFp = parts[3];
  if (!Number.isFinite(issuedAt) || !jti || !pwdFp) return null;

  const age = Date.now() - issuedAt;
  if (age < 0 || age > SESSION_TTL_MS) return null;

  const expectedSig = crypto
    .createHmac('sha256', secret)
    .update(payload)
    .digest('hex');

  const a = Buffer.from(sig, 'utf8');
  const b = Buffer.from(expectedSig, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

  const expectedFp = getPasswordFingerprint();
  const fpA = Buffer.from(pwdFp, 'utf8');
  const fpB = Buffer.from(expectedFp, 'utf8');
  if (fpA.length !== fpB.length || !crypto.timingSafeEqual(fpA, fpB)) {
    return null;
  }

  return { issuedAt, jti };
}

export function verifyAdminSessionToken(token: string | undefined): boolean {
  return parseAndVerifyTokenPayload(token) !== null;
}

export async function verifyAdminSessionTokenAsync(
  token: string | undefined
): Promise<boolean> {
  const parsed = parseAndVerifyTokenPayload(token);
  if (!parsed) return false;
  return !(await isSessionJtiRevoked(parsed.jti));
}

export async function revokeAdminSessionToken(
  token: string | undefined
): Promise<void> {
  const parsed = parseAndVerifyTokenPayload(token);
  if (!parsed) return;
  await revokeSessionJti(parsed.jti, parsed.issuedAt + SESSION_TTL_MS);
}

export async function isAdminAuthenticated(): Promise<boolean> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  return verifyAdminSessionTokenAsync(token);
}

function normalizeOrigin(raw: string | undefined): string | null {
  const trimmed = raw?.trim();
  if (!trimmed) return null;
  try {
    const candidate =
      trimmed.startsWith('http://') || trimmed.startsWith('https://')
        ? trimmed
        : `https://${trimmed}`;
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    return parsed.origin;
  } catch {
    return null;
  }
}

export function getTrustedOrigins(): Set<string> {
  const origins = new Set<string>();
  const envCandidates = [
    process.env.NEXT_PUBLIC_SITE_URL,
    process.env.VERCEL_PROJECT_PRODUCTION_URL,
    process.env.VERCEL_URL,
    process.env.VERCEL_BRANCH_URL,
    ...(process.env.TRUSTED_ORIGINS?.split(',') ?? []),
  ];

  for (const candidate of envCandidates) {
    const normalized = normalizeOrigin(candidate);
    if (normalized) origins.add(normalized);
  }
  return origins;
}

/**
 * Strict CSRF protection:
 * - Rejects missing Origin headers on state-changing requests.
 * - Rejects arbitrary x-forwarded-host spoofing (checks Host header only).
 * - Requires Origin to match a trusted canonical origin (production/preview/configured)
 *   or localhost/127.0.0.1 in non-production environments.
 */
export function isSameOriginRequest(req: Request): boolean {
  const originHeader = req.headers.get('origin');
  if (!originHeader) return false;

  let parsedOrigin: URL;
  try {
    parsedOrigin = new URL(originHeader);
  } catch {
    return false;
  }

  if (parsedOrigin.protocol !== 'http:' && parsedOrigin.protocol !== 'https:') {
    return false;
  }

  const host = req.headers.get('host')?.trim();
  if (host && parsedOrigin.host !== host) {
    return false;
  }

  const isLocalDev =
    process.env.NODE_ENV !== 'production' &&
    (parsedOrigin.hostname === 'localhost' ||
      parsedOrigin.hostname === '127.0.0.1');

  if (isLocalDev) {
    return true;
  }

  const trustedOrigins = getTrustedOrigins();
  if (trustedOrigins.has(parsedOrigin.origin)) {
    return true;
  }

  return false;
}
