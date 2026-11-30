import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { getMongoDb, isDatabaseConfigured } from '@/lib/db';
import { isAdminAuthenticated } from '@/lib/payment/auth';
import { readSignedOrderFromCookies } from '@/lib/payment/orderCookie';
import type {
  AuditLogEntry,
  OrderRecord,
  ShiprocketSyncStatus,
} from '@/lib/payment/types';

const PRIMARY_DATA_DIR =
  process.env.UUFFF_DATA_DIR || path.join(process.cwd(), '.data');
const FALLBACK_DATA_DIR = path.join(os.tmpdir(), 'uufff-data');

export const SHIPROCKET_STALE_LOCK_MS = 120_000; // 2 minutes
export const SHIPROCKET_MAX_ATTEMPTS = 5;

let resolvedDataDir: string | null = null;

function assertStorageAvailable(): void {
  if (
    process.env.NODE_ENV === 'production' &&
    !isDatabaseConfigured() &&
    process.env.UUFFF_ALLOW_FILE_STORE !== '1'
  ) {
    throw new Error(
      'DATABASE_URL is required in production for persistent order storage.'
    );
  }
}

async function getDataDir(): Promise<string> {
  if (resolvedDataDir) return resolvedDataDir;
  try {
    await fs.mkdir(PRIMARY_DATA_DIR, { recursive: true });
    const probe = path.join(PRIMARY_DATA_DIR, `.probe-${process.pid}`);
    await fs.writeFile(probe, 'ok', 'utf8');
    await fs.unlink(probe);
    resolvedDataDir = PRIMARY_DATA_DIR;
  } catch {
    await fs.mkdir(FALLBACK_DATA_DIR, { recursive: true });
    resolvedDataDir = FALLBACK_DATA_DIR;
  }
  return resolvedDataDir;
}

async function getPaths() {
  const dir = await getDataDir();
  return {
    dataDir: dir,
    screenshotsDir: path.join(dir, 'screenshots'),
    ordersFile: path.join(dir, 'orders.json'),
    auditFile: path.join(dir, 'audit.json'),
    paymentSettingsFile: path.join(dir, 'payment-settings.json'),
    shiprocketTokenFile: path.join(dir, 'shiprocket-token.json'),
  };
}

export interface PaymentSettings {
  upiId: string;
  payeeName: string;
  qrFilename: string | null;
}

const DEFAULT_PAYMENT_SETTINGS: PaymentSettings = {
  upiId: process.env.UPI_ID || 'vivek.2780@ptyes',
  payeeName: process.env.UPI_PAYEE_NAME || 'Vivek Sharma',
  qrFilename: 'merchant-qr-default.jpg',
};

/**
 * Extracts client IP from trusted platform headers rather than client-spoofable
 * first entry of x-forwarded-for.
 */
export function getTrustedClientIp(req: Request): string {
  const vercelIp = req.headers.get('x-vercel-forwarded-for')?.trim();
  if (vercelIp) return vercelIp.split(',')[0].trim();
  const realIp = req.headers.get('x-real-ip')?.trim();
  if (realIp) return realIp;
  const xff = req.headers.get('x-forwarded-for');
  if (xff) {
    const parts = xff
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (parts.length > 0) return parts[parts.length - 1];
  }
  return 'local';
}

// Sliding-window rate limiters (in-memory for local dev/tests; MongoDB-backed when DATABASE_URL is set)
const rateBuckets = new Map<string, number[]>();

function checkRateLimitSync(
  bucketKey: string,
  maxRequests: number,
  windowMs: number
): boolean {
  const now = Date.now();
  const timestamps = (rateBuckets.get(bucketKey) ?? []).filter(
    (t) => now - t < windowMs
  );
  if (timestamps.length >= maxRequests) {
    rateBuckets.set(bucketKey, timestamps);
    return false;
  }
  timestamps.push(now);
  rateBuckets.set(bucketKey, timestamps);
  return true;
}

