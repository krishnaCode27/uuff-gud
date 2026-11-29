import { NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/payment/auth';
import { listAuditLogs, listOrders } from '@/lib/payment/store';

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  }

  const [orders, auditLogs] = await Promise.all([
    listOrders(),
    listAuditLogs(),
  ]);

  return NextResponse.json(
    { orders, auditLogs },
    { headers: { 'Cache-Control': 'private, no-store' } }
  );
}

