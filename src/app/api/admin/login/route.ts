import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import {
  ADMIN_COOKIE_NAME,
  ADMIN_SESSION_TTL_SECONDS,
  createAdminSessionToken,
  getAdminCookieOptions,
  isAdminPasswordConfigured,
  isAdminSessionSecretConfigured,
  isSameOriginRequest,
  revokeAdminSessionToken,
  verifyAdminPassword,
} from '@/lib/payment/auth';
import {
  appendAuditLog,
  checkAdminLoginRateLimitDistributed,
  getTrustedClientIp,
} from '@/lib/payment/store';

const NO_STORE_HEADERS = {
  'Cache-Control': 'private, no-store',
};

export async function POST(req: Request) {
  if (!isSameOriginRequest(req)) {
    return NextResponse.json(
      { error: 'Forbidden.' },
      { status: 403, headers: NO_STORE_HEADERS }
    );
  }

  if (!isAdminPasswordConfigured() || !isAdminSessionSecretConfigured()) {
    return NextResponse.json(
      { error: 'Admin authentication is not configured on the server.' },
      { status: 503, headers: NO_STORE_HEADERS }
    );
  }

  try {
    const ip = getTrustedClientIp(req);
    const allowed = await checkAdminLoginRateLimitDistributed(ip);
    if (!allowed) {
      return NextResponse.json(
        { error: 'Too many login attempts. Please try again in 15 minutes.' },
        { status: 429, headers: NO_STORE_HEADERS }
      );
    }

    let body: { password?: unknown };
    try {
      body = (await req.json()) as { password?: unknown };
    } catch {
      return NextResponse.json(
        { error: 'Invalid JSON request body.' },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    if (typeof body !== 'object' || body === null) {
      return NextResponse.json(
        { error: 'Invalid request body.' },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const password = typeof body.password === 'string' ? body.password : '';
    if (!verifyAdminPassword(password)) {
      await appendAuditLog(
        'ADMIN_LOGIN_FAILED',
        'system',
        'ADMIN',
        `Failed admin login attempt from ${ip}`
      );
      return NextResponse.json(
        { error: 'Invalid admin password.' },
        { status: 401, headers: NO_STORE_HEADERS }
      );
    }

    const token = createAdminSessionToken();
    await appendAuditLog(
      'ADMIN_LOGIN_SUCCESS',
      'admin',
      'ADMIN',
      `Admin signed in from ${ip}`
    );

    const res = NextResponse.json({ ok: true }, { headers: NO_STORE_HEADERS });
    res.cookies.set(
      ADMIN_COOKIE_NAME,
      token,
      getAdminCookieOptions(ADMIN_SESSION_TTL_SECONDS)
    );
    return res;
  } catch {
    return NextResponse.json(
      { error: 'Unable to process login request.' },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}

export async function DELETE(req: Request) {
  if (!isSameOriginRequest(req)) {
    return NextResponse.json(
      { error: 'Forbidden.' },
      { status: 403, headers: NO_STORE_HEADERS }
    );
  }

  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
    if (token) {
      await revokeAdminSessionToken(token);
      await appendAuditLog(
        'ADMIN_LOGOUT',
        'admin',
        'ADMIN',
        'Admin signed out and session revoked'
      );
    }

    const res = NextResponse.json({ ok: true }, { headers: NO_STORE_HEADERS });
    res.cookies.set(ADMIN_COOKIE_NAME, '', getAdminCookieOptions(0));
    return res;
  } catch {
    return NextResponse.json(
      { error: 'Unable to process logout request.' },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
