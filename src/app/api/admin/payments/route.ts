import { NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/payment/auth';
import { listAuditLogs, listOrders } from '@/lib/payment/store';

export async function GET() {
  try {
    if (!(await isAdminAuthenticated())) {
      return NextResponse.json(
        { error: 'Unauthorized.' },
        { status: 401, headers: { 'Cache-Control': 'private, no-store' } }
      );
    }

    const [orders, auditLogs] = await Promise.all([
      listOrders(),
      listAuditLogs(),
    ]);

    return NextResponse.json(
      { orders, auditLogs },
      { headers: { 'Cache-Control': 'private, no-store' } }
    );
  } catch {
    return NextResponse.json(
      { error: 'Unable to load admin payments.' },
      { status: 500, headers: { 'Cache-Control': 'private, no-store' } }
    );
  }
}
