import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import type { AuditLogEntry, OrderRecord } from '@/lib/payment/types';

const DATA_DIR = path.join(process.cwd(), '.data');
const SCREENSHOTS_DIR = path.join(DATA_DIR, 'screenshots');
const ORDERS_FILE = path.join(DATA_DIR, 'orders.json');
const AUDIT_FILE = path.join(DATA_DIR, 'audit.json');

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
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.mkdir(SCREENSHOTS_DIR, { recursive: true });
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
  await fs.writeFile(tmpPath, JSON.stringify(data, null, 2), 'utf8');
  await fs.rename(tmpPath, filePath);
}

export async function listOrders(): Promise<OrderRecord[]> {
  return readJsonFile<OrderRecord[]>(ORDERS_FILE, []);
}

export async function getOrderById(orderId: string): Promise<OrderRecord | null> {
  const orders = await listOrders();
  return orders.find((o) => o.orderId === orderId) ?? null;
}

export async function findOrderByIdempotencyKey(
  key: string
): Promise<OrderRecord | null> {
  const orders = await listOrders();
  return orders.find((o) => o.idempotencyKey === key) ?? null;
}

export async function saveOrder(order: OrderRecord): Promise<void> {
  return withWriteLock(async () => {
    const orders = await listOrders();
    const idx = orders.findIndex((o) => o.orderId === order.orderId);
    if (idx >= 0) {
      orders[idx] = order;
    } else {
      orders.unshift(order);
    }
    await writeJsonFileAtomic(ORDERS_FILE, orders);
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
  const safeId = orderId.replace(/[^A-Za-z0-9_-]/g, '');
  const filename = `${safeId}-${Date.now()}.${extension}`;
  const fullPath = path.join(SCREENSHOTS_DIR, filename);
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
  const fullPath = path.join(SCREENSHOTS_DIR, base);
  try {
    return await fs.readFile(fullPath);
  } catch {
    return null;
  }
}

export async function listAuditLogs(): Promise<AuditLogEntry[]> {
  return readJsonFile<AuditLogEntry[]>(AUDIT_FILE, []);
}

export async function appendAuditLog(
  action: string,
  actor: AuditLogEntry['actor'],
  orderId: string,
  details: string
): Promise<void> {
  return withWriteLock(async () => {
    const logs = await listAuditLogs();
    logs.unshift({
      id: crypto.randomUUID(),
      timestamp: new Date().toISOString(),
      action,
      actor,
      orderId,
      details,
    });
    await writeJsonFileAtomic(AUDIT_FILE, logs.slice(0, 500));
  });
}

export function generateOrderId(): string {
  const d = new Date();
  const datePart = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(
    2,
    '0'
  )}${String(d.getDate()).padStart(2, '0')}`;
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `UUFFF-${datePart}-${rand}`;
}
