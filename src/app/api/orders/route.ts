import { NextResponse } from 'next/server';
import { getFlavourBySlug } from '@/data/products';
import { isSameOriginRequest } from '@/lib/payment/auth';
import { calculateCourierCharges, paymentConfig } from '@/lib/payment/config';
import {
  createSignedOrderCookieValue,
  ORDER_COOKIE_NAME,
} from '@/lib/payment/orderCookie';
import {
  appendAuditLog,
  checkOrderRateLimit,
  findOrderByIdempotencyKey,
  generateOrderId,
  saveOrder,
} from '@/lib/payment/store';
import type { OrderItemRecord, OrderRecord } from '@/lib/payment/types';

interface CreateOrderBody {
  idempotencyKey?: string;
  items?: Array<{ slug: string; quantity: number }>;
  customer?: {
    name?: string;
    phone?: string;
    address?: string;
    city?: string;
    state?: string;
    pin?: string;
  };
}

export async function POST(req: Request) {
  try {
    if (!isSameOriginRequest(req)) {
      return NextResponse.json({ error: 'Forbidden.' }, { status: 403 });
    }

    const contentLength = Number(req.headers.get('content-length') || 0);
    if (contentLength > 64 * 1024) {
      return NextResponse.json(
        { error: 'Request payload too large.' },
        { status: 413 }
      );
    }

    const ip =
      req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local';
    if (!checkOrderRateLimit(ip)) {
      return NextResponse.json(
        { error: 'Too many order attempts. Please wait a few minutes.' },
        { status: 429 }
      );
    }

    const body = (await req.json()) as CreateOrderBody;

    const idempotencyKey = body.idempotencyKey?.trim();
    if (
      !idempotencyKey ||
      idempotencyKey.length < 8 ||
      idempotencyKey.length > 80
    ) {
      return NextResponse.json(
        { error: 'Missing or invalid idempotency key.' },
        { status: 400 }
      );
    }

    const existing = await findOrderByIdempotencyKey(idempotencyKey);
    if (existing) {
      return NextResponse.json({
        orderId: existing.orderId,
        subtotal: existing.subtotal,
        courierCharges: existing.courierCharges,
        totalAmount: existing.totalAmount,
      });
    }

    const rawItems = body.items ?? [];
    if (
      !Array.isArray(rawItems) ||
      rawItems.length === 0 ||
      rawItems.length > 20
    ) {
      return NextResponse.json(
        { error: 'Your bag must contain between 1 and 20 items.' },
        { status: 400 }
      );
    }

    // Re-resolve prices from central product catalog on the server
    const resolvedItems: OrderItemRecord[] = [];
    for (const entry of rawItems) {
      const flavour = getFlavourBySlug(String(entry.slug ?? ''));
      const qty = Math.max(
        1,
        Math.min(50, Math.round(Number(entry.quantity) || 0))
      );
      if (!flavour || qty < 1) {
        return NextResponse.json(
          { error: 'Invalid product or quantity.' },
          { status: 400 }
        );
      }
      resolvedItems.push({
        slug: flavour.slug,
        name: flavour.name,
        pricePerKg: flavour.price,
        quantityKg: qty,
        lineTotal: flavour.price * qty,
      });
    }

    const c = body.customer ?? {};
    const name = c.name?.trim() ?? '';
    const phone = c.phone?.trim().replace(/[\s-]/g, '') ?? '';
    const address = c.address?.trim() ?? '';
    const city = c.city?.trim() ?? '';
    const state = c.state?.trim() ?? '';
    const pin = c.pin?.trim() ?? '';

    if (
      !name ||
      name.length > 80 ||
      !/^(?:\+?91)?[6-9]\d{9}$/.test(phone) ||
      !address ||
      address.length > 250 ||
      !city ||
      city.length > 60 ||
      !state ||
      state.length > 60 ||
      !/^\d{6}$/.test(pin)
    ) {
      return NextResponse.json(
        {
          error:
            'Please provide valid name, Indian mobile number, address, city, state, and 6-digit PIN code.',
        },
        { status: 400 }
      );
    }

    const totalKg = resolvedItems.reduce((sum, i) => sum + i.quantityKg, 0);
    const subtotal = resolvedItems.reduce((sum, i) => sum + i.lineTotal, 0);
    const courierCharges = calculateCourierCharges(state, totalKg);
    const totalAmount = subtotal + courierCharges;

    const nowMs = Date.now();
    const now = new Date(nowMs).toISOString();
    const qrSessionExpiresAt = new Date(
      nowMs + paymentConfig.qrSessionSeconds * 1000
    ).toISOString();
    const orderId = generateOrderId();

    const order: OrderRecord = {
      orderId,
      idempotencyKey,
      items: resolvedItems,
      totalKg,
      subtotal,
      courierCharges,
      totalAmount,
      customer: { name, phone, address, city, state, pin },
      status: 'PENDING',
      paymentStatus: 'AWAITING_PAYMENT',
      rejectionReason: null,
      paymentSubmission: null,
      paymentHistory: [],
      createdAt: now,
      updatedAt: now,
      verifiedAt: null,
      qrSessionExpiresAt,
    };

    await saveOrder(order);
    await appendAuditLog(
      'ORDER_CREATED',
      'customer',
      orderId,
      `Order created for ₹${totalAmount} (${totalKg} kg)`
    );

    const res = NextResponse.json(
      {
        orderId: order.orderId,
        subtotal: order.subtotal,
        courierCharges: order.courierCharges,
        totalAmount: order.totalAmount,
      },
      { status: 201 }
    );
    res.cookies.set(ORDER_COOKIE_NAME, createSignedOrderCookieValue(order), {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      secure: process.env.NODE_ENV === 'production',
      maxAge: 60 * 60 * 24,
    });
    return res;
  } catch (err) {
    console.error('Order creation error:', err);
    return NextResponse.json(
      { error: 'Unable to create order.' },
      { status: 500 }
    );
  }
}
