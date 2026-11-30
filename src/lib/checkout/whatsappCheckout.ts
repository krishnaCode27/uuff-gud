import { getFlavourBySlug } from '@/data/products';
import { calculateCourierCharges } from '@/lib/payment/config';

export type UpiAppId = 'phonepe' | 'gpay' | 'paytm';

export interface SecureUpiAppLink {
  id: UpiAppId;
  label: string;
  logo: string;
  href: string;
}

const UPI_ID_REGEX = /^[A-Za-z0-9._-]{2,256}@[A-Za-z0-9.-]{2,64}$/;
const ALLOWED_UPI_SCHEMES: Record<UpiAppId, string> = {
  phonepe: 'phonepe://pay?',
  gpay: 'gpay://upi/pay?',
  paytm: 'paytmmp://pay?',
};

/**
 * Builds securely encoded, scheme-allowlisted UPI payment links for
 * PhonePe, Google Pay, and Paytm using only validated UPI ID and
 * catalog-computed payable amount.
 */
export function buildSecureUpiAppLinks({
  upiId,
  payeeName,
  amount,
  orderRef,
}: {
  upiId: string;
  payeeName: string;
  amount: number;
  orderRef: string;
}): SecureUpiAppLink[] {
  const cleanUpi = upiId.trim();
  const safeAmount = Math.round(Number(amount));
  if (
    !UPI_ID_REGEX.test(cleanUpi) ||
    !Number.isFinite(safeAmount) ||
    safeAmount <= 0 ||
    !/^UUFFF-[A-Z0-9-]{6,40}$/.test(orderRef)
  ) {
    return [];
  }

  const safePayee = sanitizeWhatsappInput(payeeName) || 'Trideva Naturals';
  const params = new URLSearchParams({
    pa: cleanUpi,
    pn: safePayee.slice(0, 60),
    am: safeAmount.toFixed(2),
    cu: 'INR',
    tr: orderRef,
    tn: `UUFFF order ${orderRef}`,
  }).toString();

  const apps: Array<{ id: UpiAppId; label: string; logo: string }> = [
    { id: 'phonepe', label: 'PhonePe', logo: '/images/payment/apps/phonepe.png' },
    {
      id: 'gpay',
      label: 'Google Pay',
      logo: '/images/payment/apps/google-pay.png',
    },
    { id: 'paytm', label: 'Paytm', logo: '/images/payment/apps/paytm.png' },
  ];

  return apps.map((app) => ({
    ...app,
    href: `${ALLOWED_UPI_SCHEMES[app.id]}${params}`,
  }));
}

export interface CheckoutCustomerInput {
  fullName: string;
  phone: string;
  houseNo: string;
  street: string;
  city: string;
  state: string;
  pin: string;
  deliveryInstructions?: string;
}

export interface CheckoutCartItemInput {
  slug: string;
  quantity: number;
}

export interface ValidatedCheckoutItem {
  slug: string;
  name: string;
  quantityKg: number;
  unitPrice: number;
  itemTotal: number;
}

export type CheckoutFieldName =
  | 'fullName'
  | 'phone'
  | 'houseNo'
  | 'street'
  | 'city'
  | 'state'
  | 'pin'
  | 'deliveryInstructions';

export type CheckoutFieldErrors = Partial<Record<CheckoutFieldName, string>>;

