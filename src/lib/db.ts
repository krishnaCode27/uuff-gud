import { MongoClient, type Db } from 'mongodb';

declare global {
  var __uufffMongoClientPromise: Promise<MongoClient> | undefined;
  var __uufffIndexesEnsured: Promise<void> | undefined;
}

export function isDatabaseConfigured(): boolean {
  const url = process.env.DATABASE_URL?.trim() ?? '';
  return url.startsWith('mongodb://') || url.startsWith('mongodb+srv://');
}

async function ensureIndexes(db: Db): Promise<void> {
  await Promise.all([
    db.collection('orders').createIndex({ orderId: 1 }, { unique: true }),
    db
      .collection('orders')
      .createIndex({ idempotencyKey: 1 }, { unique: true, sparse: true }),
    db.collection('orders').createIndex({ createdAt: -1 }),
    db.collection('audit_logs').createIndex({ timestamp: -1 }),
    db
      .collection('shiprocket_tokens')
      .createIndex({ key: 1 }, { unique: true }),
    db.collection('rate_limits').createIndex({ key: 1 }, { unique: true }),
    db
      .collection('rate_limits')
      .createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    db
      .collection('revoked_sessions')
      .createIndex({ jti: 1 }, { unique: true }),
    db
      .collection('revoked_sessions')
      .createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
  ]);
}

export async function getMongoDb(): Promise<Db> {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) {
    throw new Error('DATABASE_URL is not configured.');
  }

  if (!globalThis.__uufffMongoClientPromise) {
    const client = new MongoClient(url, {
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 8000,
      connectTimeoutMS: 8000,
    });
    globalThis.__uufffMongoClientPromise = client.connect();
  }

  const client = await globalThis.__uufffMongoClientPromise;
  const db = client.db();

  if (!globalThis.__uufffIndexesEnsured) {
    globalThis.__uufffIndexesEnsured = ensureIndexes(db).catch((err) => {
      globalThis.__uufffIndexesEnsured = undefined;
      throw err;
    });
  }
  await globalThis.__uufffIndexesEnsured;

  return db;
}
