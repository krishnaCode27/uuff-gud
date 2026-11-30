import { NextResponse } from 'next/server';
import {
  isAdminAuthenticated,
  isSameOriginRequest,
} from '@/lib/payment/auth';
import {
  checkDistributedRateLimit,
  getTrustedClientIp,
} from '@/lib/payment/store';
import { createOrSyncShiprocketOrder } from '@/lib/shiprocket';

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

  const ip = getTrustedClientIp(req);
  const allowed = await checkDistributedRateLimit(
    `admin_shiprocket:${ip}`,
    30,
    10 * 60 * 1000
  );
  if (!allowed) {
    return NextResponse.json(
      { error: 'Too many Shiprocket requests. Please wait a moment.' },
      { status: 429 }
    );
  }

  const { orderId } = await context.params;
  if (!/^UUFFF-\d{8}-[A-F0-9]{16}$/.test(orderId)) {
    return NextResponse.json({ error: 'Invalid order ID.' }, { status: 400 });
  }

  const result = await createOrSyncShiprocketOrder(orderId, 'admin');
  if (!result.ok) {
    return NextResponse.json(
      { error: result.error, order: result.order },
      { status: result.statusCode }
    );
  }

  return NextResponse.json(
    {
      ok: true,
      order: result.order,
      alreadyExisted: result.alreadyExisted,
      syncedFromLookup: result.syncedFromLookup,
    },
    { headers: { 'Cache-Control': 'private, no-store' } }
  );
}
