import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import Module, { createRequire } from 'node:module';
import path from 'node:path';
import test from 'node:test';

const origResolve = Module._resolveFilename;
Module._resolveFilename = function (request, parent, isMain, options) {
  if (request.startsWith('@/')) {
    const mapped = path.join(
      process.cwd(),
      '.tmp-test-build',
      request.slice(2)
    );
    return origResolve.call(this, mapped, parent, isMain, options);
  }
  return origResolve.call(this, request, parent, isMain, options);
};

const require = createRequire(import.meta.url);
const auth = require('../.tmp-test-build/lib/payment/auth.js');
const imageValidation = require('../.tmp-test-build/lib/payment/imageValidation.js');
const ocr = require('../.tmp-test-build/lib/payment/ocr.js');
const store = require('../.tmp-test-build/lib/payment/store.js');
const config = require('../.tmp-test-build/lib/payment/config.js');
const orderCookie = require('../.tmp-test-build/lib/payment/orderCookie.js');

test('Admin authentication: scrypt hash verification, session integrity, revocation, and production secret enforcement', async () => {
  const salt = 'test-salt-1234';
  const password = 'SuperStrongAdminPassword!2026';
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');

  process.env.ADMIN_PASSWORD_HASH = `${salt}:${hash}`;
  process.env.AUTH_SECRET = 'test-hmac-secret-key';
  delete process.env.ADMIN_SESSION_SECRET;

  assert.equal(auth.isAdminPasswordConfigured(), true);
  assert.equal(auth.isAdminSessionSecretConfigured(), true);
  assert.equal(auth.verifyAdminPassword(password), true);
  assert.equal(auth.verifyAdminPassword('wrong-password'), false);
  assert.equal(auth.verifyAdminPassword(''), false);

  // Malformed scrypt hash must fail safely
  const savedHash = process.env.ADMIN_PASSWORD_HASH;
  process.env.ADMIN_PASSWORD_HASH = `${salt}:not-valid-hex`;
  assert.equal(auth.verifyAdminPassword(password), false);
  process.env.ADMIN_PASSWORD_HASH = savedHash;

  const token = auth.createAdminSessionToken();
  assert.equal(auth.verifyAdminSessionToken(token), true);
  assert.equal(await auth.verifyAdminSessionTokenAsync(token), true);

  // Tampered token must fail
  const tampered = token.slice(0, -4) + 'dead';
  assert.equal(auth.verifyAdminSessionToken(tampered), false);

  // Expired token must fail
  const oldPayload = `admin:${Date.now() - 9 * 60 * 60 * 1000}:abcd1234:fp1234`;
  const oldSig = crypto
    .createHmac('sha256', process.env.AUTH_SECRET)
    .update(oldPayload)
    .digest('hex');
  assert.equal(auth.verifyAdminSessionToken(`${oldPayload}.${oldSig}`), false);

  // Logout revocation must invalidate the token immediately
  await auth.revokeAdminSessionToken(token);
  assert.equal(await auth.verifyAdminSessionTokenAsync(token), false);

  // Password change must invalidate previously issued tokens
  const tokenBeforePwdChange = auth.createAdminSessionToken();
  assert.equal(await auth.verifyAdminSessionTokenAsync(tokenBeforePwdChange), true);
  process.env.ADMIN_PASSWORD_HASH = `${salt}:${'a'.repeat(128)}`;
  assert.equal(await auth.verifyAdminSessionTokenAsync(tokenBeforePwdChange), false);
  process.env.ADMIN_PASSWORD_HASH = savedHash;

  // Production without AUTH_SECRET / ADMIN_SESSION_SECRET must fail closed
  const prevNodeEnv = process.env.NODE_ENV;
  const prevAuthSecret = process.env.AUTH_SECRET;
  try {
    process.env.NODE_ENV = 'production';
    delete process.env.AUTH_SECRET;
    delete process.env.ADMIN_SESSION_SECRET;
    assert.equal(auth.isAdminSessionSecretConfigured(), false);
    assert.equal(auth.verifyAdminSessionToken(tokenBeforePwdChange), false);
  } finally {
    process.env.NODE_ENV = prevNodeEnv;
    process.env.AUTH_SECRET = prevAuthSecret;
  }
});

