'use client';

import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  RefreshCw,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef, useState, type DragEvent, type FormEvent } from 'react';
import { useBag } from '@/components/bag/BagProvider';
import { Button } from '@/components/ui/Button';
import type { OrderItemRecord, OrderStatus, PaymentStatus } from '@/lib/payment/types';

export interface PublicOrderSummary {
  orderId: string;
  items: OrderItemRecord[];
  totalKg: number;
  subtotal: number;
  courierCharges: number;
  totalAmount: number;
  customerName: string;
  city: string;
  state: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  rejectionReason: string | null;
  submittedAt: string | null;
  submittedUtr: string | null;
  verifiedAt: string | null;
}

interface PaymentClientProps {
  initialOrder: PublicOrderSummary;
  upiQrImage: string;
  upiId: string;
  qrSeconds: number;
}

const ACCEPTED_MIME = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_BYTES = 5 * 1024 * 1024;

export function PaymentClient({
  initialOrder,
  upiQrImage,
  upiId,
  qrSeconds,
}: PaymentClientProps) {
  const { clearBag } = useBag();
  const [order, setOrder] = useState<PublicOrderSummary>(initialOrder);
  const [secondsLeft, setSecondsLeft] = useState(qrSeconds);
  const [copiedUpi, setCopiedUpi] = useState(false);

  const [utr, setUtr] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const fileInputRef = useRef<HTMLInputElement>(null);

  const canSubmitPayment =
    order.paymentStatus === 'AWAITING_PAYMENT' ||
    order.paymentStatus === 'REJECTED';

  // 60-second display/session countdown timer
  useEffect(() => {
    if (!canSubmitPayment) return;
    if (secondsLeft <= 0) return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [secondsLeft, canSubmitPayment]);

  // Cleanup preview object URL
  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  function handleRegenerateQr() {
    // Resets the display session timer without creating a duplicate order
    setSecondsLeft(qrSeconds);
  }

  async function handleCopyUpi() {
    if (!upiId) return;
    try {
      await navigator.clipboard.writeText(upiId);
      setCopiedUpi(true);
      setTimeout(() => setCopiedUpi(false), 2500);
    } catch {
      // Ignore clipboard permission errors
    }
  }

  function handleSelectFile(selected: File | null) {
    setError('');
    if (!selected) return;

    if (!ACCEPTED_MIME.includes(selected.type)) {
      setError('Only JPG, JPEG, PNG, and WebP images are allowed.');
      return;
    }

    if (selected.size > MAX_BYTES) {
      setError('Screenshot must be 5 MB or smaller.');
      return;
    }

    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setFile(selected);
    setPreviewUrl(URL.createObjectURL(selected));
  }

  function handleRemoveFile() {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setFile(null);
    setPreviewUrl(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  }

  function handleDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setIsDragging(false);
    const dropped = e.dataTransfer.files?.[0] ?? null;
    handleSelectFile(dropped);
  }

  async function handleSubmitPayment(e: FormEvent) {
    e.preventDefault();
    setError('');

    if (!file) {
      setError('Please upload your UPI payment screenshot.');
      return;
    }

    if (!/^[A-Za-z0-9-]{6,32}$/.test(utr.trim())) {
      setError(
        'Please enter a valid UTR / transaction reference (6–32 alphanumeric characters).'
      );
      return;
    }

    setSubmitting(true);
    try {
      const form = new FormData();
      form.append('orderId', order.orderId);
      form.append('utr', utr.trim());
      form.append('screenshot', file);

      const res = await fetch('/api/payments/submit', {
        method: 'POST',
        body: form,
      });
      const data = (await res.json()) as {
        message?: string;
        error?: string;
        paymentStatus?: PaymentStatus;
      };

      if (!res.ok) {
        setError(data.error ?? 'Could not submit payment details.');
        setSubmitting(false);
        return;
      }

      setSuccessMsg(
        data.message ??
          'Your payment details have been submitted for verification. Your order will be confirmed after payment verification.'
      );
      setOrder((prev) => ({
        ...prev,
        paymentStatus: 'PENDING_VERIFICATION',
        rejectionReason: null,
        submittedUtr: utr.trim(),
        submittedAt: new Date().toISOString(),
      }));
      clearBag();
    } catch {
      setError('Network error while uploading screenshot. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRefreshStatus() {
    setRefreshing(true);
    try {
      const res = await fetch(`/api/orders/${order.orderId}`, {
        cache: 'no-store',
      });
      if (res.ok) {
        const latest = (await res.json()) as PublicOrderSummary;
        setOrder(latest);
      }
    } finally {
      setRefreshing(false);
    }
  }

  const qrExpired = secondsLeft <= 0;

  return (
    <section className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-10">
      {/* Header Summary Card */}
      <div className="rounded-2xl border border-[#70452b]/15 bg-white/90 p-4 shadow-xs sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#5a6658]">
              Order ID: {order.orderId}
            </p>
            <h1 className="mt-1 font-display text-2xl font-bold text-[#28352a] sm:text-3xl">
              {order.status === 'CONFIRMED'
                ? 'Order Confirmed'
                : order.paymentStatus === 'PENDING_VERIFICATION'
                  ? 'Payment Under Verification'
                  : 'Complete UPI Payment'}
            </h1>
          </div>
          <div className="rounded-2xl bg-[#f4e8d2] px-4 py-2 text-right">
            <span className="block text-[11px] font-medium text-[#5a6658]">
              Final Amount Payable
            </span>
            <span className="font-display text-2xl font-bold text-[#70452b]">
              ₹{order.totalAmount}
            </span>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#5a6658]">
          <span>Customer: {order.customerName}</span>
          <span>
            Delivery: {order.city}, {order.state}
          </span>
          <span>
            Items: ₹{order.subtotal} + Courier: ₹{order.courierCharges}
          </span>
        </div>
      </div>

      {/* CONFIRMED STATE */}
      {order.status === 'CONFIRMED' && order.paymentStatus === 'VERIFIED' && (
        <div className="mt-6 rounded-2xl border border-[#2f6f44]/25 bg-[#e8efe2] p-6 text-center shadow-xs">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#2f6f44] text-white">
            <ShieldCheck className="h-7 w-7" />
          </div>
          <h2 className="mt-4 font-display text-2xl font-bold text-[#28352a]">
            Payment Verified &amp; Order Confirmed!
          </h2>
          <p className="mt-2 text-sm text-[#28352a]/85">
            Thank you, {order.customerName}. Your UPI payment (UTR:{' '}
            <strong>{order.submittedUtr}</strong>) has been manually verified.
          </p>
          <Link
            href="/#flavours"
            className="mt-6 inline-flex min-h-[44px] items-center justify-center rounded-full bg-[#70452b] px-6 py-2.5 text-sm font-semibold text-[#f6f2e7]"
          >
            Continue Shopping
          </Link>
        </div>
      )}

      {/* PENDING VERIFICATION STATE */}
      {order.paymentStatus === 'PENDING_VERIFICATION' && (
        <div className="mt-6 rounded-2xl border border-[#70452b]/20 bg-white/90 p-6 text-center shadow-xs">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#f4e8d2] text-[#70452b]">
            <Clock className="h-7 w-7" />
          </div>
          <h2 className="mt-4 font-display text-xl font-bold text-[#28352a]">
            Pending Manual Verification
          </h2>
          <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-[#28352a]/85">
            {successMsg ||
              'Your payment details have been submitted for verification. Your order will be confirmed after payment verification.'}
          </p>
          {order.submittedUtr && (
            <p className="mt-3 inline-block rounded-full bg-[#e8efe2] px-4 py-1 text-xs font-semibold text-[#28352a]">
              Submitted UTR: {order.submittedUtr}
            </p>
          )}
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Button
              onClick={handleRefreshStatus}
              variant="outline"
              className="w-full sm:w-auto"
            >
              <RefreshCw
                className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`}
              />
              {refreshing ? 'Checking...' : 'Check Verification Status'}
            </Button>
            <Link
              href="/"
              className="inline-flex min-h-[44px] w-full items-center justify-center rounded-full bg-[#70452b] px-6 py-2.5 text-sm font-semibold text-[#f6f2e7] sm:w-auto"
            >
              Back to Store
            </Link>
          </div>
        </div>
      )}

      {/* REJECTED BANNER (allows resubmission) */}
      {order.paymentStatus === 'REJECTED' && (
        <div className="mt-6 flex items-start gap-3 rounded-2xl border border-red-300 bg-red-50 p-4 text-sm text-red-900">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-700" />
          <div>
            <p className="font-bold">Previous Payment Submission Rejected</p>
            <p className="mt-1">
              Reason: {order.rejectionReason || 'Verification failed.'}
            </p>
            <p className="mt-1 text-xs text-red-800">
              Please verify your transaction and resubmit a clear payment
              screenshot and UTR below.
            </p>
          </div>
        </div>
      )}

      {/* PAYMENT QR + UPLOAD FORM */}
      {canSubmitPayment && (
        <div className="mt-6 grid gap-6 md:grid-cols-12">
          {/* Left: UPI QR & 60s Session Timer */}
          <div className="rounded-2xl border border-[#70452b]/15 bg-white/90 p-5 shadow-xs md:col-span-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-[#28352a]">
                Scan &amp; Pay via UPI
              </h2>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold ${
                  qrExpired
                    ? 'bg-red-100 text-red-800'
                    : 'bg-[#e8efe2] text-[#28352a]'
                }`}
              >
                <Clock className="h-3.5 w-3.5" />
                {qrExpired ? 'Expired' : `${secondsLeft}s`}
              </span>
            </div>

            {/* QR Frame */}
            <div className="relative mt-4 aspect-[3/4] w-full overflow-hidden rounded-2xl border border-[#70452b]/15 bg-[#f6f2e7]">
              <Image
                src={upiQrImage}
                alt="UUFFF UPI Payment QR Code"
                fill
                priority
                sizes="(max-width: 768px) 100vw, 360px"
                className={`object-contain p-2 transition-all duration-300 ${
                  qrExpired ? 'blur-sm opacity-40' : ''
                }`}
              />

              {qrExpired && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#f6f2e7]/85 p-4 text-center">
                  <p className="font-display text-lg font-bold text-[#70452b]">
                    QR Expired
                  </p>
                  <p className="mt-1 text-xs text-[#28352a]/80">
                    Session display timer ended. Click below to refresh the QR
                    display without creating a new order.
                  </p>
                  <button
                    type="button"
                    onClick={handleRegenerateQr}
                    className="mt-4 inline-flex min-h-[42px] items-center gap-2 rounded-full bg-[#70452b] px-5 py-2 text-xs font-semibold text-[#f6f2e7]"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Regenerate QR
                  </button>
                </div>
              )}
            </div>

            {/* Copy UPI ID */}
            {upiId && (
              <div className="mt-4 flex items-center justify-between gap-2 rounded-xl border border-[#70452b]/15 bg-[#f6f2e7] px-3.5 py-2.5">
                <div className="min-w-0">
                  <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#5a6658]">
                    UPI ID
                  </span>
                  <span className="block truncate text-sm font-bold text-[#28352a]">
                    {upiId}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleCopyUpi}
                  className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-semibold text-[#70452b] shadow-xs"
                >
                  {copiedUpi ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[#2f6f44]" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copy
                    </>
                  )}
                </button>
              </div>
            )}

            <ol className="mt-4 list-decimal space-y-1.5 pl-4 text-xs leading-relaxed text-[#28352a]/80">
              <li>
                Open GPay, PhonePe, Paytm, or any UPI app and scan the QR code
                (or pay to the UPI ID above).
              </li>
              <li>
                Pay the exact amount of <strong>₹{order.totalAmount}</strong>.
              </li>
              <li>
                Take a screenshot showing the payment status &amp; 12-digit UTR,
                then upload it on this page.
              </li>
            </ol>

            <p className="mt-3 text-[11px] leading-relaxed text-[#5a6658]">
              Note: The 60-second timer is a display session timer only. Static
              UPI QRs remain active in UPI apps; your order stays pending until
              manual verification.
            </p>
          </div>

          {/* Right: Screenshot Upload & UTR Form */}
          <form
            onSubmit={handleSubmitPayment}
            className="rounded-2xl border border-[#70452b]/15 bg-white/90 p-5 shadow-xs md:col-span-7"
          >
            <h2 className="font-display text-lg font-semibold text-[#28352a]">
              Upload Payment Screenshot &amp; UTR
            </h2>

            {/* Drag & Drop Upload Box */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              className={`mt-4 rounded-2xl border-2 border-dashed p-5 text-center transition-colors ${
                isDragging
                  ? 'border-[#70452b] bg-[#e8efe2]'
                  : 'border-[#70452b]/25 bg-[#f6f2e7]/60'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) =>
                  handleSelectFile(e.target.files?.[0] ?? null)
                }
                className="sr-only"
                id="payment-screenshot-input"
              />

              {previewUrl ? (
                <div className="space-y-3">
                  <div className="relative mx-auto aspect-[3/4] max-h-72 w-full max-w-xs overflow-hidden rounded-xl border border-[#70452b]/15 bg-white">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={previewUrl}
                      alt="Uploaded payment screenshot preview"
                      className="h-full w-full object-contain"
                    />
                  </div>
                  <p className="text-xs font-medium text-[#5a6658]">
                    {file?.name} (
                    {file ? `${(file.size / 1024 / 1024).toFixed(2)} MB` : ''})
                  </p>
                  <div className="flex flex-wrap justify-center gap-2">
                    <label
                      htmlFor="payment-screenshot-input"
                      className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-full border border-[#70452b]/25 bg-white px-4 py-1.5 text-xs font-semibold text-[#28352a]"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      Replace Image
                    </label>
                    <button
                      type="button"
                      onClick={handleRemoveFile}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-4 py-1.5 text-xs font-semibold text-red-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Remove
                    </button>
                  </div>
                </div>
              ) : (
                <label
                  htmlFor="payment-screenshot-input"
                  className="flex cursor-pointer flex-col items-center py-4"
                >
                  <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#dce9d5] text-[#4c6b42]">
                    <Upload className="h-5 w-5" />
                  </span>
                  <span className="mt-3 text-sm font-semibold text-[#28352a]">
                    Tap to upload from gallery or drag &amp; drop
                  </span>
                  <span className="mt-1 text-xs text-[#5a6658]">
                    JPG, JPEG, PNG, or WebP · Max 5 MB
                  </span>
                </label>
              )}
            </div>

            {/* UTR Input */}
            <label className="mt-5 block text-xs font-semibold text-[#28352a]">
              UTR / Transaction Reference Number *
              <input
                type="text"
                value={utr}
                onChange={(e) => setUtr(e.target.value)}
                placeholder="Enter 12-digit UTR or UPI Ref ID"
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#70452b]/20 bg-white px-3.5 py-2.5 text-base text-[#28352a] outline-none focus:border-[#70452b] focus:ring-2 focus:ring-[#70452b]/15 sm:text-sm"
                required
              />
            </label>

            {error && (
              <p className="mt-3 text-xs font-semibold text-red-700" role="alert">
                {error}
              </p>
            )}

            <div className="mt-6">
              <Button type="submit" variant="primary" className="w-full">
                <CheckCircle2 className="h-4 w-4" />
                {submitting
                  ? 'Submitting for Verification...'
                  : 'Submit Payment Details'}
              </Button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
}

