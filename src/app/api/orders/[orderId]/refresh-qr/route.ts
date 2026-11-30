import { NextResponse } from 'next/server';
import { isSameOriginRequest } from '@/lib/payment/auth';
import { paymentConfig } from '@/lib/payment/config';
import {
  createSignedOrderCookieValue,
  ORDER_COOKIE_NAME,
} from '@/lib/payment/orderCookie';
import {
  checkDistributedRateLimit,
  getAuthorizedOrder,
  getTrustedClientIp,
  saveOrder,
} from '@/lib/payment/store';

export async function POST(
  req: Request,
  context: { params: Promise<{ orderId: string }> }
) {
  if (!isSameOriginRequest(req)) {
    return NextResponse.json({ error: 'Forbidden.' }, { status: 403 });
  }

  const ip = getTrustedClientIp(req);
  if (
    !(await checkDistributedRateLimit(
      `order_lookup:${ip}`,
      30,
      10 * 60 * 1000
    ))
  ) {
    return NextResponse.json(
      { error: 'Too many requests. Please wait a few minutes.' },
      { status: 429 }
    );
  }

  const { orderId } = await context.params;
  const order = await getAuthorizedOrder(orderId);
  if (!order) {
    return NextResponse.json({ error: 'Order not found.' }, { status: 404 });
  }

  if (
    order.paymentStatus !== 'AWAITING_PAYMENT' &&
    order.paymentStatus !== 'REJECTED'
  ) {
    return NextResponse.json(
      { error: 'Order is no longer awaiting payment.' },
      { status: 400 }
    );
  }

  const expiresAt = new Date(
    Date.now() + paymentConfig.qrSessionSeconds * 1000
  ).toISOString();
  order.qrSessionExpiresAt = expiresAt;
  order.updatedAt = new Date().toISOString();
  await saveOrder(order);

  const res = NextResponse.json({ qrSessionExpiresAt: expiresAt });
  res.cookies.set(ORDER_COOKIE_NAME, createSignedOrderCookieValue(order), {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 60 * 60 * 24,
  });
  return res;
}
