import { getShiprocketPackageConfig } from '@/lib/payment/config';
import {
  acquireShiprocketLock,
  appendAuditLog,
  clearCachedShiprocketToken,
  getCachedShiprocketToken,
  listStaleProcessingOrderIds,
  markShiprocketCreated,
  markShiprocketFailed,
  setCachedShiprocketToken,
} from '@/lib/payment/store';
import type { OrderRecord } from '@/lib/payment/types';

const SHIPROCKET_BASE_URL = 'https://apiv2.shiprocket.in/v1/external';
const TOKEN_TTL_MS = 9.5 * 24 * 60 * 60 * 1000; // Shiprocket tokens last 10 days (240h)
const AUTH_TIMEOUT_MS = 10_000;
const ORDER_TIMEOUT_MS = 12_000;

export class ShiprocketIntegrationError extends Error {
  readonly statusCode: number;
  readonly retryable: boolean;
  readonly isUncertainTimeout: boolean;

  constructor(
    message: string,
    opts?: {
      statusCode?: number;
      retryable?: boolean;
      isUncertainTimeout?: boolean;
    }
  ) {
    super(message);
    this.name = 'ShiprocketIntegrationError';
    this.statusCode = opts?.statusCode ?? 502;
    this.retryable = opts?.retryable ?? true;
    this.isUncertainTimeout = opts?.isUncertainTimeout ?? false;
  }
}

export interface ShiprocketAuthResponse {
  token?: string;
  message?: string;
}

export interface ShiprocketCreateOrderResponse {
  order_id?: number;
  shipment_id?: number;
  status?: string;
  status_code?: number;
  message?: string;
  errors?: Record<string, string[] | string>;
}

export interface ShiprocketLookupOrderItem {
  id?: number;
  channel_order_id?: string;
  shipments?: Array<{ id?: number }>;
}

export interface ShiprocketLookupResponse {
  data?: ShiprocketLookupOrderItem[];
}

export function isShiprocketConfigured(): boolean {
  return Boolean(
    process.env.SHIPROCKET_EMAIL?.trim() &&
      process.env.SHIPROCKET_PASSWORD?.trim() &&
      process.env.SHIPROCKET_PICKUP_LOCATION?.trim()
  );
}

function sanitizeShiprocketMessage(raw: string): string {
  return raw
    .replace(/Bearer\s+[A-Za-z0-9\-._~+/]+=*/gi, 'Bearer [REDACTED]')
    .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, '[EMAIL]')
    .replace(/\b[6-9]\d{9}\b/g, '[PHONE]')
    .replace(/[\r\n]+/g, ' ')
    .trim()
    .slice(0, 220);
}

