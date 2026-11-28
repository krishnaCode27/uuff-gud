export const paymentConfig = {
  /**
   * Central UPI QR image path. Replace the file in public/images/payment/
   * or update this path to change the QR across the checkout & payment flow.
   */
  upiQrImage: '/images/payment/upi-qr.jpg',
  /** Optional UPI ID shown with a Copy button on the payment page. */
  upiId: 'vivek.2780@ptyes',
  payeeName: 'UUFFF – Dil Se Delicious',
  qrSessionSeconds: 60,
  maxScreenshotBytes: 5 * 1024 * 1024, // 5 MB
  allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp'] as const,
} as const;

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