export async function checkDistributedRateLimit(
  bucketKey: string,
  maxRequests: number,
  windowMs: number
): Promise<boolean> {
  if (!isDatabaseConfigured()) {
    return checkRateLimitSync(bucketKey, maxRequests, windowMs);
  }
  const db = await getMongoDb();
  const now = Date.now();
  const windowStart = Math.floor(now / windowMs) * windowMs;
  const key = `${bucketKey}:${windowStart}`;
  const expiresAt = new Date(windowStart + windowMs + 5000);

  const res = await db.collection('rate_limits').findOneAndUpdate(
    { key },
    {
      $inc: { count: 1 },
      $setOnInsert: { expiresAt },
    },
    { upsert: true, returnDocument: 'after' }
  );
  const count = typeof res?.count === 'number' ? res.count : 1;
  return count <= maxRequests;
}

export function checkUploadRateLimit(ip: string): boolean {
  return checkRateLimitSync(`upload:${ip}`, 6, 10 * 60 * 1000);
}

export function checkOrderRateLimit(ip: string): boolean {
  return checkRateLimitSync(`order:${ip}`, 10, 10 * 60 * 1000);
}

export function checkAdminLoginRateLimit(ip: string): boolean {
  return checkRateLimitSync(`admin_login:${ip}`, 5, 15 * 60 * 1000);
}

/**
 * Distributed login rate limiter: uses MongoDB `rate_limits` TTL collection
 * when DATABASE_URL is configured (shared across serverless instances),
 * falling back to in-memory only in local dev/test without DATABASE_URL.
 */
export async function checkAdminLoginRateLimitDistributed(
  ip: string
): Promise<boolean> {
  return checkDistributedRateLimit(`admin_login:${ip}`, 5, 15 * 60 * 1000);
}

const revokedJtisMemory = new Map<string, number>();

export async function revokeSessionJti(
  jti: string,
  expiresAtMs: number
): Promise<void> {
  if (!jti) return;
  if (isDatabaseConfigured()) {
    const db = await getMongoDb();
    await db.collection('revoked_sessions').replaceOne(
      { jti },
      { jti, expiresAt: new Date(expiresAtMs) },
      { upsert: true }
    );
    return;
  }
  revokedJtisMemory.set(jti, expiresAtMs);
}

export async function isSessionJtiRevoked(jti: string): Promise<boolean> {
  if (!jti) return true;
  if (isDatabaseConfigured()) {
    const db = await getMongoDb();
    const doc = await db.collection('revoked_sessions').findOne({ jti });
    return Boolean(doc);
  }
  const exp = revokedJtisMemory.get(jti);
  if (!exp) return false;
  if (exp <= Date.now()) {
    revokedJtisMemory.delete(jti);
    return false;
  }
  return true;
}

export function checkOrderLookupRateLimit(ip: string): boolean {
  return checkRateLimitSync(`order_lookup:${ip}`, 30, 10 * 60 * 1000);
}

export function maskCustomerName(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'Customer';
  return parts
    .map((p, idx) =>
      idx === 0
        ? p
        : `${p[0]}${'*'.repeat(Math.min(4, Math.max(2, p.length - 1)))}`
    )
    .join(' ');
}

// Serialize JSON file writes in-process to prevent concurrent read-modify-write races
let writeQueue: Promise<void> = Promise.resolve();

function withWriteLock<T>(task: () => Promise<T>): Promise<T> {
  const next = writeQueue.then(task, task);
  writeQueue = next.then(
    () => undefined,
    () => undefined
  );
  return next;
}

async function ensureStorageDirs() {
  const { dataDir, screenshotsDir } = await getPaths();
  await fs.mkdir(dataDir, { recursive: true });
  await fs.mkdir(screenshotsDir, { recursive: true });
}

