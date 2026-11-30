import crypto from 'node:crypto';
import { cookies } from 'next/headers';
import type { OrderRecord } from '@/lib/payment/types';

export const ORDER_COOKIE_NAME = 'uufff_order_session';

function getOrderHmacSecret(): string {
  const secret =
    process.env.ORDER_COOKIE_SECRET ||
    process.env.AUTH_SECRET ||
    process.env.ADMIN_SESSION_SECRET;
  if (secret) return secret;
  if (process.env.NODE_ENV === 'production') {
    throw new Error('ORDER_COOKIE_SECRET or AUTH_SECRET must be set in production.');
  }
  return process.env.ADMIN_PASSWORD || 'uufff-dev-order-session-hmac';
}

/**
 * Signs an OrderRecord into an HttpOnly cookie payload so /payment/[orderId]
 * continues working across serverless containers where /tmp is not shared.
 */
export function createSignedOrderCookieValue(order: OrderRecord): string {
  const payload = Buffer.from(JSON.stringify(order), 'utf8').toString(
    'base64url'
  );
  const sig = crypto
    .createHmac('sha256', getOrderHmacSecret())
    .update(payload)
    .digest('hex');
  return `${payload}.${sig}`;
}

export function verifySignedOrderCookieValue(
  raw: string | undefined,
  expectedOrderId: string
): OrderRecord | null {
  if (!raw) return null;
  const dotIdx = raw.lastIndexOf('.');
  if (dotIdx <= 0) return null;

  const payload = raw.slice(0, dotIdx);
  const sig = raw.slice(dotIdx + 1);
  const expectedSig = crypto
    .createHmac('sha256', getOrderHmacSecret())
    .update(payload)
    .digest('hex');

  const a = Buffer.from(sig, 'utf8');
  const b = Buffer.from(expectedSig, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(payload, 'base64url').toString('utf8')
    ) as OrderRecord;
    if (parsed && parsed.orderId === expectedOrderId) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export async function readSignedOrderFromCookies(
  expectedOrderId: string
): Promise<OrderRecord | null> {
  try {
    const cookieStore = await cookies();
    const raw = cookieStore.get(ORDER_COOKIE_NAME)?.value;
    return verifySignedOrderCookieValue(raw, expectedOrderId);
  } catch {
    return null;
  }
}
