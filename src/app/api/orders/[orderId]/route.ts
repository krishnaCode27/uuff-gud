import { NextResponse } from 'next/server';
import {
  checkDistributedRateLimit,
  getAuthorizedOrder,
  getTrustedClientIp,
  maskCustomerName,
} from '@/lib/payment/store';

export async function GET(
  req: Request,
  context: { params: Promise<{ orderId: string }> }
) {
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

  const rawUtr = order.paymentSubmission?.utr ?? null;
  const maskedUtr =
    rawUtr && rawUtr.length > 4 ? `****${rawUtr.slice(-4)}` : rawUtr;

  // Return sanitized & masked order status for customer payment/confirmation page
  return NextResponse.json(
    {
      orderId: order.orderId,
      items: order.items,
      totalKg: order.totalKg,
      subtotal: order.subtotal,
      courierCharges: order.courierCharges,
      totalAmount: order.totalAmount,
      customerName: maskCustomerName(order.customer.name),
      city: order.customer.city,
      state: order.customer.state,
      status: order.status,
      paymentStatus: order.paymentStatus,
      rejectionReason: order.rejectionReason,
      submittedAt: order.paymentSubmission?.submittedAt ?? null,
      submittedUtr: maskedUtr,
      verifiedAt: order.verifiedAt,
      createdAt: order.createdAt,
    },
    {
      headers: {
        'Cache-Control': 'private, no-store',
      },
    }
  );
}
