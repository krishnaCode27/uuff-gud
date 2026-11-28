import { NextResponse } from 'next/server';
import { getFlavourBySlug } from '@/data/products';
import { isSameOriginRequest } from '@/lib/payment/auth';
import { calculateCourierCharges } from '@/lib/payment/config';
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
    if (!idempotencyKey || idempotencyKey.length < 8) {
      return NextResponse.json(
        { error: 'Missing idempotency key.' },
        { status: 400 }
      );
    }

    // Prevent duplicate order creation on double-clicks or retries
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
    if (!Array.isArray(rawItems) || rawItems.length === 0) {
      return NextResponse.json(
        { error: 'Your bag is empty.' },
        { status: 400 }
      );
    }

    // Re-resolve prices from central product catalog on the server
    const resolvedItems: OrderItemRecord[] = [];
    for (const entry of rawItems) {
      const flavour = getFlavourBySlug(String(entry.slug ?? ''));
      const qty = Math.max(1, Math.min(50, Math.round(Number(entry.quantity) || 0)));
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
    const phone = c.phone?.trim() ?? '';
    const address = c.address?.trim() ?? '';
    const city = c.city?.trim() ?? '';
    const state = c.state?.trim() ?? '';
    const pin = c.pin?.trim() ?? '';

    if (!name || !phone || !address || !city || !state || !/^\d{6}$/.test(pin)) {
      return NextResponse.json(
        {
          error:
            'Please provide valid name, phone, address, city, state, and 6-digit PIN code.',
        },
        { status: 400 }
      );
    }

    const totalKg = resolvedItems.reduce((sum, i) => sum + i.quantityKg, 0);
    const subtotal = resolvedItems.reduce((sum, i) => sum + i.lineTotal, 0);
    const courierCharges = calculateCourierCharges(state, totalKg);
    const totalAmount = subtotal + courierCharges;

    const now = new Date().toISOString();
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
    };

    await saveOrder(order);
    await appendAuditLog(
      'ORDER_CREATED',
      'customer',
      orderId,
      `Order created for ₹${totalAmount} (${totalKg} kg)`
    );

    return NextResponse.json(
      {
        orderId: order.orderId,
        subtotal: order.subtotal,
        courierCharges: order.courierCharges,
        totalAmount: order.totalAmount,
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: 'Unable to create order.' },
      { status: 500 }
    );
  }
}

