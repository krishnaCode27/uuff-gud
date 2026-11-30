import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { reconcileStaleShiprocketOrders } from '@/lib/shiprocket';

function verifyCronSecret(req: Request): boolean {
  const expected = process.env.CRON_SECRET?.trim();
  if (!expected) return false;
  const authHeader = req.headers.get('authorization') || '';
  if (!authHeader.startsWith('Bearer ')) return false;
  const supplied = authHeader.slice('Bearer '.length).trim();
  const a = Buffer.from(supplied, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export async function GET(req: Request) {
  if (!verifyCronSecret(req)) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  }

  const summary = await reconcileStaleShiprocketOrders();
  return NextResponse.json(
    { ok: true, ...summary },
    { headers: { 'Cache-Control': 'private, no-store' } }
  );
}
