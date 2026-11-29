export type PaymentStatus =
  | 'AWAITING_PAYMENT'
  | 'PENDING_VERIFICATION'
  | 'VERIFIED'
  | 'REJECTED';

export type OrderStatus = 'PENDING' | 'CONFIRMED' | 'CANCELLED';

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
  items: OrderItemRecord[];
  totalKg: number;
  subtotal: number;
  courierCharges: number;
  totalAmount: number;
  customer: CustomerDetails;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  rejectionReason: string | null;
  paymentSubmission: PaymentSubmission | null;
  paymentHistory: PaymentSubmission[];
  createdAt: string;
  updatedAt: string;
  verifiedAt: string | null;
  qrSessionExpiresAt?: string;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  action: string;
  actor: 'customer' | 'admin' | 'system';
  orderId: string;
  details: string;
}

