import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import {
  isAdminAuthenticated,
  isSameOriginRequest,
} from '@/lib/payment/auth';
import {
  appendAuditLog,
  checkDistributedRateLimit,
  generateOrderId,
  getTrustedClientIp,
  saveOrder,
} from '@/lib/payment/store';
import type { OrderRecord } from '@/lib/payment/types';
import {
  adminCreateOrderSchema,
  resolveTrustedOrderItems,
} from '@/lib/payment/validation';

export async function POST(req: Request) {
  if (!isSameOriginRequest(req)) {
    return NextResponse.json({ error: 'Forbidden.' }, { status: 403 });
  }

  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  }

  const contentLength = Number(req.headers.get('content-length') || 0);
  if (contentLength > 64 * 1024) {
    return NextResponse.json(
      { error: 'Request payload too large.' },
      { status: 413 }
    );
  }

  const ip = getTrustedClientIp(req);
  const allowed = await checkDistributedRateLimit(
    `admin_create_order:${ip}`,
    40,
    10 * 60 * 1000
  );
  if (!allowed) {
    return NextResponse.json(
      { error: 'Too many requests. Please wait a moment.' },
      { status: 429 }
    );
  }

  try {
    const raw = await req.json();
    const parsed = adminCreateOrderSchema.safeParse(raw);
    if (!parsed.success) {
      const firstError =
        parsed.error.issues[0]?.message || 'Invalid order details.';
      return NextResponse.json({ error: firstError }, { status: 400 });
    }

    const { customer, items, courierCharges } = parsed.data;
    const resolved = resolveTrustedOrderItems(items);
    const totalAmount = resolved.subtotal + courierCharges;
    const now = new Date().toISOString();

    const order: OrderRecord = {
      orderId: generateOrderId(),
      idempotencyKey: `admin-${crypto.randomUUID()}`,
      source: 'admin_whatsapp',
      items: resolved.items,
      totalKg: resolved.totalKg,
      subtotal: resolved.subtotal,
      courierCharges,
      totalAmount,
      customer: {
        name: customer.name,
        phone: customer.phone,
        email: customer.email || undefined,
        address: customer.address,
        city: customer.city,
        state: customer.state,
        pin: customer.pin,
      },
      status: 'PENDING',
      paymentStatus: 'AWAITING_PAYMENT',
      paymentVerifiedBy: null,
      rejectionReason: null,
      paymentSubmission: null,
      paymentHistory: [],
      createdAt: now,
      updatedAt: now,
      verifiedAt: null,
      shiprocketStatus: 'not_created',
      shiprocketOrderId: null,
      shiprocketShipmentId: null,
      shiprocketAttempts: 0,
      shiprocketLastError: null,
      shiprocketLastAttemptAt: null,
      shiprocketCreatedAt: null,
    };

    await saveOrder(order);
    await appendAuditLog(
      'ADMIN_ORDER_CREATED',
      'admin',
      order.orderId,
      `Admin created WhatsApp order (${order.totalKg} kg, ₹${order.totalAmount} incl. ₹${order.courierCharges} courier).`
    );

    return NextResponse.json({ order }, { status: 201 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Unable to create order.';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