function formatIstOrderDate(isoDate: string): string {
  const date = new Date(isoDate);
  const istMs = date.getTime() + 5.5 * 60 * 60 * 1000;
  const ist = new Date(Number.isFinite(istMs) ? istMs : Date.now());
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${ist.getUTCFullYear()}-${pad(ist.getUTCMonth() + 1)}-${pad(
    ist.getUTCDate()
  )} ${pad(ist.getUTCHours())}:${pad(ist.getUTCMinutes())}:${pad(
    ist.getUTCSeconds()
  )}`;
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs: number
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw new ShiprocketIntegrationError(
        'Shiprocket request timed out. Will verify order status before retrying.',
        { statusCode: 504, retryable: true, isUncertainTimeout: true }
      );
    }
    throw new ShiprocketIntegrationError(
      'Network error communicating with Shiprocket.',
      { statusCode: 502, retryable: true, isUncertainTimeout: true }
    );
  } finally {
    clearTimeout(timer);
  }
}

async function authenticateShiprocket(): Promise<string> {
  const email = process.env.SHIPROCKET_EMAIL?.trim();
  const password = process.env.SHIPROCKET_PASSWORD?.trim();
  if (!email || !password) {
    throw new ShiprocketIntegrationError(
      'Shiprocket credentials are not configured on the server.',
      { statusCode: 503, retryable: false }
    );
  }

  const res = await fetchWithTimeout(
    `${SHIPROCKET_BASE_URL}/auth/login`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    },
    AUTH_TIMEOUT_MS
  );

  const data = (await res.json().catch(() => ({}))) as ShiprocketAuthResponse;
  if (!res.ok || !data.token) {
    const msg =
      res.status === 401 || res.status === 403
        ? 'Shiprocket authentication failed: invalid API user credentials.'
        : sanitizeShiprocketMessage(
            data.message || `Shiprocket auth error (${res.status}).`
          );
    throw new ShiprocketIntegrationError(msg, {
      statusCode: res.status === 401 || res.status === 403 ? 401 : 502,
      retryable: res.status >= 500,
    });
  }

  const expiresAt = new Date(Date.now() + TOKEN_TTL_MS).toISOString();
  await setCachedShiprocketToken(data.token, expiresAt);
  return data.token;
}

async function getValidShiprocketToken(forceRefresh = false): Promise<string> {
  if (!forceRefresh) {
    const cached = await getCachedShiprocketToken();
    if (cached) return cached.token;
  } else {
    await clearCachedShiprocketToken();
  }
  return authenticateShiprocket();
}

async function callShiprocketAuthorized(
  pathAndQuery: string,
  init: Omit<RequestInit, 'headers'> & { headers?: Record<string, string> },
  timeoutMs: number
): Promise<Response> {
  let token = await getValidShiprocketToken(false);
  let res = await fetchWithTimeout(
    `${SHIPROCKET_BASE_URL}${pathAndQuery}`,
    {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...init.headers,
        Authorization: `Bearer ${token}`,
      },
    },
    timeoutMs
  );

  if (res.status === 401) {
    token = await getValidShiprocketToken(true);
    res = await fetchWithTimeout(
      `${SHIPROCKET_BASE_URL}${pathAndQuery}`,
      {
        ...init,
        headers: {
          'Content-Type': 'application/json',
          ...init.headers,
          Authorization: `Bearer ${token}`,
        },
      },
      timeoutMs
    );
  }

  return res;
}

export function buildShiprocketAdhocPayload(order: OrderRecord) {
  const pkg = getShiprocketPackageConfig();
  const nameParts = order.customer.name.trim().split(/\s+/).filter(Boolean);
  const firstName = nameParts[0] || 'Customer';
  const lastName = nameParts.slice(1).join(' ');
  const weightKg = Number(
    Math.max(0.1, pkg.perKgGrossWeightKg * order.totalKg).toFixed(2)
  );

  return {
    order_id: order.orderId,
    order_date: formatIstOrderDate(order.createdAt),
    pickup_location: pkg.pickupLocation,
    comment: 'UUFFF Prepaid Order (Manual UPI Verified)',
    billing_customer_name: firstName,
    billing_last_name: lastName,
    billing_address: order.customer.address,
    billing_city: order.customer.city,
    billing_pincode: order.customer.pin,
    billing_state: order.customer.state,
    billing_country: 'India',
    billing_email: order.customer.email?.trim() || 'orders@uufff.in',
    billing_phone: order.customer.phone,
    shipping_is_billing: true,
    order_items: order.items.map((item) => ({
      name: item.name,
      sku: `UUFFF-${item.slug.toUpperCase()}`,
      units: item.quantityKg,
      selling_price: item.pricePerKg,
      discount: 0,
      tax: 0,
    })),
    payment_method: 'Prepaid' as const,
    shipping_charges: order.courierCharges,
    giftwrap_charges: 0,
    transaction_charges: 0,
    total_discount: 0,
    sub_total: order.subtotal,
    length: pkg.lengthCm,
    breadth: pkg.breadthCm,
    height: pkg.heightCm,
    weight: weightKg,
  };
}

/**
 * Looks up an order in Shiprocket by website orderId (mapped to channel_order_id)
 * before retrying or resolving a stale `processing` lock.
 */
export async function lookupShiprocketOrderByWebsiteId(websiteOrderId: string): Promise<{
  found: boolean;
  shiprocketOrderId: number | null;
  shiprocketShipmentId: number | null;
}> {
  const query = new URLSearchParams({
    filter_by: 'channel_order_id',
    filter: websiteOrderId,
  });

  const res = await callShiprocketAuthorized(
    `/orders?${query.toString()}`,
    { method: 'GET' },
    ORDER_TIMEOUT_MS
  );

  if (!res.ok) {
    throw new ShiprocketIntegrationError(
      `Shiprocket order lookup failed (${res.status}).`,
      { statusCode: 502, retryable: true }
    );
  }

  const data = (await res.json().catch(() => ({}))) as ShiprocketLookupResponse;
  const match = (data.data ?? []).find(
    (entry) =>
      String(entry.channel_order_id ?? '').trim() === websiteOrderId &&
      typeof entry.id === 'number'
  );

  if (!match || typeof match.id !== 'number') {
    return { found: false, shiprocketOrderId: null, shiprocketShipmentId: null };
  }

  return {
    found: true,
    shiprocketOrderId: match.id,
    shiprocketShipmentId:
      typeof match.shipments?.[0]?.id === 'number'
        ? match.shipments[0].id
        : null,
  };
}

function extractShiprocketErrorMessage(
  status: number,
  data: ShiprocketCreateOrderResponse
): string {
  if (data.errors && typeof data.errors === 'object') {
    const firstKey = Object.keys(data.errors)[0];
    const firstVal = firstKey ? data.errors[firstKey] : undefined;
    const detail = Array.isArray(firstVal) ? firstVal[0] : firstVal;
    if (detail) {
      return sanitizeShiprocketMessage(`${firstKey}: ${detail}`);
    }
  }
  return sanitizeShiprocketMessage(
    data.message || `Shiprocket rejected order creation (HTTP ${status}).`
  );
}

export type CreateOrSyncResult =
  | {
      ok: true;
      order: OrderRecord;
      alreadyExisted: boolean;
      syncedFromLookup: boolean;
    }
  | {
      ok: false;
      statusCode: number;
      error: string;
      order: OrderRecord | null;
    };

/**
 * Idempotent, lock-protected Shiprocket order creation.
 * - Requires paymentStatus === 'VERIFIED'.
 * - Uses atomic compare-and-set to prevent concurrent duplicate creations.
 * - On stale lock or uncertain timeout, looks up the order by website orderId first.
 * - Never calls AWB, courier assignment, label, pickup, or dispatch endpoints.
 */
export async function createOrSyncShiprocketOrder(
  orderId: string,
  actor: 'admin' | 'system' = 'admin'
): Promise<CreateOrSyncResult> {
  if (!isShiprocketConfigured()) {
    return {
      ok: false,
      statusCode: 503,
      error:
        'Shiprocket env vars (SHIPROCKET_EMAIL, SHIPROCKET_PASSWORD, SHIPROCKET_PICKUP_LOCATION) are not configured.',
      order: null,
    };
  }

  const lock = await acquireShiprocketLock(orderId);
  if (!lock.acquired) {
    if (lock.reason === 'NOT_FOUND') {
      return { ok: false, statusCode: 404, error: 'Order not found.', order: null };
    }
    if (lock.reason === 'PAYMENT_NOT_VERIFIED') {
      return {
        ok: false,
        statusCode: 400,
        error: 'Payment must be manually verified before creating a Shiprocket order.',
        order: lock.order,
      };
    }
    if (lock.reason === 'ALREADY_CREATED' && lock.order) {
      return {
        ok: true,
        order: lock.order,
        alreadyExisted: true,
        syncedFromLookup: false,
      };
    }
    if (lock.reason === 'IN_PROGRESS') {
      return {
        ok: false,
        statusCode: 409,
        error: 'Shiprocket sync is already in progress for this order.',
        order: lock.order,
      };
    }
    return {
      ok: false,
      statusCode: 400,
      error: 'Maximum Shiprocket retry attempts reached for this order.',
      order: lock.order,
    };
  }

  const lockedOrder = lock.order;

  // Safeguard: if recovering from a stale `processing` state or previous retry,
  // check Shiprocket first so we never create a duplicate order.
  if (lock.wasStaleProcessing || (lockedOrder.shiprocketAttempts ?? 1) > 1) {
    try {
      const existing = await lookupShiprocketOrderByWebsiteId(lockedOrder.orderId);
      if (existing.found && existing.shiprocketOrderId) {
        const synced = await markShiprocketCreated(lockedOrder.orderId, {
          shiprocketOrderId: existing.shiprocketOrderId,
          shiprocketShipmentId: existing.shiprocketShipmentId,
        });
        await appendAuditLog(
          'SHIPROCKET_ORDER_SYNCED',
          actor,
          lockedOrder.orderId,
          `Found existing Shiprocket order #${existing.shiprocketOrderId} via lookup.`
        );
        return {
          ok: true,
          order: synced ?? lockedOrder,
          alreadyExisted: true,
          syncedFromLookup: true,
        };
      }
    } catch (lookupErr) {
      const msg =
        lookupErr instanceof Error
          ? sanitizeShiprocketMessage(lookupErr.message)
          : 'Shiprocket lookup failed before retry.';
      const updated = await markShiprocketFailed(
        lockedOrder.orderId,
        'retry_required',
        msg
      );
      return { ok: false, statusCode: 502, error: msg, order: updated };
    }
  }

  const payload = buildShiprocketAdhocPayload(lockedOrder);

  try {
    const res = await callShiprocketAuthorized(
      '/orders/create/adhoc',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      ORDER_TIMEOUT_MS
    );

    const data = (await res
      .json()
      .catch(() => ({}))) as ShiprocketCreateOrderResponse;

    if (!res.ok || typeof data.order_id !== 'number') {
      const errMsg = extractShiprocketErrorMessage(res.status, data);
      const nextStatus = res.status >= 500 ? 'retry_required' : 'failed';
      const updated = await markShiprocketFailed(
        lockedOrder.orderId,
        nextStatus,
        errMsg
      );
      await appendAuditLog(
        'SHIPROCKET_ORDER_FAILED',
        actor,
        lockedOrder.orderId,
        errMsg
      );
      return {
        ok: false,
        statusCode: res.status >= 400 && res.status < 500 ? 400 : 502,
        error: errMsg,
        order: updated,
      };
    }

    const created = await markShiprocketCreated(lockedOrder.orderId, {
      shiprocketOrderId: data.order_id,
      shiprocketShipmentId:
        typeof data.shipment_id === 'number' ? data.shipment_id : null,
    });

    await appendAuditLog(
      'SHIPROCKET_ORDER_CREATED',
      actor,
      lockedOrder.orderId,
      `Created Prepaid Shiprocket order #${data.order_id} (no AWB/pickup triggered).`
    );

    return {
      ok: true,
      order: created ?? lockedOrder,
      alreadyExisted: false,
      syncedFromLookup: false,
    };
  } catch (err) {
    const isTimeoutOrNetwork =
      err instanceof ShiprocketIntegrationError && err.isUncertainTimeout;

    if (isTimeoutOrNetwork) {
      try {
        const lookup = await lookupShiprocketOrderByWebsiteId(lockedOrder.orderId);
        if (lookup.found && lookup.shiprocketOrderId) {
          const synced = await markShiprocketCreated(lockedOrder.orderId, {
            shiprocketOrderId: lookup.shiprocketOrderId,
            shiprocketShipmentId: lookup.shiprocketShipmentId,
          });
          await appendAuditLog(
            'SHIPROCKET_ORDER_SYNCED',
            actor,
            lockedOrder.orderId,
            `Recovered Shiprocket order #${lookup.shiprocketOrderId} after timeout.`
          );
          return {
            ok: true,
            order: synced ?? lockedOrder,
            alreadyExisted: true,
            syncedFromLookup: true,
          };
        }
      } catch {
        // Lookup also failed; fall through to retry_required
      }
    }

    const msg =
      err instanceof Error
        ? sanitizeShiprocketMessage(err.message)
        : 'Shiprocket order creation failed.';
    const updated = await markShiprocketFailed(
      lockedOrder.orderId,
      isTimeoutOrNetwork ? 'retry_required' : 'failed',
      msg
    );
    await appendAuditLog(
      'SHIPROCKET_ORDER_FAILED',
      actor,
      lockedOrder.orderId,
      msg
    );
    return {
      ok: false,
      statusCode: err instanceof ShiprocketIntegrationError ? err.statusCode : 502,
      error: msg,
      order: updated,
    };
  }
}

