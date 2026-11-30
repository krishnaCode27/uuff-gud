import { NextResponse } from 'next/server';
import { isAdminAuthenticated, isSameOriginRequest } from '@/lib/payment/auth';
import { validateScreenshotBuffer } from '@/lib/payment/imageValidation';
import {
  appendAuditLog,
  getPaymentSettings,
  saveMerchantQrFile,
  savePaymentSettings,
} from '@/lib/payment/store';

export const runtime = 'nodejs';

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  }
  const settings = await getPaymentSettings();
  return NextResponse.json(
    { ...settings, hasQr: Boolean(settings.qrFilename) },
    { headers: { 'Cache-Control': 'private, no-store' } }
  );
}

export async function POST(req: Request) {
  if (!isSameOriginRequest(req)) {
    return NextResponse.json({ error: 'Forbidden.' }, { status: 403 });
  }
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  }
  const contentLength = Number(req.headers.get('content-length') || 0);
  if (contentLength > 6 * 1024 * 1024) {
    return NextResponse.json({ error: 'Upload must be 5 MB or smaller.' }, { status: 413 });
  }

  try {
    const form = await req.formData();
    const upiId = String(form.get('upiId') ?? '').trim();
    const payeeName = String(form.get('payeeName') ?? '').trim();
    const qr = form.get('qr');
    if (!/^[A-Za-z0-9._-]{2,256}@[A-Za-z0-9.-]{2,64}$/.test(upiId)) {
      return NextResponse.json({ error: 'Enter a valid UPI ID.' }, { status: 400 });
    }
    if (!payeeName || payeeName.length > 60) {
      return NextResponse.json({ error: 'Payee name must be 1–60 characters.' }, { status: 400 });
    }

    const previous = await getPaymentSettings();
    let qrFilename = previous.qrFilename;
    if (qr instanceof File && qr.size > 0) {
      if (qr.size > 5 * 1024 * 1024) {
        return NextResponse.json({ error: 'QR image must be 5 MB or smaller.' }, { status: 400 });
      }
      const buffer = Buffer.from(await qr.arrayBuffer());
      const validated = validateScreenshotBuffer(buffer);
      if (!validated.ok) {
        return NextResponse.json({ error: validated.error }, { status: 400 });
      }
      qrFilename = await saveMerchantQrFile(validated.data.extension, buffer);
    }

    await savePaymentSettings({ upiId, payeeName, qrFilename });
    await appendAuditLog(
      'PAYMENT_SETTINGS_UPDATED',
      'admin',
      'PAYMENT_SETTINGS',
      'UPI ID and payment QR settings updated'
    );
    return NextResponse.json({ ok: true, hasQr: Boolean(qrFilename) });
  } catch {
    return NextResponse.json({ error: 'Could not save payment settings.' }, { status: 400 });
  }
}
