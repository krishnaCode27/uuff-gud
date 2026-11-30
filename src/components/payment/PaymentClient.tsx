'use client';

import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  RefreshCw,
  Share2,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef, useState, type DragEvent, type FormEvent } from 'react';
import { useBag } from '@/components/bag/BagProvider';
import { Button } from '@/components/ui/Button';
import { WhatsAppIcon } from '@/components/ui/WhatsAppIcon';
import { site } from '@/data/site';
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
  payeeName: string;
  upiUri: string;
  qrReference: string;
  qrSeconds: number;
}

const ACCEPTED_MIME = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_BYTES = 5 * 1024 * 1024;

export function PaymentClient({
  initialOrder,
  upiQrImage,
  upiId,
  payeeName,
  upiUri,
  qrReference,
  qrSeconds,
}: PaymentClientProps) {
  const { clearBag } = useBag();
  const [order, setOrder] = useState<PublicOrderSummary>(initialOrder);
  const [secondsLeft, setSecondsLeft] = useState(qrSeconds);
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [upiApp, setUpiApp] = useState('');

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

  const [showPayPopup, setShowPayPopup] = useState(canSubmitPayment);
  const uploadFormRef = useRef<HTMLFormElement>(null);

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

  async function handleRegenerateQr() {
    // Resets the display session timer and extends server-side QR expiry without creating a duplicate order
    setSecondsLeft(qrSeconds);
    try {
      await fetch(`/api/orders/${order.orderId}/refresh-qr`, {
        method: 'POST',
      });
    } catch {
      // Ignore network hiccups on display timer refresh
    }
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
  const upiParams = upiUri.split('?')[1] ?? '';
  const upiAppLinks: Record<string, string> = {
    phonepe: `phonepe://pay?${upiParams}`,
    gpay: `gpay://upi/pay?${upiParams}`,
    navi: `navi://upi/pay?${upiParams}`,
    paytm: `paytmmp://pay?${upiParams}`,
  };

  const itemSummaryLines = order.items.map(
    (item, idx) =>
      `${idx + 1}. ${item.name} – ${item.quantityKg} kg × ₹${item.pricePerKg}/kg = ₹${item.lineTotal}`
  );

  const whatsappPaymentText = [
    `Hello ${site.brand} – ${site.tagline}!`,
    '',
    '*Order & Payment Details:*',
    `Order ID: ${order.orderId}`,
    `Customer: ${order.customerName}`,
    `Delivery Location: ${order.city}, ${order.state}`,
    '',
    '*Items Ordered:*',
    ...itemSummaryLines,
    '',
    `Items Subtotal: ₹${order.subtotal}`,
    `Courier Charges: ₹${order.courierCharges}`,
    `Final Payable Amount: ₹${order.totalAmount}`,
    '',
    '*Payment Status:*',
    `Order Status: ${order.status}`,
    `Payment Status: ${order.paymentStatus}`,
    `UTR / Transaction Ref: ${utr.trim() || order.submittedUtr || 'Submitted on portal'}`,
    order.submittedAt
      ? `Submitted At: ${new Date(order.submittedAt).toLocaleString('en-IN')}`
      : '',
    '',
    'I have uploaded my payment screenshot on the website. Please verify and confirm my order.',
  ]
    .filter((line) => line !== undefined)
    .join('\n');

  const whatsappPaymentUrl = `https://wa.me/${site.orderWhatsappNumber.replace(
    /[^\d]/g,
    ''
  )}?text=${encodeURIComponent(whatsappPaymentText)}`;

  async function handleShareScreenshotToWhatsApp() {
    if (
      file &&
      typeof navigator !== 'undefined' &&
      typeof navigator.canShare === 'function' &&
      navigator.canShare({ files: [file] })
    ) {
      try {
        await navigator.share({
          title: `Payment Proof - ${order.orderId}`,
          text: whatsappPaymentText,
          files: [file],
        });
        return;
      } catch {
        // Fallback to direct WhatsApp link below
      }
    }
    window.open(whatsappPaymentUrl, '_blank', 'noopener,noreferrer');
  }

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
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <a
              href={whatsappPaymentUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-[#25D366] px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#1fb858]"
            >
              <WhatsAppIcon className="h-4 w-4" />
              Send Confirmed Order on WhatsApp
            </a>
            <Link
              href="/#flavours"
              className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-[#70452b] px-6 py-2.5 text-sm font-semibold text-[#f6f2e7]"
            >
              Continue Shopping
            </Link>
          </div>
        </div>
      )}

      {/* PENDING VERIFICATION STATE WITH CELEBRATION ANIMATION & 1-CLICK WHATSAPP */}
      {order.paymentStatus === 'PENDING_VERIFICATION' && (
        <motion.div
          initial={{ opacity: 0, scale: 0.94, y: 18 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="relative mt-6 overflow-hidden rounded-3xl border border-[#2f6f44]/25 bg-white/95 p-6 text-center shadow-lg sm:p-8"
        >
          {/* Celebration Checkmark & Expanding Pulse Rings */}
          <div className="relative mx-auto flex h-20 w-20 items-center justify-center">
            <motion.span
              aria-hidden="true"
              initial={{ scale: 0.7, opacity: 0.8 }}
              animate={{ scale: 1.9, opacity: 0 }}
              transition={{ duration: 1.4, repeat: Infinity, ease: 'easeOut' }}
              className="absolute inset-0 rounded-full border-2 border-[#2f6f44]/40"
            />
            <motion.span
              aria-hidden="true"
              initial={{ scale: 0.7, opacity: 0.8 }}
              animate={{ scale: 1.5, opacity: 0 }}
              transition={{
                duration: 1.4,
                delay: 0.4,
                repeat: Infinity,
                ease: 'easeOut',
              }}
              className="absolute inset-0 rounded-full border-2 border-[#c8832a]/50"
            />
            <motion.div
              initial={{ scale: 0, rotate: -20 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: 'spring', stiffness: 260, damping: 18 }}
              className="relative z-10 flex h-16 w-16 items-center justify-center rounded-full bg-[#2f6f44] text-white shadow-md"
            >
              <svg viewBox="0 0 36 36" className="h-9 w-9" fill="none">
                <motion.path
                  d="M8 18.5L15 25.5L28 11.5"
                  stroke="currentColor"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 0.55, delay: 0.15, ease: 'easeOut' }}
                />
              </svg>
            </motion.div>
            <motion.span
              aria-hidden="true"
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: [0, 1.2, 1], opacity: [0, 1, 0.9] }}
              transition={{ delay: 0.35, duration: 0.5 }}
              className="absolute -right-1 -top-1 text-[#c8832a]"
            >
              <Sparkles className="h-5 w-5" />
            </motion.span>
          </div>

          <h2 className="mt-4 font-display text-2xl font-bold text-[#1f3a2b]">
            Payment Details Submitted!
          </h2>
          <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-[#28352a]/85">
            {successMsg ||
              'Your payment details have been submitted for verification. Your order will be confirmed after payment verification.'}
          </p>

          {order.submittedUtr && (
            <p className="mt-3 inline-block rounded-full bg-[#e8efe2] px-4 py-1.5 text-xs font-semibold text-[#1f3a2b]">
              Order: {order.orderId} · UTR: {order.submittedUtr} · ₹
              {order.totalAmount}
            </p>
          )}

          {/* One-Click Send UTR, Screenshot & Payment Details to WhatsApp */}
          <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row sm:flex-wrap">
            <motion.button
              type="button"
              whileTap={{ scale: 0.96 }}
              onClick={handleShareScreenshotToWhatsApp}
              className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full bg-[#2f6f44] px-6 py-3 text-sm font-semibold text-white shadow-md transition-colors hover:bg-[#255936] sm:w-auto"
            >
              {file ? (
                <>
                  <Share2 className="h-4 w-4" />
                  Send Screenshot &amp; UTR on WhatsApp
                </>
              ) : (
                <>
                  <WhatsAppIcon className="h-4 w-4" />
                  Send Payment Details on WhatsApp
                </>
              )}
            </motion.button>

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
        </motion.div>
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
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-lg font-semibold text-[#28352a]">
                Scan &amp; Pay via UPI
              </h2>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowPayPopup(true)}
                  className="rounded-full bg-[#c8832a] px-3 py-1 text-[11px] font-bold text-[#1b1208] shadow-xs transition-colors hover:bg-[#b0711f]"
                >
                  Open Pay Pop-up
                </button>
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

            <div className="mt-3 rounded-xl border border-[#70452b]/15 bg-white px-3.5 py-3">
              <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#5a6658]">
                Unique payment reference
              </span>
              <span className="mt-0.5 block break-all text-sm font-bold text-[#28352a]">
                {qrReference}
              </span>
              <p className="mt-1 text-[11px] text-[#5a6658]">
                This reference is embedded in this order’s QR and helps match your payment.
              </p>
            </div>

            <div className="mt-4 rounded-xl border border-[#70452b]/15 bg-white p-3.5">
              <label htmlFor="upi-app" className="flex items-center gap-2 text-xs font-semibold text-[#28352a]">
                <Smartphone className="h-4 w-4 text-[#70452b]" />
                Open this payment in a UPI app
              </label>
              <div className="mt-3 grid grid-cols-2 gap-2">
                {([
                  ['phonepe', 'PhonePe', '/images/payment/apps/phonepe.png'],
                  ['gpay', 'Google Pay', '/images/payment/apps/google-pay.png'],
                  ['navi', 'Navi', '/images/payment/apps/navi.png'],
                  ['paytm', 'Paytm', '/images/payment/apps/paytm.png'],
                ] as const).map(([app, label, icon]) => (
                  <button
                    key={app}
                    type="button"
                    onClick={() => setUpiApp(app)}
                    aria-pressed={upiApp === app}
                    className={`flex min-h-[62px] items-center gap-2.5 rounded-xl border px-3 py-2 text-left transition-colors ${
                      upiApp === app
                        ? 'border-[#70452b] bg-[#f4e8d2] ring-2 ring-[#70452b]/15'
                        : 'border-[#70452b]/15 bg-white hover:border-[#70452b]/45'
                    }`}
                  >
                    <Image
                      src={icon}
                      alt=""
                      width={40}
                      height={40}
                      className="h-10 w-10 shrink-0 rounded-xl object-cover"
                    />
                    <span className="text-xs font-semibold text-[#28352a]">{label}</span>
                  </button>
                ))}
              </div>
              <a
                href={upiApp ? upiAppLinks[upiApp] : undefined}
                aria-disabled={!upiApp}
                onClick={(e) => {
                  if (!upiApp) e.preventDefault();
                }}
                className={`mt-3 inline-flex min-h-[42px] w-full items-center justify-center rounded-full px-5 py-2 text-xs font-semibold ${
                  upiApp
                    ? 'bg-[#70452b] text-[#f6f2e7]'
                    : 'cursor-not-allowed bg-[#70452b]/30 text-[#28352a]/60'
                }`}
              >
                {upiApp ? `Continue to ${upiApp === 'gpay' ? 'Google Pay' : upiApp === 'phonepe' ? 'PhonePe' : upiApp === 'navi' ? 'Navi' : 'Paytm'}` : 'Choose an app to continue'}
              </a>
              <p className="mt-2 text-[11px] leading-relaxed text-[#5a6658]">
                Check that the app shows ₹{order.totalAmount} and {payeeName} before approving the payment.
              </p>
            </div>

            <ol className="mt-4 list-decimal space-y-1.5 pl-4 text-xs leading-relaxed text-[#28352a]/80">
              <li>
                Scan this QR with GPay, PhonePe, Paytm, or another UPI app (or use the app option above).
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
              Note: The 60-second timer only dims this page’s QR display; refreshing it does not change the amount or reference. Your order stays pending until payment is manually verified.
            </p>
          </div>

          {/* Right: Screenshot Upload & UTR Form */}
          <form
            ref={uploadFormRef}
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

      {/* Interactive UPI Payment Pop-up Modal */}
      <AnimatePresence>
        {canSubmitPayment && showPayPopup && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#1f3a2b]/60 p-4 backdrop-blur-xs"
            role="dialog"
            aria-modal="true"
            aria-label="UPI Payment Pop-up"
          >
            <motion.div
              initial={{ scale: 0.92, y: 20, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.94, y: 16, opacity: 0 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="relative max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-3xl border border-[#70452b]/20 bg-[#f6f8f1] p-5 shadow-2xl sm:p-6"
            >
              <button
                type="button"
                onClick={() => setShowPayPopup(false)}
                aria-label="Close payment pop-up"
                className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full border border-[#70452b]/15 bg-white text-[#28352a] transition-colors hover:bg-[#dce9d5]"
              >
                <X className="h-4 w-4" />
              </button>

              <div className="pr-8">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#c8832a]">
                  UPI Payment · {order.orderId}
                </p>
                <h2 className="mt-1 font-display text-2xl font-bold text-[#1f3a2b]">
                  Pay ₹{order.totalAmount}
                </h2>
                <p className="mt-1 text-xs text-[#4d5f53]">
                  Scan the QR or tap your UPI app below, then upload your
                  screenshot &amp; UTR.
                </p>
              </div>

              <div className="relative mx-auto mt-4 aspect-square w-56 overflow-hidden rounded-2xl border border-[#70452b]/15 bg-white p-2 shadow-xs">
                <Image
                  src={upiQrImage}
                  alt="UUFFF UPI QR Code"
                  fill
                  sizes="224px"
                  className={`object-contain p-1 ${
                    qrExpired ? 'blur-sm opacity-40' : ''
                  }`}
                />
                {qrExpired && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#f6f8f1]/90 p-3 text-center">
                    <p className="text-sm font-bold text-[#70452b]">
                      QR Session Expired
                    </p>
                    <button
                      type="button"
                      onClick={handleRegenerateQr}
                      className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-[#70452b] px-4 py-1.5 text-xs font-semibold text-white"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      Regenerate QR
                    </button>
                  </div>
                )}
              </div>

              <div className="mt-3 flex items-center justify-between rounded-xl border border-[#70452b]/15 bg-white px-3.5 py-2">
                <div className="min-w-0">
                  <span className="block text-[10px] font-semibold uppercase text-[#5a6658]">
                    UPI ID · {qrExpired ? 'Timer Expired' : `${secondsLeft}s`}
                  </span>
                  <span className="block truncate text-xs font-bold text-[#1f3a2b]">
                    {upiId}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleCopyUpi}
                  className="inline-flex items-center gap-1 rounded-full bg-[#dce9d5] px-3 py-1 text-xs font-semibold text-[#1f3a2b]"
                >
                  {copiedUpi ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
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

              {/* Animated UPI App Selector inside Payment Pop-up */}
              <div className="mt-3 rounded-2xl border border-[#70452b]/15 bg-white p-3">
                <p className="flex items-center gap-1.5 text-[11px] font-semibold text-[#1f3a2b]">
                  <Smartphone className="h-3.5 w-3.5 text-[#c8832a]" />
                  Select UPI App to Pay
                </p>
                <div className="mt-2 grid grid-cols-4 gap-1.5">
                  {(
                    [
                      ['phonepe', 'PhonePe', '/images/payment/apps/phonepe.png'],
                      ['gpay', 'GPay', '/images/payment/apps/google-pay.png'],
                      ['navi', 'Navi', '/images/payment/apps/navi.png'],
                      ['paytm', 'Paytm', '/images/payment/apps/paytm.png'],
                    ] as const
                  ).map(([app, label, icon]) => {
                    const selected = upiApp === app;
                    return (
                      <motion.button
                        key={app}
                        type="button"
                        whileTap={{ scale: 0.92 }}
                        onClick={() => setUpiApp(app)}
                        aria-pressed={selected}
                        className={`relative flex flex-col items-center gap-1 rounded-xl border p-2 transition-colors ${
                          selected
                            ? 'border-[#1f3a2b] bg-[#dce9d5]/55'
                            : 'border-[#70452b]/15 bg-[#f6f8f1]/50 hover:border-[#70452b]/40'
                        }`}
                      >
                        {selected && (
                          <motion.span
                            layoutId="popup-upi-app-ring"
                            transition={{
                              type: 'spring',
                              stiffness: 380,
                              damping: 26,
                            }}
                            className="pointer-events-none absolute inset-0 rounded-xl ring-2 ring-[#c8832a]"
                          />
                        )}
                        <Image
                          src={icon}
                          alt={label}
                          width={32}
                          height={32}
                          className="h-8 w-8 rounded-lg object-cover"
                        />
                        <span className="text-[10px] font-semibold text-[#1f3a2b]">
                          {label}
                        </span>
                      </motion.button>
                    );
                  })}
                </div>

                {upiApp && (
                  <motion.a
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    href={upiAppLinks[upiApp]}
                    className="mt-2.5 inline-flex min-h-[40px] w-full items-center justify-center rounded-full bg-[#c8832a] px-4 py-2 text-xs font-bold text-[#1b1208] shadow-xs"
                  >
                    Pay ₹{order.totalAmount} in{' '}
                    {upiApp === 'gpay'
                      ? 'Google Pay'
                      : upiApp === 'phonepe'
                        ? 'PhonePe'
                        : upiApp === 'navi'
                          ? 'Navi'
                          : 'Paytm'}
                  </motion.a>
                )}
              </div>

              <div className="mt-4 flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setShowPayPopup(false);
                    uploadFormRef.current?.scrollIntoView({
                      behavior: 'smooth',
                      block: 'center',
                    });
                  }}
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-[#1f3a2b] px-5 py-2.5 text-sm font-semibold text-[#f6f8f1] shadow-sm transition-colors hover:bg-[#4a2c14]"
                >
                  <Upload className="h-4 w-4 text-[#c8832a]" />
                  I&apos;ve Paid — Upload Screenshot &amp; UTR
                </button>
                <button
                  type="button"
                  onClick={() => setShowPayPopup(false)}
                  className="inline-flex min-h-[40px] w-full items-center justify-center rounded-full border border-[#70452b]/20 bg-white px-4 py-2 text-xs font-semibold text-[#28352a]"
                >
                  View Full Payment Page
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

