import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { readSignedOrderFromCookies } from '@/lib/payment/orderCookie';
import type { AuditLogEntry, OrderRecord } from '@/lib/payment/types';

const PRIMARY_DATA_DIR =
  process.env.UUFFF_DATA_DIR || path.join(process.cwd(), '.data');
const FALLBACK_DATA_DIR = path.join(os.tmpdir(), 'uufff-data');

let resolvedDataDir: string | null = null;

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

// Sliding-window rate limiters (per IP)
const rateBuckets = new Map<string, number[]>();

function checkRateLimit(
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

export function checkUploadRateLimit(ip: string): boolean {
  return checkRateLimit(`upload:${ip}`, 6, 10 * 60 * 1000);
}

export function checkOrderRateLimit(ip: string): boolean {
  return checkRateLimit(`order:${ip}`, 10, 10 * 60 * 1000);
}

export function checkAdminLoginRateLimit(ip: string): boolean {
  return checkRateLimit(`admin_login:${ip}`, 5, 15 * 60 * 1000);
}

export function checkOrderLookupRateLimit(ip: string): boolean {
  return checkRateLimit(`order_lookup:${ip}`, 30, 10 * 60 * 1000);
}

export function maskCustomerName(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'Customer';
  return parts
    .map((p, idx) =>
      idx === 0 ? p : `${p[0]}${'*'.repeat(Math.min(4, Math.max(2, p.length - 1)))}`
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

export async function listOrders(): Promise<OrderRecord[]> {
  const { ordersFile } = await getPaths();
  return readJsonFile<OrderRecord[]>(ordersFile, []);
}

export async function getOrderById(orderId: string): Promise<OrderRecord | null> {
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

export async function findOrderByIdempotencyKey(
  key: string
): Promise<OrderRecord | null> {
  const orders = await listOrders();
  return orders.find((o) => o.idempotencyKey === key) ?? null;
}

export async function saveOrder(order: OrderRecord): Promise<void> {
  return withWriteLock(async () => {
    const { ordersFile } = await getPaths();
    const orders = await listOrders();
    const idx = orders.findIndex((o) => o.orderId === order.orderId);
    if (idx >= 0) {
      orders[idx] = order;
    } else {
      orders.unshift(order);
    }
    await writeJsonFileAtomic(ordersFile, orders);
  });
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
  const { auditFile } = await getPaths();
  return readJsonFile<AuditLogEntry[]>(auditFile, []);
}

export async function getPaymentSettings(): Promise<PaymentSettings> {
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
  return withWriteLock(async () => {
    const { auditFile } = await getPaths();
    const logs = await listAuditLogs();
    logs.unshift({
      id: crypto.randomUUID(),
      timestamp: new Date().toISOString(),
      action,
      actor,
      orderId,
      details,
    });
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
