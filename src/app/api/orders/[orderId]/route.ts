import { NextResponse } from 'next/server';
import { getOrderById } from '@/lib/payment/store';

export async function GET(
  _req: Request,
  context: { params: Promise<{ orderId: string }> }
) {
  const { orderId } = await context.params;
  const order = await getOrderById(orderId);

  if (!order) {
    return NextResponse.json({ error: 'Order not found.' }, { status: 404 });
  }

  // Return sanitized order status for customer payment/confirmation page
  return NextResponse.json({
    orderId: order.orderId,
    items: order.items,
    totalKg: order.totalKg,
    subtotal: order.subtotal,
    courierCharges: order.courierCharges,
    totalAmount: order.totalAmount,
    customerName: order.customer.name,
    city: order.customer.city,
    state: order.customer.state,
    status: order.status,
    paymentStatus: order.paymentStatus,
    rejectionReason: order.rejectionReason,
    submittedAt: order.paymentSubmission?.submittedAt ?? null,
    submittedUtr: order.paymentSubmission?.utr ?? null,
    verifiedAt: order.verifiedAt,
    createdAt: order.createdAt,
  });
}

