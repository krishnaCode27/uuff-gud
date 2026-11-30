import { NextResponse } from 'next/server';
import {
  isAdminAuthenticated,
  isSameOriginRequest,
} from '@/lib/payment/auth';
import { appendAuditLog, getOrderById, saveOrder } from '@/lib/payment/store';

export async function POST(
  req: Request,
  context: { params: Promise<{ orderId: string }> }
) {
  if (!isSameOriginRequest(req)) {
    return NextResponse.json({ error: 'Forbidden.' }, { status: 403 });
  }

  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  }

  const { orderId } = await context.params;
  const order = await getOrderById(orderId);
  if (!order) {
    return NextResponse.json({ error: 'Order not found.' }, { status: 404 });
  }

  try {
    const body = (await req.json()) as {
      decision?: 'APPROVE' | 'REJECT';
      reason?: string;
    };

    if (body.decision === 'APPROVE') {
      if (
        order.paymentStatus !== 'PENDING_VERIFICATION' &&
        order.paymentStatus !== 'AWAITING_PAYMENT'
      ) {
        return NextResponse.json(
          { error: 'Only pending payments can be verified.' },
          { status: 400 }
        );
      }

      const now = new Date().toISOString();
      order.paymentStatus = 'VERIFIED';
      order.status = 'CONFIRMED';
      order.paymentVerifiedBy = 'admin';
      order.rejectionReason = null;
      order.verifiedAt = now;
      order.updatedAt = now;
      if (!order.shiprocketStatus) {
        order.shiprocketStatus = 'not_created';
      }

      await saveOrder(order);
      await appendAuditLog(
        'PAYMENT_APPROVED',
        'admin',
        order.orderId,
        `Payment manually verified by admin (UTR: ${
          order.paymentSubmission?.utr ? 'provided' : 'manual'
        })`
      );

      return NextResponse.json({ order });
    }

    if (body.decision === 'REJECT') {
      const reason = body.reason?.trim() ?? '';
      if (!reason) {
        return NextResponse.json(
          { error: 'Please provide a rejection reason.' },
          { status: 400 }
        );
      }

      const now = new Date().toISOString();
      order.paymentStatus = 'REJECTED';
      order.status = 'PENDING';
      order.rejectionReason = reason;
      order.verifiedAt = null;
      order.updatedAt = now;

      await saveOrder(order);
      await appendAuditLog(
        'PAYMENT_REJECTED',
        'admin',
        order.orderId,
        `Payment rejected: ${reason}`
      );

      return NextResponse.json({ order });
    }

    return NextResponse.json({ error: 'Invalid decision.' }, { status: 400 });
  } catch {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 });
  }
}