/**
 * Reconciles any stuck `processing` orders via Shiprocket lookup ONLY (never creates).
 */
export async function reconcileStaleShiprocketOrders(): Promise<{
  checked: number;
  synced: number;
  markedRetryRequired: number;
}> {
  const staleIds = await listStaleProcessingOrderIds();
  let synced = 0;
  let markedRetryRequired = 0;

  for (const id of staleIds) {
    try {
      const lookup = await lookupShiprocketOrderByWebsiteId(id);
      if (lookup.found && lookup.shiprocketOrderId) {
        await markShiprocketCreated(id, {
          shiprocketOrderId: lookup.shiprocketOrderId,
          shiprocketShipmentId: lookup.shiprocketShipmentId,
        });
        await appendAuditLog(
          'SHIPROCKET_ORDER_SYNCED',
          'system',
          id,
          `Reconciled stale lock -> Shiprocket order #${lookup.shiprocketOrderId}.`
        );
        synced += 1;
      } else {
        await markShiprocketFailed(
          id,
          'retry_required',
          'Previous Shiprocket attempt timed out; confirmed absent via lookup.'
        );
        markedRetryRequired += 1;
      }
    } catch {
      await markShiprocketFailed(
        id,
        'retry_required',
        'Previous Shiprocket attempt timed out; lookup retry needed.'
      );
      markedRetryRequired += 1;
    }
  }

  return { checked: staleIds.length, synced, markedRetryRequired };
}
