import { NextResponse } from 'next/server';
import { isSameOriginRequest } from '@/lib/payment/auth';
import { paymentConfig } from '@/lib/payment/config';
import { validateScreenshotBuffer } from '@/lib/payment/imageValidation';
import { analyzePaymentScreenshot } from '@/lib/payment/ocr';
import {
  createSignedOrderCookieValue,
  ORDER_COOKIE_NAME,
} from '@/lib/payment/orderCookie';
import {
  appendAuditLog,
  checkDistributedRateLimit,
  getAuthorizedOrder,
  getTrustedClientIp,
  hasDuplicateScreenshotHash,
  hasDuplicateUtr,
  saveOrder,
  saveScreenshotFile,
} from '@/lib/payment/store';

export const runtime = 'nodejs';

export async function POST(req: Request) {
  try {
    if (!isSameOriginRequest(req)) {
      return NextResponse.json({ error: 'Forbidden.' }, { status: 403 });
    }

    const contentLength = Number(req.headers.get('content-length') || 0);
    if (contentLength > 6 * 1024 * 1024) {
      return NextResponse.json(
        { error: 'Upload payload exceeds the 5 MB limit.' },
        { status: 413 }
      );
    }

    const ip = getTrustedClientIp(req);
    if (
      !(await checkDistributedRateLimit(`upload:${ip}`, 6, 10 * 60 * 1000))
    ) {
      return NextResponse.json(
        {
          error:
            'Too many payment upload attempts. Please wait a few minutes before trying again.',
        },
        { status: 429 }
      );
    }

    const formData = await req.formData();
    const orderId = String(formData.get('orderId') ?? '').trim();
    const utr = String(formData.get('utr') ?? '').trim();
    const file = formData.get('screenshot');

    if (!orderId || orderId.length > 64) {
      return NextResponse.json(
        { error: 'Valid Order ID is required.' },
        { status: 400 }
      );
    }

    const order = await getAuthorizedOrder(orderId);
    if (!order) {
      return NextResponse.json({ error: 'Order not found.' }, { status: 404 });
    }

    if (
      order.paymentStatus === 'VERIFIED' ||
      order.status === 'CONFIRMED'
    ) {
      return NextResponse.json(
        { error: 'This order is already verified and confirmed.' },
        { status: 400 }
      );
    }

    if (order.paymentStatus === 'PENDING_VERIFICATION') {
      return NextResponse.json(
        {
          error:
            'Payment details are already submitted and pending verification.',
        },
        { status: 409 }
      );
    }

    // Server-side QR display session check (with 60s grace window for slow mobile uploads)
    if (order.qrSessionExpiresAt) {
      const expiresMs = Date.parse(order.qrSessionExpiresAt);
      if (Number.isFinite(expiresMs) && Date.now() > expiresMs + 60_000) {
        return NextResponse.json(
          {
            error:
              'QR session expired. Please click Regenerate QR and try submitting again.',
          },
          { status: 410 }
        );
      }
    }

    if (!/^[A-Za-z0-9-]{6,32}$/.test(utr)) {
      return NextResponse.json(
        {
          error:
            'Please enter a valid UTR / transaction reference (6–32 alphanumeric characters).',
        },
        { status: 400 }
      );
    }

    if (await hasDuplicateUtr(utr, order.orderId)) {
      await appendAuditLog(
        'DUPLICATE_UTR_BLOCKED',
        'system',
        order.orderId,
        `Blocked duplicate UTR submission: ${utr}`
      );
      return NextResponse.json(
        {
          error:
            'This UTR / transaction reference has already been used for another order.',
        },
        { status: 409 }
      );
    }

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: 'Please upload a payment screenshot.' },
        { status: 400 }
      );
    }

    if (file.size === 0 || file.size > paymentConfig.maxScreenshotBytes) {
      return NextResponse.json(
        { error: 'Screenshot must be between 1 byte and 5 MB.' },
        { status: 400 }
      );
    }

    const arrayBuf = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuf);
    const validated = validateScreenshotBuffer(buffer);
    if (!validated.ok) {
      return NextResponse.json({ error: validated.error }, { status: 400 });
    }

    const isDuplicateScreenshot = await hasDuplicateScreenshotHash(
      validated.data.sha256,
      order.orderId
    );

    const validation = analyzePaymentScreenshot({
      expectedAmount: order.totalAmount,
      submittedUtr: utr,
      imageWidth: validated.data.width,
      imageHeight: validated.data.height,
      isDuplicateScreenshot,
      ocrText: null,
    });

    const filename = await saveScreenshotFile(
      order.orderId,
      validated.data.extension,
      buffer
    );

    const submission = {
      utr,
      screenshotFilename: filename,
      screenshotMimeType: validated.data.mimeType,
      screenshotSizeBytes: buffer.length,
      screenshotSha256: validated.data.sha256,
      submittedAt: new Date().toISOString(),
      validation,
    };

    const updatedHistory = order.paymentSubmission
      ? [...order.paymentHistory, order.paymentSubmission]
      : [...order.paymentHistory];

    order.paymentSubmission = submission;
    order.paymentHistory = updatedHistory;
    order.paymentStatus = 'PENDING_VERIFICATION';
    order.rejectionReason = null;
    order.updatedAt = new Date().toISOString();

    await saveOrder(order);
    await appendAuditLog(
      'PAYMENT_SUBMITTED',
      'customer',
      order.orderId,
      `UTR ${utr} submitted (${validation.warnings.length} warning(s))`
    );

    const res = NextResponse.json({
      message:
        'Your payment details have been submitted for verification. Your order will be confirmed after payment verification.',
      paymentStatus: order.paymentStatus,
      warnings: validation.warnings,
    });
    res.cookies.set(ORDER_COOKIE_NAME, createSignedOrderCookieValue(order), {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      secure: process.env.NODE_ENV === 'production',
      maxAge: 60 * 60 * 24,
    });
    return res;
  } catch {
    return NextResponse.json(
      { error: 'Unable to submit payment details.' },
      { status: 500 }
    );
  }
}