test('CSRF protection: isSameOriginRequest validates canonical Vercel origins and blocks missing/spoofed/malicious origins', () => {
  process.env.NEXT_PUBLIC_SITE_URL = 'https://tridevanaturals.vercel.app';
  process.env.VERCEL_URL = 'uuff-git-feature-shiprocket.vercel.app';

  // Legitimate Vercel production origin
  const prodReq = new Request('https://tridevanaturals.vercel.app/api/admin/login', {
    method: 'POST',
    headers: {
      host: 'tridevanaturals.vercel.app',
      origin: 'https://tridevanaturals.vercel.app',
    },
  });
  assert.equal(auth.isSameOriginRequest(prodReq), true);

  // Legitimate Vercel preview origin
  const previewReq = new Request('https://uuff-git-feature-shiprocket.vercel.app/api/admin/login', {
    method: 'POST',
    headers: {
      host: 'uuff-git-feature-shiprocket.vercel.app',
      origin: 'https://uuff-git-feature-shiprocket.vercel.app',
    },
  });
  assert.equal(auth.isSameOriginRequest(previewReq), true);

  // Missing Origin header must be rejected
  const missingOriginReq = new Request('https://tridevanaturals.vercel.app/api/admin/login', {
    method: 'POST',
    headers: {
      host: 'tridevanaturals.vercel.app',
    },
  });
  assert.equal(auth.isSameOriginRequest(missingOriginReq), false);

  // Malicious cross-origin must be rejected
  const evilOriginReq = new Request('https://tridevanaturals.vercel.app/api/admin/login', {
    method: 'POST',
    headers: {
      host: 'tridevanaturals.vercel.app',
      origin: 'https://evil-attacker.example',
    },
  });
  assert.equal(auth.isSameOriginRequest(evilOriginReq), false);

  // Host mismatch / spoofed x-forwarded-host must be rejected
  const hostMismatchReq = new Request('https://tridevanaturals.vercel.app/api/admin/login', {
    method: 'POST',
    headers: {
      host: 'tridevanaturals.vercel.app',
      'x-forwarded-host': 'evil-attacker.example',
      origin: 'https://evil-attacker.example',
    },
  });
  assert.equal(auth.isSameOriginRequest(hostMismatchReq), false);
});

test('File upload validation: magic bytes, 5MB limit, and 8000x8000 pixel bomb protection', () => {
  // Fake .jpg containing executable/HTML script
  const fakeScript = Buffer.from('<script>alert(1)</script>MZ\x90\x00');
  const res1 = imageValidation.validateScreenshotBuffer(fakeScript);
  assert.equal(res1.ok, false);

  // Oversized buffer > 5 MB
  const oversized = Buffer.alloc(5 * 1024 * 1024 + 10, 0xff);
  oversized[0] = 0xff;
  oversized[1] = 0xd8;
  oversized[2] = 0xff;
  const res2 = imageValidation.validateScreenshotBuffer(oversized);
  assert.equal(res2.ok, false);

  // PNG header with 10000x10000 dimensions (pixel bomb)
  const hugePng = Buffer.alloc(32, 0);
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(hugePng, 0);
  hugePng.write('IHDR', 12, 'ascii');
  hugePng.writeUInt32BE(10000, 16);
  hugePng.writeUInt32BE(10000, 20);
  const res3 = imageValidation.validateScreenshotBuffer(hugePng);
  assert.equal(res3.ok, false);

  // Valid 600x800 PNG
  const validPng = Buffer.alloc(32, 0);
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(validPng, 0);
  validPng.write('IHDR', 12, 'ascii');
  validPng.writeUInt32BE(600, 16);
  validPng.writeUInt32BE(800, 20);
  const res4 = imageValidation.validateScreenshotBuffer(validPng);
  assert.equal(res4.ok, true);
  if (res4.ok) {
    assert.equal(res4.data.mimeType, 'image/png');
    assert.equal(res4.data.width, 600);
    assert.equal(res4.data.height, 800);
  }
});

