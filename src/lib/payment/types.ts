export type PaymentStatus =
  | 'AWAITING_PAYMENT'
  | 'PENDING_VERIFICATION'
  | 'VERIFIED'
  | 'REJECTED';

export type OrderStatus = 'PENDING' | 'CONFIRMED' | 'CANCELLED';

export type ShiprocketSyncStatus =
  | 'not_created'
  | 'processing'
  | 'created'
  | 'failed'
  | 'retry_required';

export interface OrderItemRecord {
  slug: string;
  name: string;
  pricePerKg: number;
  quantityKg: number;
  lineTotal: number;
}

export interface CustomerDetails {
  name: string;
  phone: string;
  email?: string;
  address: string;
  city: string;
  state: string;
  pin: string;
}

export interface OcrValidationResult {
  extractedAmount: number | null;
  extractedUtr: string | null;
  extractedStatus: string | null;
  imageWidth: number | null;
  imageHeight: number | null;
  warnings: string[];
  analyzedAt: string;
}

export interface PaymentSubmission {
  utr: string;
  screenshotFilename: string;
  screenshotMimeType: string;
  screenshotSizeBytes: number;
  screenshotSha256: string;
  submittedAt: string;
  validation: OcrValidationResult;
}

export interface OrderRecord {
  orderId: string;
  idempotencyKey: string;
  source?: 'checkout' | 'admin_whatsapp';
  items: OrderItemRecord[];
  totalKg: number;
  subtotal: number;
  courierCharges: number;
  totalAmount: number;
  customer: CustomerDetails;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentVerifiedBy?: string | null;
  rejectionReason: string | null;
  paymentSubmission: PaymentSubmission | null;
  paymentHistory: PaymentSubmission[];
  createdAt: string;
  updatedAt: string;
  verifiedAt: string | null;
  qrSessionExpiresAt?: string;
  // Shiprocket sync fields (manual admin-triggered only after payment verification)
  shiprocketStatus?: ShiprocketSyncStatus;
  shiprocketOrderId?: number | null;
  shiprocketShipmentId?: number | null;
  shiprocketAttempts?: number;
  shiprocketLastError?: string | null;
  shiprocketLastAttemptAt?: string | null;
  shiprocketCreatedAt?: string | null;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  action: string;
  actor: 'customer' | 'admin' | 'system';
  orderId: string;
  details: string;
}
