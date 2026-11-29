'use client';

import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Lock,
  LogOut,
  RefreshCw,
  ShieldCheck,
  Upload,
  X,
  XCircle,
} from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import type { AuditLogEntry, OrderRecord } from '@/lib/payment/types';

interface AdminPaymentsClientProps {
  initialAuthenticated: boolean;
  passwordConfigured: boolean;
  initialOrders: OrderRecord[];
  initialAuditLogs: AuditLogEntry[];
}

type FilterTab = 'PENDING_VERIFICATION' | 'VERIFIED' | 'REJECTED' | 'ALL';

export function AdminPaymentsClient({
  initialAuthenticated,
  passwordConfigured,
  initialOrders,
  initialAuditLogs,
}: AdminPaymentsClientProps) {
  const [authenticated, setAuthenticated] = useState(initialAuthenticated);
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  const [orders, setOrders] = useState<OrderRecord[]>(initialOrders);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(initialAuditLogs);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<FilterTab>('PENDING_VERIFICATION');

  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [actionBusyId, setActionBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState('');
  const [zoomScreenshot, setZoomScreenshot] = useState<string | null>(null);
  const [upiId, setUpiId] = useState('');
  const [payeeName, setPayeeName] = useState('');
  const [merchantQr, setMerchantQr] = useState<File | null>(null);
  const [hasMerchantQr, setHasMerchantQr] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsMessage, setSettingsMessage] = useState('');
  const [settingsError, setSettingsError] = useState('');

  const fetchPayments = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/payments', { cache: 'no-store' });
      if (res.status === 401) {
        setAuthenticated(false);
        return;
      }
      if (res.ok) {
        const data = (await res.json()) as {
          orders: OrderRecord[];
          auditLogs: AuditLogEntry[];
        };
        setOrders(data.orders);
        setAuditLogs(data.auditLogs);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchPaymentSettings = useCallback(async () => {
    const res = await fetch('/api/admin/payment-settings', { cache: 'no-store' });
    if (!res.ok) return;
    const data = (await res.json()) as {
      upiId: string;
      payeeName: string;
      hasQr: boolean;
    };
    setUpiId(data.upiId);
    setPayeeName(data.payeeName);
    setHasMerchantQr(data.hasQr);
  }, []);

  useEffect(() => {
    if (!authenticated) return;
    let active = true;
    fetch('/api/admin/payment-settings', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: { upiId: string; payeeName: string; hasQr: boolean } | null
        ) => {
          if (!active || !data) return;
          setUpiId(data.upiId);
          setPayeeName(data.payeeName);
          setHasMerchantQr(data.hasQr);
        }
      )
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [authenticated]);

  async function handleLogin(e: FormEvent) {
    e.preventDefault();
    setLoginError('');
    setLoggingIn(true);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        setLoginError(data.error ?? 'Login failed.');
        return;
      }
      setPassword('');
      setAuthenticated(true);
      await Promise.all([fetchPayments(), fetchPaymentSettings()]);
    } catch {
      setLoginError('Network error during login.');
    } finally {
      setLoggingIn(false);
    }
  }

  async function handleSavePaymentSettings(e: FormEvent) {
    e.preventDefault();
    setSettingsError('');
    setSettingsMessage('');
    setSavingSettings(true);
    try {
      const form = new FormData();
      form.set('upiId', upiId.trim());
      form.set('payeeName', payeeName.trim());
      if (merchantQr) form.set('qr', merchantQr);
      const res = await fetch('/api/admin/payment-settings', {
        method: 'POST',
        body: form,
      });
      const data = (await res.json()) as {
        error?: string;
        hasQr?: boolean;
      };
      if (!res.ok) {
        setSettingsError(data.error ?? 'Could not save payment settings.');
        return;
      }
      setHasMerchantQr(Boolean(data.hasQr));
      setMerchantQr(null);
      setSettingsMessage('UPI payment settings saved. New orders will use these details.');
    } catch {
      setSettingsError('Network error while saving settings.');
    } finally {
      setSavingSettings(false);
    }
  }

  async function handleLogout() {
    await fetch('/api/admin/login', { method: 'DELETE' });
    setAuthenticated(false);
    setOrders([]);
  }

  async function handleDecision(
    orderId: string,
    decision: 'APPROVE' | 'REJECT',
    reason?: string
  ) {
    setActionError('');
    setActionBusyId(orderId);
    try {
      const res = await fetch(`/api/admin/payments/${orderId}/decision`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ decision, reason }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setActionError(data.error ?? 'Action failed.');
        return;
      }
      setRejectingId(null);
      setRejectReason('');
      await fetchPayments();
    } finally {
      setActionBusyId(null);
    }
  }

  if (!authenticated) {
    return (
      <section className="mx-auto max-w-md px-4 py-16 sm:px-6">
        <form
          onSubmit={handleLogin}
          className="rounded-2xl border border-[#70452b]/15 bg-white/95 p-6 shadow-sm"
        >
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#dce9d5] text-[#4c6b42]">
            <Lock className="h-5 w-5" />
          </div>
          <h1 className="mt-4 text-center font-display text-2xl font-bold text-[#28352a]">
            Admin Payment Verification
          </h1>
          <p className="mt-1 text-center text-xs text-[#5a6658]">
            Authorized UUFFF staff only.
          </p>

          {!passwordConfigured && (
            <div className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900">
              Set <code className="font-bold">ADMIN_PASSWORD</code> in{' '}
              <code>.env.local</code> and restart the server to enable admin
              sign-in.
            </div>
          )}

          <label className="mt-5 block text-xs font-semibold text-[#28352a]">
            Admin Password
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter admin password"
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#70452b]/20 bg-white px-3.5 py-2.5 text-base text-[#28352a] outline-none focus:border-[#70452b] sm:text-sm"
              required
            />
          </label>

          {loginError && (
            <p className="mt-3 text-xs font-semibold text-red-700" role="alert">
              {loginError}
            </p>
          )}

          <button
            type="submit"
            disabled={loggingIn || !passwordConfigured}
            className="mt-5 inline-flex min-h-[44px] w-full items-center justify-center rounded-full bg-[#70452b] px-5 py-2.5 text-sm font-semibold text-[#f6f2e7] disabled:opacity-50"
          >
            {loggingIn ? 'Signing in...' : 'Sign In'}
          </button>
        </form>
      </section>
    );
  }

  const pendingCount = orders.filter(
    (o) => o.paymentStatus === 'PENDING_VERIFICATION'
  ).length;
  const verifiedCount = orders.filter(
    (o) => o.paymentStatus === 'VERIFIED'
  ).length;
  const rejectedCount = orders.filter(
    (o) => o.paymentStatus === 'REJECTED'
  ).length;

  const filteredOrders =
    activeTab === 'ALL'
      ? orders
      : orders.filter((o) => o.paymentStatus === activeTab);

  return (
    <section className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#28352a] sm:text-3xl">
            Payment Verification Dashboard
          </h1>
          <p className="text-xs text-[#5a6658]">
            Review UPI screenshots, UTR references, and validation warnings.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void fetchPayments()}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[#70452b]/20 bg-white px-4 py-1.5 text-xs font-semibold text-[#28352a]"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`}
            />
            Refresh
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-4 py-1.5 text-xs font-semibold text-red-700"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </div>

      <form
        onSubmit={handleSavePaymentSettings}
        className="mt-6 rounded-2xl border border-[#70452b]/15 bg-white/95 p-4 shadow-xs sm:p-6"
      >
        <div>
          <h2 className="font-display text-lg font-semibold text-[#28352a]">
            UPI payment setup
          </h2>
          <p className="mt-1 text-xs text-[#5a6658]">
            New order QR codes include the final cart amount and a unique order reference.
          </p>
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="block text-xs font-semibold text-[#28352a]">
            UPI ID *
            <input
              value={upiId}
              onChange={(e) => setUpiId(e.target.value)}
              placeholder="yourname@bank"
              autoComplete="off"
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#70452b]/20 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#70452b]"
              required
            />
          </label>
          <label className="block text-xs font-semibold text-[#28352a]">
            Payee name *
            <input
              value={payeeName}
              onChange={(e) => setPayeeName(e.target.value)}
              maxLength={60}
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#70452b]/20 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#70452b]"
              required
            />
          </label>
          <label className="block text-xs font-semibold text-[#28352a] sm:col-span-2">
            Upload merchant QR image (optional)
            <span className="mt-1.5 flex min-h-[44px] items-center gap-2 rounded-xl border border-dashed border-[#70452b]/30 bg-[#f6f2e7]/60 px-3.5 py-2 text-sm font-normal text-[#5a6658]">
              <Upload className="h-4 w-4 shrink-0 text-[#70452b]" />
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => setMerchantQr(e.target.files?.[0] ?? null)}
                className="min-w-0 flex-1 text-xs"
              />
            </span>
            <span className="mt-1 block font-normal text-[#5a6658]">
              {merchantQr?.name ?? (hasMerchantQr ? 'Merchant QR reference is configured.' : 'JPG, PNG, or WebP · max 5 MB.')}
            </span>
          </label>
        </div>
        {hasMerchantQr && !merchantQr && (
          <div className="mt-4 flex items-center gap-3 rounded-xl bg-[#f6f2e7] p-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/api/admin/payment-settings/qr"
              alt="Saved merchant UPI QR reference"
              className="h-20 w-20 rounded-lg bg-white object-contain p-1"
            />
            <p className="text-xs text-[#5a6658]">
              Merchant QR reference. Customer checkouts use a fresh QR with the amount and order reference encoded from the UPI ID above.
            </p>
          </div>
        )}
        {settingsError && <p className="mt-3 text-xs font-semibold text-red-700" role="alert">{settingsError}</p>}
        {settingsMessage && <p className="mt-3 text-xs font-semibold text-[#2f6f44]" role="status">{settingsMessage}</p>}
        <button
          type="submit"
          disabled={savingSettings}
          className="mt-4 inline-flex min-h-[42px] items-center justify-center rounded-full bg-[#70452b] px-5 py-2 text-xs font-semibold text-[#f6f2e7] disabled:opacity-50"
        >
          {savingSettings ? 'Saving…' : 'Save UPI setup'}
        </button>
      </form>

      {/* Summary Tabs */}
      <div className="mt-6 flex flex-wrap gap-2">
        {(
          [
            ['PENDING_VERIFICATION', `Pending (${pendingCount})`],
            ['VERIFIED', `Verified (${verifiedCount})`],
            ['REJECTED', `Rejected (${rejectedCount})`],
            ['ALL', `All Orders (${orders.length})`],
          ] as const
        ).map(([tab, label]) => (
          <button
            key={tab}
            type="button"
            onClick={() => setActiveTab(tab)}
            className={`min-h-[38px] rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
              activeTab === tab
                ? 'bg-[#70452b] text-[#f6f2e7]'
                : 'border border-[#70452b]/15 bg-white text-[#28352a]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {actionError && (
        <p className="mt-4 text-xs font-semibold text-red-700" role="alert">
          {actionError}
        </p>
      )}

      {/* Orders List */}
      <div className="mt-6 space-y-4">
        {filteredOrders.length === 0 ? (
          <div className="rounded-2xl border border-[#70452b]/12 bg-white/85 p-8 text-center text-sm text-[#5a6658]">
            No orders in this category.
          </div>
        ) : (
          filteredOrders.map((order) => {
            const sub = order.paymentSubmission;
            const screenshotUrl = sub
              ? `/api/admin/screenshots/${encodeURIComponent(
                  sub.screenshotFilename
                )}`
              : null;

            return (
              <article
                key={order.orderId}
                className="rounded-2xl border border-[#70452b]/15 bg-white/95 p-4 shadow-xs sm:p-6"
              >
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#70452b]/10 pb-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-display text-lg font-bold text-[#28352a]">
                        {order.orderId}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          order.paymentStatus === 'VERIFIED'
                            ? 'bg-[#dce9d5] text-[#2f6f44]'
                            : order.paymentStatus === 'REJECTED'
                              ? 'bg-red-100 text-red-800'
                              : order.paymentStatus === 'PENDING_VERIFICATION'
                                ? 'bg-amber-100 text-amber-900'
                                : 'bg-gray-100 text-gray-700'
                        }`}
                      >
                        {order.paymentStatus}
                      </span>
                      <span className="rounded-full bg-[#f4e8d2] px-2.5 py-0.5 text-[11px] font-semibold text-[#70452b]">
                        Order: {order.status}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#5a6658]">
                      Created: {new Date(order.createdAt).toLocaleString()}
                      {sub &&
                        ` · Submitted: ${new Date(
                          sub.submittedAt
                        ).toLocaleString()}`}
                      {order.verifiedAt &&
                        ` · Verified: ${new Date(
                          order.verifiedAt
                        ).toLocaleString()}`}
                    </p>
                  </div>

                  <div className="text-right">
                    <span className="font-display text-xl font-bold text-[#70452b]">
                      ₹{order.totalAmount}
                    </span>
                    <p className="text-[11px] text-[#5a6658]">
                      Items ₹{order.subtotal} + Courier ₹{order.courierCharges}
                    </p>
                  </div>
                </div>

                <div className="mt-4 grid gap-5 lg:grid-cols-12">
                  {/* Customer & Items */}
                  <div className="space-y-3 text-xs sm:text-sm lg:col-span-5">
                    <div>
                      <p className="font-semibold text-[#28352a]">
                        {order.customer.name} · {order.customer.phone}
                      </p>
                      <p className="text-xs text-[#5a6658]">
                        {order.customer.address}, {order.customer.city},{' '}
                        {order.customer.state} – {order.customer.pin}
                      </p>
                    </div>

                    <ul className="space-y-1 rounded-xl bg-[#f6f2e7] p-3 text-xs">
                      {order.items.map((item) => (
                        <li
                          key={item.slug}
                          className="flex justify-between gap-2"
                        >
                          <span>
                            {item.name} × {item.quantityKg} kg
                          </span>
                          <span className="font-semibold">
                            ₹{item.lineTotal}
                          </span>
                        </li>
                      ))}
                    </ul>

                    {order.rejectionReason && (
                      <p className="rounded-xl bg-red-50 px-3 py-2 text-xs text-red-800">
                        <strong>Rejection Reason:</strong>{' '}
                        {order.rejectionReason}
                      </p>
                    )}
                  </div>

                  {/* UTR, OCR & Validation Warnings */}
                  <div className="space-y-2.5 text-xs lg:col-span-4">
                    {sub ? (
                      <>
                        <div className="rounded-xl border border-[#70452b]/12 bg-[#f6f2e7]/60 p-3">
                          <p>
                            <strong>Submitted UTR:</strong> {sub.utr}
                          </p>
                          <p className="mt-1">
                            <strong>OCR Amount:</strong>{' '}
                            {sub.validation.extractedAmount !== null
                              ? `₹${sub.validation.extractedAmount}`
                              : 'Not extracted'}
                          </p>
                          <p className="mt-1">
                            <strong>OCR UTR:</strong>{' '}
                            {sub.validation.extractedUtr ?? 'Not extracted'}
                          </p>
                          <p className="mt-1">
                            <strong>Image Size:</strong>{' '}
                            {sub.validation.imageWidth &&
                            sub.validation.imageHeight
                              ? `${sub.validation.imageWidth}×${sub.validation.imageHeight}`
                              : 'Unknown'}{' '}
                            ({(sub.screenshotSizeBytes / 1024).toFixed(0)} KB)
                          </p>
                        </div>

                        {sub.validation.warnings.length > 0 && (
                          <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-amber-900">
                            <p className="flex items-center gap-1.5 font-semibold">
                              <AlertTriangle className="h-3.5 w-3.5" />
                              Validation Warnings
                            </p>
                            <ul className="mt-1 list-disc space-y-0.5 pl-4">
                              {sub.validation.warnings.map((w) => (
                                <li key={w}>{w}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </>
                    ) : (
                      <p className="flex items-center gap-1.5 text-[#5a6658]">
                        <Clock className="h-4 w-4" />
                        Customer has not uploaded payment details yet.
                      </p>
                    )}
                  </div>

                  {/* Screenshot + Approve / Reject Actions */}
                  <div className="flex flex-col justify-between gap-3 lg:col-span-3">
                    {screenshotUrl && (
                      <button
                        type="button"
                        onClick={() => setZoomScreenshot(screenshotUrl)}
                        className="relative aspect-[3/4] max-h-48 w-full overflow-hidden rounded-xl border border-[#70452b]/15 bg-[#f6f2e7]"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={screenshotUrl}
                          alt={`Payment screenshot for ${order.orderId}`}
                          className="h-full w-full object-contain"
                        />
                      </button>
                    )}

                    {order.paymentStatus === 'PENDING_VERIFICATION' && (
                      <div className="space-y-2">
                        <div className="flex gap-2">
                          <button
                            type="button"
                            disabled={actionBusyId === order.orderId}
                            onClick={() =>
                              void handleDecision(order.orderId, 'APPROVE')
                            }
                            className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-full bg-[#2f6f44] px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Approve
                          </button>
                          <button
                            type="button"
                            disabled={actionBusyId === order.orderId}
                            onClick={() => {
                              setRejectingId(order.orderId);
                              setRejectReason('');
                            }}
                            className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-full border border-red-300 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700"
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            Reject
                          </button>
                        </div>

                        {rejectingId === order.orderId && (
                          <div className="space-y-2 rounded-xl border border-red-200 bg-red-50/70 p-2.5">
                            <input
                              type="text"
                              value={rejectReason}
                              onChange={(e) => setRejectReason(e.target.value)}
                              placeholder="Enter rejection reason..."
                              className="w-full rounded-lg border border-red-200 bg-white px-2.5 py-1.5 text-xs text-[#28352a]"
                            />
                            <button
                              type="button"
                              disabled={!rejectReason.trim()}
                              onClick={() =>
                                void handleDecision(
                                  order.orderId,
                                  'REJECT',
                                  rejectReason
                                )
                              }
                              className="w-full rounded-full bg-red-700 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
                            >
                              Confirm Rejection
                            </button>
                          </div>
                        )}
                      </div>
                    )}

                    {order.paymentStatus === 'VERIFIED' && (
                      <div className="flex items-center justify-center gap-1.5 rounded-xl bg-[#dce9d5] py-2 text-xs font-semibold text-[#2f6f44]">
                        <ShieldCheck className="h-4 w-4" />
                        Verified &amp; Confirmed
                      </div>
                    )}
                  </div>
                </div>
              </article>
            );
          })
        )}
      </div>

      {/* Audit Log */}
      {auditLogs.length > 0 && (
        <div className="mt-10 rounded-2xl border border-[#70452b]/15 bg-white/90 p-5">
          <h2 className="font-display text-lg font-bold text-[#28352a]">
            Audit &amp; Verification History
          </h2>
          <ul className="mt-3 max-h-64 space-y-2 overflow-y-auto text-xs">
            {auditLogs.slice(0, 30).map((log) => (
              <li
                key={log.id}
                className="flex flex-wrap items-center justify-between gap-2 border-b border-[#70452b]/10 pb-1.5"
              >
                <span>
                  <strong className="text-[#70452b]">{log.action}</strong> (
                  {log.actor}) · {log.orderId} — {log.details}
                </span>
                <span className="text-[#5a6658]">
                  {new Date(log.timestamp).toLocaleString()}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Screenshot Zoom Modal */}
      {zoomScreenshot && (
        <div
          onClick={() => setZoomScreenshot(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4"
        >
          <button
            type="button"
            onClick={() => setZoomScreenshot(null)}
            aria-label="Close screenshot"
            className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#28352a]"
          >
            <X className="h-5 w-5" />
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={zoomScreenshot}
            alt="Full payment screenshot"
            className="max-h-[88dvh] max-w-full rounded-xl object-contain"
          />
        </div>
      )}
    </section>
  );
}