async function readJsonFile<T>(filePath: string, fallback: T): Promise<T> {
  try {
    const raw = await fs.readFile(filePath, 'utf8');
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

async function writeJsonFileAtomic<T>(filePath: string, data: T): Promise<void> {
  await ensureStorageDirs();
  const tmpPath = `${filePath}.${crypto.randomUUID()}.tmp`;
  const payload = JSON.stringify(data, null, 2);
  await fs.writeFile(tmpPath, payload, 'utf8');
  try {
    await fs.rename(tmpPath, filePath);
  } catch {
    await fs.writeFile(filePath, payload, 'utf8');
    await fs.unlink(tmpPath).catch(() => undefined);
  }
}

function stripMongoId<T extends Record<string, unknown>>(doc: T): Omit<T, '_id'> {
  const copy = { ...doc };
  delete copy._id;
  return copy;
}

export async function listOrders(): Promise<OrderRecord[]> {
  if (isDatabaseConfigured()) {
    const db = await getMongoDb();
    const docs = await db
      .collection<OrderRecord & { _id?: unknown }>('orders')
      .find({})
      .sort({ createdAt: -1 })
      .limit(500)
      .toArray();
    return docs.map((d) => stripMongoId(d) as OrderRecord);
  }
  const { ordersFile } = await getPaths();
  return readJsonFile<OrderRecord[]>(ordersFile, []);
}

export async function getOrderById(orderId: string): Promise<OrderRecord | null> {
  if (isDatabaseConfigured()) {
    const db = await getMongoDb();
    const doc = await db
      .collection<OrderRecord & { _id?: unknown }>('orders')
      .findOne({ orderId });
    return doc ? (stripMongoId(doc) as OrderRecord) : null;
  }
  const orders = await listOrders();
  return orders.find((o) => o.orderId === orderId) ?? null;
}

export async function getOrderByIdOrCookie(
  orderId: string
): Promise<OrderRecord | null> {
  const local = await getOrderById(orderId);
  if (local) return local;
  const fromCookie = await readSignedOrderFromCookies(orderId);
  if (fromCookie) {
    await saveOrder(fromCookie);
    return fromCookie;
  }
  return null;
}

/**
 * IDOR-safe order lookup for customer/payment endpoints:
 * requires either a valid signed HttpOnly order session cookie matching `orderId`
 * or an authenticated admin session.
 */
export async function getAuthorizedOrder(
  orderId: string
): Promise<OrderRecord | null> {
  const [fromCookie, isAdmin] = await Promise.all([
    readSignedOrderFromCookies(orderId),
    isAdminAuthenticated(),
  ]);
  if (!fromCookie && !isAdmin) {
    return null;
  }
  const local = await getOrderById(orderId);
  if (local) return local;
  if (fromCookie) {
    await saveOrder(fromCookie);
    return fromCookie;
  }
  return null;
}

export async function findOrderByIdempotencyKey(
  key: string
): Promise<OrderRecord | null> {
  if (isDatabaseConfigured()) {
    const db = await getMongoDb();
    const doc = await db
      .collection<OrderRecord & { _id?: unknown }>('orders')
      .findOne({ idempotencyKey: key });
    return doc ? (stripMongoId(doc) as OrderRecord) : null;
  }
  const orders = await listOrders();
  return orders.find((o) => o.idempotencyKey === key) ?? null;
}

export async function saveOrder(order: OrderRecord): Promise<void> {
  assertStorageAvailable();
  if (isDatabaseConfigured()) {
    const db = await getMongoDb();
    await db
      .collection<OrderRecord>('orders')
      .replaceOne({ orderId: order.orderId }, order, { upsert: true });
    return;
  }

  return withWriteLock(async () => {
    const { ordersFile } = await getPaths();
    const orders = await readJsonFile<OrderRecord[]>(ordersFile, []);
    const idx = orders.findIndex((o) => o.orderId === order.orderId);
    if (idx >= 0) {
      orders[idx] = order;
    } else {
      orders.unshift(order);
    }
    await writeJsonFileAtomic(ordersFile, orders);
  });
}

export type ShiprocketLockResult =
  | { acquired: true; order: OrderRecord; wasStaleProcessing: boolean }
  | {
      acquired: false;
      reason:
        | 'NOT_FOUND'
        | 'PAYMENT_NOT_VERIFIED'
        | 'ALREADY_CREATED'
        | 'IN_PROGRESS'
        | 'MAX_ATTEMPTS_REACHED';
      order: OrderRecord | null;
    };

/**
 * Atomic compare-and-set transition from (not_created | failed | retry_required | stale processing)
 * to `processing` before calling Shiprocket. Prevents duplicate order creation from double-clicks
 * or concurrent admin requests.
 */
export async function acquireShiprocketLock(
  orderId: string,
  staleAfterMs = SHIPROCKET_STALE_LOCK_MS
): Promise<ShiprocketLockResult> {
  assertStorageAvailable();
  const now = new Date();
  const nowIso = now.toISOString();
  const staleCutoffIso = new Date(now.getTime() - staleAfterMs).toISOString();

  if (isDatabaseConfigured()) {
    const db = await getMongoDb();
    const col = db.collection<OrderRecord & { _id?: unknown }>('orders');

    const existing = await col.findOne({ orderId });
    if (!existing) return { acquired: false, reason: 'NOT_FOUND', order: null };

    const cleanExisting = stripMongoId(existing) as OrderRecord;
    if (cleanExisting.paymentStatus !== 'VERIFIED') {
      return {
        acquired: false,
        reason: 'PAYMENT_NOT_VERIFIED',
        order: cleanExisting,
      };
    }
    if (
      cleanExisting.shiprocketStatus === 'created' ||
      typeof cleanExisting.shiprocketOrderId === 'number'
    ) {
      return {
        acquired: false,
        reason: 'ALREADY_CREATED',
        order: cleanExisting,
      };
    }
    if ((cleanExisting.shiprocketAttempts ?? 0) >= SHIPROCKET_MAX_ATTEMPTS) {
      return {
        acquired: false,
        reason: 'MAX_ATTEMPTS_REACHED',
        order: cleanExisting,
      };
    }

    const wasStaleProcessing = cleanExisting.shiprocketStatus === 'processing';
    const updated = await col.findOneAndUpdate(
      {
        orderId,
        paymentStatus: 'VERIFIED',
        $and: [
          {
            $or: [
              { shiprocketOrderId: { $exists: false } },
              { shiprocketOrderId: null },
            ],
          },
          {
            $or: [
              { shiprocketStatus: { $exists: false } },
              {
                shiprocketStatus: {
                  $in: ['not_created', 'failed', 'retry_required'],
                },
              },
              {
                shiprocketStatus: 'processing',
                shiprocketLastAttemptAt: { $lt: staleCutoffIso },
              },
            ],
          },
        ],
        $or: [
          { shiprocketAttempts: { $exists: false } },
          { shiprocketAttempts: { $lt: SHIPROCKET_MAX_ATTEMPTS } },
        ],
      },
      {
        $set: {
          shiprocketStatus: 'processing',
          shiprocketLastAttemptAt: nowIso,
          shiprocketLastError: null,
          updatedAt: nowIso,
        },
        $inc: { shiprocketAttempts: 1 },
      },
      { returnDocument: 'after' }
    );

    if (!updated) {
      const latest = await getOrderById(orderId);
      return {
        acquired: false,
        reason:
          latest?.shiprocketStatus === 'created' || latest?.shiprocketOrderId
            ? 'ALREADY_CREATED'
            : 'IN_PROGRESS',
        order: latest,
      };
    }

    return {
      acquired: true,
      order: stripMongoId(updated) as OrderRecord,
      wasStaleProcessing,
    };
  }

  // Local dev/test atomic compare-and-set serialized via withWriteLock
  return withWriteLock(async () => {
    const { ordersFile } = await getPaths();
    const orders = await readJsonFile<OrderRecord[]>(ordersFile, []);
    const idx = orders.findIndex((o) => o.orderId === orderId);
    if (idx < 0) return { acquired: false, reason: 'NOT_FOUND', order: null };

    const current = orders[idx];
    if (current.paymentStatus !== 'VERIFIED') {
      return {
        acquired: false,
        reason: 'PAYMENT_NOT_VERIFIED',
        order: current,
      };
    }
    if (
      current.shiprocketStatus === 'created' ||
      typeof current.shiprocketOrderId === 'number'
    ) {
      return { acquired: false, reason: 'ALREADY_CREATED', order: current };
    }
    if ((current.shiprocketAttempts ?? 0) >= SHIPROCKET_MAX_ATTEMPTS) {
      return {
        acquired: false,
        reason: 'MAX_ATTEMPTS_REACHED',
        order: current,
      };
    }

    const isStale =
      current.shiprocketStatus === 'processing' &&
      (!current.shiprocketLastAttemptAt ||
        current.shiprocketLastAttemptAt < staleCutoffIso);

    if (current.shiprocketStatus === 'processing' && !isStale) {
      return { acquired: false, reason: 'IN_PROGRESS', order: current };
    }

    const updated: OrderRecord = {
      ...current,
      shiprocketStatus: 'processing',
      shiprocketAttempts: (current.shiprocketAttempts ?? 0) + 1,
      shiprocketLastAttemptAt: nowIso,
      shiprocketLastError: null,
      updatedAt: nowIso,
    };
    orders[idx] = updated;
    await writeJsonFileAtomic(ordersFile, orders);
    return { acquired: true, order: updated, wasStaleProcessing: isStale };
  });
}

export async function markShiprocketCreated(
  orderId: string,
  ids: { shiprocketOrderId: number; shiprocketShipmentId: number | null }
): Promise<OrderRecord | null> {
  const nowIso = new Date().toISOString();
  if (isDatabaseConfigured()) {
    const db = await getMongoDb();
    const updated = await db
      .collection<OrderRecord & { _id?: unknown }>('orders')
      .findOneAndUpdate(
        { orderId },
        {
          $set: {
            shiprocketStatus: 'created' as ShiprocketSyncStatus,
            shiprocketOrderId: ids.shiprocketOrderId,
            shiprocketShipmentId: ids.shiprocketShipmentId,
            shiprocketLastError: null,
            shiprocketCreatedAt: nowIso,
            updatedAt: nowIso,
          },
        },
        { returnDocument: 'after' }
      );
    return updated ? (stripMongoId(updated) as OrderRecord) : null;
  }

  return withWriteLock(async () => {
    const { ordersFile } = await getPaths();
    const orders = await readJsonFile<OrderRecord[]>(ordersFile, []);
    const idx = orders.findIndex((o) => o.orderId === orderId);
    if (idx < 0) return null;
    const updated: OrderRecord = {
      ...orders[idx],
      shiprocketStatus: 'created',
      shiprocketOrderId: ids.shiprocketOrderId,
      shiprocketShipmentId: ids.shiprocketShipmentId,
      shiprocketLastError: null,
      shiprocketCreatedAt: nowIso,
      updatedAt: nowIso,
    };
    orders[idx] = updated;
    await writeJsonFileAtomic(ordersFile, orders);
    return updated;
  });
}

export async function markShiprocketFailed(
  orderId: string,
  status: 'failed' | 'retry_required',
  sanitizedError: string
): Promise<OrderRecord | null> {
  const nowIso = new Date().toISOString();
  if (isDatabaseConfigured()) {
    const db = await getMongoDb();
    const updated = await db
      .collection<OrderRecord & { _id?: unknown }>('orders')
      .findOneAndUpdate(
        { orderId },
        {
          $set: {
            shiprocketStatus: status,
            shiprocketLastError: sanitizedError.slice(0, 240),
            updatedAt: nowIso,
          },
        },
        { returnDocument: 'after' }
      );
    return updated ? (stripMongoId(updated) as OrderRecord) : null;
  }

  return withWriteLock(async () => {
    const { ordersFile } = await getPaths();
    const orders = await readJsonFile<OrderRecord[]>(ordersFile, []);
    const idx = orders.findIndex((o) => o.orderId === orderId);
    if (idx < 0) return null;
    const updated: OrderRecord = {
      ...orders[idx],
      shiprocketStatus: status,
      shiprocketLastError: sanitizedError.slice(0, 240),
      updatedAt: nowIso,
    };
    orders[idx] = updated;
    await writeJsonFileAtomic(ordersFile, orders);
    return updated;
  });
}

export async function listStaleProcessingOrderIds(
  staleAfterMs = SHIPROCKET_STALE_LOCK_MS
): Promise<string[]> {
  const cutoffIso = new Date(Date.now() - staleAfterMs).toISOString();
  if (isDatabaseConfigured()) {
    const db = await getMongoDb();
    const docs = await db
      .collection<OrderRecord>('orders')
      .find(
        {
          shiprocketStatus: 'processing',
          shiprocketLastAttemptAt: { $lt: cutoffIso },
        },
        { projection: { orderId: 1 } }
      )
      .limit(50)
      .toArray();
    return docs.map((d) => d.orderId);
  }
  const orders = await listOrders();
  return orders
    .filter(
      (o) =>
        o.shiprocketStatus === 'processing' &&
        (!o.shiprocketLastAttemptAt || o.shiprocketLastAttemptAt < cutoffIso)
    )
    .map((o) => o.orderId);
}

export interface CachedShiprocketToken {
  token: string;
  expiresAt: string;
}

export async function getCachedShiprocketToken(): Promise<CachedShiprocketToken | null> {
  if (isDatabaseConfigured()) {
    const db = await getMongoDb();
    const doc = await db
      .collection<{ key: string; token: string; expiresAt: string }>(
        'shiprocket_tokens'
      )
      .findOne({ key: 'default' });
    if (!doc || !doc.token || !doc.expiresAt) return null;
    if (new Date(doc.expiresAt).getTime() <= Date.now() + 60_000) {
      return null;
    }
    return { token: doc.token, expiresAt: doc.expiresAt };
  }

  const { shiprocketTokenFile } = await getPaths();
  const cached = await readJsonFile<CachedShiprocketToken | null>(
    shiprocketTokenFile,
    null
  );
  if (!cached || !cached.token || !cached.expiresAt) return null;
  if (new Date(cached.expiresAt).getTime() <= Date.now() + 60_000) {
    return null;
  }
  return cached;
}

export async function setCachedShiprocketToken(
  token: string,
  expiresAt: string
): Promise<void> {
  if (isDatabaseConfigured()) {
    const db = await getMongoDb();
    await db
      .collection('shiprocket_tokens')
      .replaceOne(
        { key: 'default' },
        { key: 'default', token, expiresAt, updatedAt: new Date().toISOString() },
        { upsert: true }
      );
    return;
  }
  const { shiprocketTokenFile } = await getPaths();
  await writeJsonFileAtomic(shiprocketTokenFile, { token, expiresAt });
}

export async function clearCachedShiprocketToken(): Promise<void> {
  if (isDatabaseConfigured()) {
    const db = await getMongoDb();
    await db.collection('shiprocket_tokens').deleteOne({ key: 'default' });
    return;
  }
  const { shiprocketTokenFile } = await getPaths();
  await fs.unlink(shiprocketTokenFile).catch(() => undefined);
}

export async function hasDuplicateUtr(
  utr: string,
  excludeOrderId?: string
): Promise<boolean> {
  const cleanUtr = utr.trim().toUpperCase();
  const orders = await listOrders();
  return orders.some(
    (o) =>
      o.orderId !== excludeOrderId &&
      (o.paymentSubmission?.utr.toUpperCase() === cleanUtr ||
        o.paymentHistory.some((h) => h.utr.toUpperCase() === cleanUtr))
  );
}

export async function hasDuplicateScreenshotHash(
  sha256: string,
  excludeOrderId?: string
): Promise<boolean> {
  const orders = await listOrders();
  return orders.some(
    (o) =>
      o.orderId !== excludeOrderId &&
      (o.paymentSubmission?.screenshotSha256 === sha256 ||
        o.paymentHistory.some((h) => h.screenshotSha256 === sha256))
  );
}

export async function saveScreenshotFile(
  orderId: string,
  extension: string,
  buffer: Buffer
): Promise<string> {
  await ensureStorageDirs();
  const { screenshotsDir } = await getPaths();
  const safeId = orderId.replace(/[^A-Za-z0-9_-]/g, '');
  const filename = `${safeId}-${Date.now()}.${extension}`;
  const fullPath = path.join(screenshotsDir, filename);
  await fs.writeFile(fullPath, buffer);
  return filename;
}

export async function readScreenshotFile(
  filename: string
): Promise<Buffer | null> {
  const base = path.basename(filename);
  if (!/^[A-Za-z0-9_-]+\.(jpg|png|webp)$/.test(base)) {
    return null;
  }
  const { screenshotsDir } = await getPaths();
  const fullPath = path.join(screenshotsDir, base);
  try {
    return await fs.readFile(fullPath);
  } catch {
    return null;
  }
}

export async function listAuditLogs(): Promise<AuditLogEntry[]> {
  if (isDatabaseConfigured()) {
    const db = await getMongoDb();
    const docs = await db
      .collection<AuditLogEntry & { _id?: unknown }>('audit_logs')
      .find({})
      .sort({ timestamp: -1 })
      .limit(500)
      .toArray();
    return docs.map((d) => stripMongoId(d) as AuditLogEntry);
  }
  const { auditFile } = await getPaths();
  return readJsonFile<AuditLogEntry[]>(auditFile, []);
}

export async function getPaymentSettings(): Promise<PaymentSettings> {
  if (isDatabaseConfigured()) {
    const db = await getMongoDb();
    const doc = await db
      .collection<PaymentSettings & { key: string }>('payment_settings')
      .findOne({ key: 'default' });
    return {
      upiId: doc?.upiId || DEFAULT_PAYMENT_SETTINGS.upiId,
      payeeName: doc?.payeeName || DEFAULT_PAYMENT_SETTINGS.payeeName,
      qrFilename: doc?.qrFilename ?? DEFAULT_PAYMENT_SETTINGS.qrFilename,
    };
  }
  const { paymentSettingsFile } = await getPaths();
  const settings = await readJsonFile<Partial<PaymentSettings>>(
    paymentSettingsFile,
    {}
  );
  return {
    upiId: settings.upiId || DEFAULT_PAYMENT_SETTINGS.upiId,
    payeeName: settings.payeeName || DEFAULT_PAYMENT_SETTINGS.payeeName,
    qrFilename: settings.qrFilename ?? DEFAULT_PAYMENT_SETTINGS.qrFilename,
  };
}

export async function savePaymentSettings(
  settings: PaymentSettings
): Promise<void> {
  if (isDatabaseConfigured()) {
    const db = await getMongoDb();
    await db
      .collection('payment_settings')
      .replaceOne(
        { key: 'default' },
        { key: 'default', ...settings },
        { upsert: true }
      );
    return;
  }
  return withWriteLock(async () => {
    const { paymentSettingsFile } = await getPaths();
    await writeJsonFileAtomic(paymentSettingsFile, settings);
  });
}

export async function saveMerchantQrFile(
  extension: string,
  buffer: Buffer
): Promise<string> {
  await ensureStorageDirs();
  const { dataDir } = await getPaths();
  const filename = `merchant-qr-${crypto.randomUUID()}.${extension}`;
  await fs.writeFile(path.join(dataDir, filename), buffer, { flag: 'wx' });
  return filename;
}

export async function readMerchantQrFile(filename: string): Promise<Buffer | null> {
  if (filename === 'merchant-qr-default.jpg') {
    try {
      return await fs.readFile(
        path.join(process.cwd(), 'public', 'images', 'payment', 'merchant-qr.jpg')
      );
    } catch {
      return null;
    }
  }
  if (!/^merchant-qr-[0-9a-f-]{36}\.(jpg|png|webp)$/.test(filename)) {
    return null;
  }
  try {
    const { dataDir } = await getPaths();
    return await fs.readFile(path.join(dataDir, filename));
  } catch {
    return null;
  }
}

export async function appendAuditLog(
  action: string,
  actor: AuditLogEntry['actor'],
  orderId: string,
  details: string
): Promise<void> {
  const entry: AuditLogEntry = {
    id: crypto.randomUUID(),
    timestamp: new Date().toISOString(),
    action,
    actor,
    orderId,
    details,
  };
  if (isDatabaseConfigured()) {
    const db = await getMongoDb();
    await db.collection<AuditLogEntry>('audit_logs').insertOne(entry);
    return;
  }
  return withWriteLock(async () => {
    const { auditFile } = await getPaths();
    const logs = await readJsonFile<AuditLogEntry[]>(auditFile, []);
    logs.unshift(entry);
    await writeJsonFileAtomic(auditFile, logs.slice(0, 500));
  });
}

export function generateOrderId(): string {
  const d = new Date();
  const datePart = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(
    2,
    '0'
  )}${String(d.getDate()).padStart(2, '0')}`;
  const rand = crypto.randomBytes(8).toString('hex').toUpperCase();
  return `UUFFF-${datePart}-${rand}`;
}