export function sanitizeWhatsappInput(value: string): string {
  return value
    .replace(/[\u0000-\u001F\u007F<>]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function normalizeIndianPhone(raw: string): string {
  const digits = raw.replace(/[^\d]/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits.slice(2);
  }
  if (digits.length === 11 && digits.startsWith('0')) {
    return digits.slice(1);
  }
  return digits;
}

export function validateCheckoutCustomer(input: CheckoutCustomerInput): {
  ok: boolean;
  errors: CheckoutFieldErrors;
  sanitized: CheckoutCustomerInput;
} {
  const fullName = sanitizeWhatsappInput(input.fullName);
  const phone = normalizeIndianPhone(input.phone);
  const houseNo = sanitizeWhatsappInput(input.houseNo);
  const street = sanitizeWhatsappInput(input.street);
  const city = sanitizeWhatsappInput(input.city);
  const state = sanitizeWhatsappInput(input.state);
  const pin = input.pin.replace(/\D/g, '').trim();
  const deliveryInstructions = sanitizeWhatsappInput(
    input.deliveryInstructions ?? ''
  );

  const errors: CheckoutFieldErrors = {};

  if (
    fullName.length < 2 ||
    fullName.length > 80 ||
    !/^[A-Za-z][A-Za-z\s.'-]{1,79}$/.test(fullName)
  ) {
    errors.fullName =
      'Enter a valid full name (letters, spaces, dots, or hyphens only).';
  }

  if (!/^[6-9]\d{9}$/.test(phone)) {
    errors.phone = 'Enter a valid 10-digit Indian mobile number.';
  }

  if (houseNo.length < 2 || houseNo.length > 100) {
    errors.houseNo = 'Enter your house number, flat, or building name.';
  }

  if (street.length < 2 || street.length > 140) {
    errors.street = 'Enter your street, sector, or locality.';
  }

  if (city.length < 2 || city.length > 60) {
    errors.city = 'Enter a valid city or district.';
  }

  if (state.length < 2 || state.length > 60) {
    errors.state = 'Enter a valid state.';
  }

  if (!/^\d{6}$/.test(pin)) {
    errors.pin = 'PIN code must be exactly 6 digits.';
  }

  if (deliveryInstructions.length > 200) {
    errors.deliveryInstructions =
      'Delivery instructions must be 200 characters or fewer.';
  }

  return {
    ok: Object.keys(errors).length === 0,
    errors,
    sanitized: {
      fullName,
      phone,
      houseNo,
      street,
      city,
      state,
      pin,
      deliveryInstructions,
    },
  };
}

export function validateAndComputeCheckoutCart(
  rawItems: CheckoutCartItemInput[],
  state: string,
  discountAmount = 0
):
  | {
      ok: true;
      items: ValidatedCheckoutItem[];
      totalKg: number;
      subtotal: number;
      shippingCharges: number;
      discount: number;
      finalTotal: number;
    }
  | { ok: false; error: string } {
  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    return { ok: false, error: 'Your bag is empty. Add at least one flavour.' };
  }
  if (rawItems.length > 20) {
    return { ok: false, error: 'Maximum 20 items allowed per order.' };
  }

  const merged = new Map<string, number>();
  for (const entry of rawItems) {
    const flavour = getFlavourBySlug(String(entry.slug ?? ''));
    if (!flavour) {
      return { ok: false, error: 'Cart contains an unavailable product.' };
    }
    const qty = Number(entry.quantity);
    if (!Number.isInteger(qty) || qty <= 0 || qty > 50) {
      return {
        ok: false,
        error: `Quantity for ${flavour.name} must be between 1 and 50 kg.`,
      };
    }
    const nextQty = (merged.get(flavour.slug) ?? 0) + qty;
    if (nextQty > 50) {
      return {
        ok: false,
        error: `Total quantity for ${flavour.name} cannot exceed 50 kg.`,
      };
    }
    merged.set(flavour.slug, nextQty);
  }

  let totalKg = 0;
  let subtotalPaise = 0;
  const items: ValidatedCheckoutItem[] = [];

  for (const [slug, quantityKg] of merged.entries()) {
    const flavour = getFlavourBySlug(slug)!;
    const unitPaise = Math.round(flavour.price * 100);
    const linePaise = unitPaise * quantityKg;
    totalKg += quantityKg;
    subtotalPaise += linePaise;
    items.push({
      slug: flavour.slug,
      name: flavour.name,
      quantityKg,
      unitPrice: flavour.price,
      itemTotal: Math.round(linePaise / 100),
    });
  }

  const subtotal = Math.round(subtotalPaise / 100);
  const shippingCharges = calculateCourierCharges(state, totalKg);
  const safeDiscount = Math.max(
    0,
    Math.min(subtotal, Math.round(Number(discountAmount) || 0))
  );
  const finalTotal = subtotal + shippingCharges - safeDiscount;

  return {
    ok: true,
    items,
    totalKg,
    subtotal,
    shippingCharges,
    discount: safeDiscount,
    finalTotal,
  };
}

export function generateTemporaryOrderRef(): string {
  const now = new Date();
  const datePart = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(
    2,
    '0'
  )}${String(now.getDate()).padStart(2, '0')}`;
  const rand = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `UUFFF-WA-${datePart}-${rand}`;
}

export interface WhatsappMessageParams {
  tempOrderRef: string;
  customer: CheckoutCustomerInput;
  items: ValidatedCheckoutItem[];
  subtotal: number;
  shippingCharges: number;
  discount: number;
  finalTotal: number;
  upiId?: string;
  payeeName?: string;
  customerMarkedPaid: boolean;
  utrNote?: string;
}

export function buildWhatsappOrderMessage(
  params: WhatsappMessageParams
): string {
  const {
    tempOrderRef,
    customer,
    items,
    subtotal,
    shippingCharges,
    discount,
    finalTotal,
    upiId,
    payeeName,
    customerMarkedPaid,
    utrNote,
  } = params;

  const cleanUpiId = sanitizeWhatsappInput(upiId ?? '');
  const cleanPayee = sanitizeWhatsappInput(payeeName ?? '');
  const cleanUtr = sanitizeWhatsappInput(utrNote ?? '');

  const paymentStatusText = customerMarkedPaid
    ? 'UNVERIFIED (Customer indicated UPI payment made — pending manual verification)'
    : 'Awaiting verification';

  const upiInstructionLine = cleanUpiId
    ? `UPI ID: ${cleanUpiId}${cleanPayee ? ` (${cleanPayee})` : ''} — Pay exact ₹${finalTotal} (No COD)`
    : 'Please share UPI ID / QR to complete advance payment (No COD)';

  const addressLines = [
    `${customer.houseNo}, ${customer.street}`,
    `${customer.city}, ${customer.state} - ${customer.pin}`,
    customer.deliveryInstructions
      ? `Delivery Note: ${customer.deliveryInstructions}`
      : null,
  ].filter((line): line is string => Boolean(line));

  const itemLines = items.map(
    (item, idx) =>
      `${idx + 1}. ${item.name} — ${item.quantityKg} kg × ₹${item.unitPrice}/kg = ₹${item.itemTotal}`
  );

  return [
    'Hello UUFFF – Dil Se Delicious (Trideva Naturals)!',
    'I would like to place an order for manual confirmation:',
    '',
    `Order Reference: ${tempOrderRef}`,
    `Customer: ${customer.fullName}`,
    `Mobile: +91 ${customer.phone}`,
    '',
    'Delivery Address:',
    ...addressLines,
    '',
    'Order Items:',
    ...itemLines,
    '',
    `Subtotal: ₹${subtotal}`,
    `Shipping Charges: ₹${shippingCharges}`,
    ...(discount > 0 ? [`Discount: -₹${discount}`] : []),
    `Final Payable Amount: ₹${finalTotal}`,
    '',
    'Payment Method: Manual UPI / QR (No COD)',
    `Payment Instructions: ${upiInstructionLine}`,
    `Payment Status: ${paymentStatusText}`,
    ...(cleanUtr ? [`Customer Reference / UTR: ${cleanUtr}`] : []),
    '',
    'Please confirm my order and delivery timeline. Thank you!',
  ].join('\n');
}

export function buildWhatsappOrderUrl(
  whatsappNumber: string,
  message: string
): { ok: true; url: string } | { ok: false; error: string } {
  const cleanNumber = whatsappNumber.replace(/[^\d]/g, '');
  if (!cleanNumber || cleanNumber.length < 10) {
    return {
      ok: false,
      error:
        'Order WhatsApp number is not configured. Please contact Trideva Naturals directly.',
    };
  }
  return {
    ok: true,
    url: `https://wa.me/${cleanNumber}?text=${encodeURIComponent(message)}`,
  };
}
