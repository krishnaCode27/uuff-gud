import { NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/payment/auth';
import { getPaymentSettings, readMerchantQrFile } from '@/lib/payment/store';

export const runtime = 'nodejs';

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  }
  const { qrFilename } = await getPaymentSettings();
  if (!qrFilename) {
    return NextResponse.json({ error: 'No QR image uploaded.' }, { status: 404 });
  }
  const image = await readMerchantQrFile(qrFilename);
  if (!image) {
    return NextResponse.json({ error: 'QR image not found.' }, { status: 404 });
  }
  const contentType = qrFilename.endsWith('.png')
    ? 'image/png'
    : qrFilename.endsWith('.webp')
      ? 'image/webp'
      : 'image/jpeg';
  return new NextResponse(new Uint8Array(image), {
    headers: {
      'Content-Type': contentType,
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
