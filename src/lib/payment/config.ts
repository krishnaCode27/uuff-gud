export const paymentConfig = {
  qrSessionSeconds: 60,
  maxScreenshotBytes: 5 * 1024 * 1024, // 5 MB
  allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp'] as const,
} as const;

export function buildUpiPaymentUri({
  upiId,
  payeeName,
  amount,
  orderId,
}: {
  upiId: string;
  payeeName: string;
  amount: number;
  orderId: string;
}): string {
  const params = new URLSearchParams({
    pa: upiId,
    pn: payeeName,
    am: amount.toFixed(2),
    cu: 'INR',
    tr: orderId,
    tn: `UUFFF order ${orderId}`,
  });
  return `upi://pay?${params.toString()}`;
}

/**
 * Calculates courier charges separately based on delivery state and total weight (kg).
 * Keeps pricing logic centralized and easy to replace when a shipping/PG API is added.
 */
export function calculateCourierCharges(state: string, totalKg: number): number {
  const safeKg = Math.max(1, Math.round(totalKg));
  const normalizedState = state.trim().toLowerCase();
  const isLocalNcr =
    normalizedState === 'delhi' ||
    normalizedState === 'new delhi' ||
    normalizedState === 'haryana' ||
    normalizedState === 'uttar pradesh';

  const base = isLocalNcr ? 60 : 90;
  const perExtraKg = isLocalNcr ? 20 : 30;
  return base + Math.max(0, safeKg - 1) * perExtraKg;
}

