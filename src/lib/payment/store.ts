import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import type { AuditLogEntry, OrderRecord } from '@/lib/payment/types';

const DATA_DIR = path.join(process.cwd(), '.data');
const SCREENSHOTS_DIR = path.join(DATA_DIR, 'screenshots');
const ORDERS_FILE = path.join(DATA_DIR, 'orders.json');
const AUDIT_FILE = path.join(DATA_DIR, 'audit.json');

// In-memory sliding-window rate limiter for upload submissions (per IP)
const uploadRateMap = new Map<string, number[]>();
const RATE_WINDOW_MS = 10 * 60 * 1000; // 10 minutes
const MAX_UPLOADS_PER_WINDOW = 6;

export function checkUploadRateLimit(ip: string): boolean {
  const now = Date.now();
  const timestamps = (uploadRateMap.get(ip) ?? []).filter(
    (t) => now - t < RATE_WINDOW_MS
  );
  if (timestamps.length >= MAX_UPLOADS_PER_WINDOW) {
    uploadRateMap.set(ip, timestamps);
    return false;
  }
  timestamps.push(now);
  uploadRateMap.set(ip, timestamps);
  return true;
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

async function writeJsonFile<T>(filePath: string, data: T): Promise<void> {
  await ensureStorageDirs();
  await fs.writeFile(filePath, JSON.stringify(data, null, 2), 'utf8');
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
  const orders = await listOrders();
  const idx = orders.findIndex((o) => o.orderId === order.orderId);
  if (idx >= 0) {
    orders[idx] = order;
  } else {
    orders.unshift(order);
  }
  await writeJsonFile(ORDERS_FILE, orders);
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
  const logs = await listAuditLogs();
  logs.unshift({
    id: crypto.randomUUID(),
    timestamp: new Date().toISOString(),
    action,
    actor,
    orderId,
    details,
  });
  await writeJsonFile(AUDIT_FILE, logs.slice(0, 500));
}

export function generateOrderId(): string {
  const d = new Date();
  const datePart = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(
    2,
    '0'
  )}${String(d.getDate()).padStart(2, '0')}`;
  const rand = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `UUFFF-${datePart}-${rand}`;
}

