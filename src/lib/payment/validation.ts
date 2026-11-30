import { z } from 'zod';
import { getFlavourBySlug } from '@/data/products';

/**
 * Strips control characters and collapses excessive whitespace to prevent log injection
 * and malformed payloads. HTML escaping is handled by React JSX on render.
 */
export function sanitizeText(value: string): string {
  return value
    .replace(/[\u0000-\u001F\u007F<>]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export const adminOrderItemInputSchema = z.object({
  slug: z.string().trim().min(1).max(60),
  quantityKg: z.coerce.number().int().min(1).max(50),
});

export const adminCreateOrderSchema = z.object({
  customer: z.object({
    name: z
      .string()
      .transform(sanitizeText)
      .pipe(z.string().min(2, 'Customer name is required').max(80)),
    phone: z
      .string()
      .transform((v) => v.replace(/[\s-]/g, '').replace(/^\+?91/, '').trim())
      .pipe(
        z
          .string()
          .regex(
            /^[6-9]\d{9}$/,
            'Enter a valid 10-digit Indian mobile number.'
          )
      ),
    email: z
      .string()
      .trim()
      .max(120)
      .optional()
      .or(z.literal(''))
      .refine(
        (v) => !v || z.string().email().safeParse(v).success,
        'Enter a valid email address.'
      ),
    address: z
      .string()
      .transform(sanitizeText)
      .pipe(z.string().min(5, 'Full delivery address is required').max(240)),
    city: z
      .string()
      .transform(sanitizeText)
      .pipe(z.string().min(2, 'City is required').max(60)),
    state: z
      .string()
      .transform(sanitizeText)
      .pipe(z.string().min(2, 'State is required').max(60)),
    pin: z
      .string()
      .trim()
      .regex(/^\d{6}$/, 'Enter a valid 6-digit Indian PIN code.'),
  }),
  items: z
    .array(adminOrderItemInputSchema)
    .min(1, 'Select at least one flavour.')
    .max(20, 'Maximum 20 line items per order.'),
  courierCharges: z.coerce
    .number()
    .int('Courier charge must be a whole rupee amount.')
    .min(0, 'Courier charge cannot be negative.')
    .max(10000, 'Courier charge exceeds allowed limit.'),
});

export function resolveTrustedOrderItems(
  items: Array<{ slug: string; quantityKg: number }>
) {
  const merged = new Map<string, number>();
  for (const entry of items) {
    const flavour = getFlavourBySlug(entry.slug);
    if (!flavour) {
      throw new Error(`Unknown product flavour: ${entry.slug}`);
    }
    const prev = merged.get(flavour.slug) ?? 0;
    const next = prev + entry.quantityKg;
    if (next < 1 || next > 50) {
      throw new Error(`Quantity for ${flavour.name} must be between 1 and 50 kg.`);
    }
    merged.set(flavour.slug, next);
  }

  let totalKg = 0;
  let subtotalPaise = 0;
  const resolved = Array.from(merged.entries()).map(([slug, quantityKg]) => {
    const flavour = getFlavourBySlug(slug)!;
    const linePaise = Math.round(flavour.price * 100) * quantityKg;
    totalKg += quantityKg;
    subtotalPaise += linePaise;
    return {
      slug: flavour.slug,
      name: flavour.name,
      pricePerKg: flavour.price,
      quantityKg,
      lineTotal: Math.round(linePaise / 100),
    };
  });

  return {
    items: resolved,
    totalKg,
    subtotal: Math.round(subtotalPaise / 100),
  };
}