test('Payment screenshot analysis flags mismatches, duplicates, and unreadable images', () => {
  const result = ocr.analyzePaymentScreenshot({
    expectedAmount: 549,
    submittedUtr: '123456789012',
    imageWidth: 120,
    imageHeight: 150,
    isDuplicateScreenshot: true,
    ocrText: 'Paid ₹100 Ref 999999999999',
  });

  assert.equal(result.extractedAmount, 100);
  assert.equal(result.extractedUtr, '999999999999');
  assert.ok(result.warnings.some((w) => w.includes('Repeated screenshot')));
  assert.ok(result.warnings.some((w) => w.includes('resolution is very low')));
  assert.ok(result.warnings.some((w) => w.includes('Amount mismatch')));
  assert.ok(result.warnings.some((w) => w.includes('UTR mismatch')));
});

test('Rate limiting blocks excessive login and upload attempts', () => {
  const testIp = `198.51.100.${Math.floor(Math.random() * 200)}`;
  for (let i = 0; i < 5; i++) {
    assert.equal(store.checkAdminLoginRateLimit(testIp), true);
  }
  assert.equal(store.checkAdminLoginRateLimit(testIp), false);

  for (let i = 0; i < 6; i++) {
    assert.equal(store.checkUploadRateLimit(testIp), true);
  }
  assert.equal(store.checkUploadRateLimit(testIp), false);
});

test('Customer privacy masking & server-side courier calculation', () => {
  assert.equal(store.maskCustomerName('Ashish Maan'), 'Ashish M***');
  assert.equal(config.calculateCourierCharges('Delhi', 2), 80);
  assert.equal(config.calculateCourierCharges('Maharashtra', 2), 120);
});

test('IDOR & IP spoofing protections: signed order cookie & trusted client IP', () => {
  process.env.ORDER_COOKIE_SECRET = 'test-order-cookie-secret';
  const order = {
    orderId: 'UUFFF-20261130-AAAABBBBCCCCDDDD',
    idempotencyKey: 'idem-1',
    items: [],
    totalKg: 1,
    subtotal: 589,
    courierCharges: 60,
    totalAmount: 649,
    customer: {
      name: 'Rohan',
      phone: '9876543210',
      address: 'Road 1',
      city: 'Delhi',
      state: 'Delhi',
      pin: '110074',
    },
    status: 'PENDING',
    paymentStatus: 'AWAITING_PAYMENT',
    rejectionReason: null,
    paymentSubmission: null,
    paymentHistory: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    verifiedAt: null,
  };

  const cookieVal = orderCookie.createSignedOrderCookieValue(order);
  assert.ok(
    orderCookie.verifySignedOrderCookieValue(
      cookieVal,
      'UUFFF-20261130-AAAABBBBCCCCDDDD'
    )
  );
  // Accessing another orderId with this cookie must fail (IDOR protection)
  assert.equal(
    orderCookie.verifySignedOrderCookieValue(
      cookieVal,
      'UUFFF-20261130-9999999999999999'
    ),
    null
  );

  // Spoofed first x-forwarded-for entry must be ignored in favor of trusted platform header
  const spoofReq = new Request('https://tridevanaturals.vercel.app/api/orders', {
    headers: {
      'x-forwarded-for': '1.2.3.4, 203.0.113.9',
      'x-vercel-forwarded-for': '203.0.113.9',
    },
  });
  assert.equal(store.getTrustedClientIp(spoofReq), '203.0.113.9');
});
