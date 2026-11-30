import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const Module = require('node:module');

const buildRoot = path.resolve(process.cwd(), '.tmp-test-build');
const originalResolveFilename = Module._resolveFilename;
Module._resolveFilename = function (request, parent, isMain, options) {
  if (request.startsWith('@/')) {
    const mapped = path.join(buildRoot, request.slice(2));
    return originalResolveFilename.call(this, mapped, parent, isMain, options);
  }
  return originalResolveFilename.call(this, request, parent, isMain, options);
};

// Isolated temp data dir for tests (never touches real data or MongoDB)
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'uufff-shiprocket-test-'));
process.env.UUFFF_DATA_DIR = tmpDir;
process.env.SHIPROCKET_EMAIL = 'api-user@example.com';
process.env.SHIPROCKET_PASSWORD = 'mock-shiprocket-password';
process.env.SHIPROCKET_PICKUP_LOCATION = 'DelhiWarehouse';
process.env.DEFAULT_PACKAGE_WEIGHT_KG = '1.1';
process.env.DEFAULT_PACKAGE_LENGTH_CM = '24';
process.env.DEFAULT_PACKAGE_BREADTH_CM = '18';
process.env.DEFAULT_PACKAGE_HEIGHT_CM = '12';

const {
  saveOrder,
  getOrderById,
  generateOrderId,
  clearCachedShiprocketToken,
} = require(path.join(buildRoot, 'lib/payment/store.js'));

const {
  adminCreateOrderSchema,
  resolveTrustedOrderItems,
} = require(path.join(buildRoot, 'lib/payment/validation.js'));

const {
  createOrSyncShiprocketOrder,
  buildShiprocketAdhocPayload,
} = require(path.join(buildRoot, 'lib/shiprocket.js'));

const { isSameOriginRequest } = require(path.join(
  buildRoot,
  'lib/payment/auth.js'
));

function makeSampleOrder(overrides = {}) {
  const orderId = generateOrderId();
  const now = new Date().toISOString();
  return {
    orderId,
    idempotencyKey: `test-${orderId}`,
    source: 'admin_whatsapp',
    items: [
      {
        slug: 'pista',
        name: 'Pista Gud (Pistachio Jaggery)',
        pricePerKg: 589,
        quantityKg: 2,
        lineTotal: 1178,
      },
    ],
    totalKg: 2,
    subtotal: 1178,
    courierCharges: 90,
    totalAmount: 1268,
    customer: {
      name: 'Rohan Sharma',
      phone: '9876543210',
      email: 'rohan@example.com',
      address: 'House 12, Main Road, Bhati',
      city: 'New Delhi',
      state: 'Delhi',
      pin: '110074',
    },
    status: 'CONFIRMED',
    paymentStatus: 'VERIFIED',
    paymentVerifiedBy: 'admin',
    rejectionReason: null,
    paymentSubmission: null,
    paymentHistory: [],
    createdAt: now,
    updatedAt: now,
    verifiedAt: now,
    shiprocketStatus: 'not_created',
    shiprocketOrderId: null,
    shiprocketShipmentId: null,
    shiprocketAttempts: 0,
    shiprocketLastError: null,
    shiprocketLastAttemptAt: null,
    shiprocketCreatedAt: null,
    ...overrides,
  };
}

test('Zod validation & server-side price recalculation reject tampered/invalid inputs', () => {
  const badPhone = adminCreateOrderSchema.safeParse({
    customer: {
      name: 'Test User',
      phone: '12345',
      address: '123 Street',
      city: 'Delhi',
      state: 'Delhi',
      pin: '110074',
    },
    items: [{ slug: 'pista', quantityKg: 1 }],
    courierCharges: 60,
  });
  assert.equal(badPhone.success, false);

  const badPin = adminCreateOrderSchema.safeParse({
    customer: {
      name: 'Test User',
      phone: '9876543210',
      address: '123 Street',
      city: 'Delhi',
      state: 'Delhi',
      pin: '1100',
    },
    items: [{ slug: 'pista', quantityKg: 1 }],
    courierCharges: 60,
  });
  assert.equal(badPin.success, false);

  const hugeQty = adminCreateOrderSchema.safeParse({
    customer: {
      name: 'Test User',
      phone: '9876543210',
      address: '123 Street',
      city: 'Delhi',
      state: 'Delhi',
      pin: '110074',
    },
    items: [{ slug: 'pista', quantityKg: 500 }],
    courierCharges: 60,
  });
  assert.equal(hugeQty.success, false);

  const resolved = resolveTrustedOrderItems([{ slug: 'pista', quantityKg: 2 }]);
  assert.equal(resolved.totalKg, 2);
  assert.equal(resolved.subtotal, 1178);
});

test('Unverified payment is blocked from Shiprocket creation (zero external calls)', async () => {
  const order = makeSampleOrder({
    paymentStatus: 'AWAITING_PAYMENT',
    status: 'PENDING',
    verifiedAt: null,
  });
  await saveOrder(order);

  let fetchCalls = 0;
  const origFetch = globalThis.fetch;
  globalThis.fetch = async () => {
    fetchCalls += 1;
    throw new Error('Should not be called');
  };

  try {
    const res = await createOrSyncShiprocketOrder(order.orderId);
    assert.equal(res.ok, false);
    assert.equal(res.statusCode, 400);
    assert.equal(fetchCalls, 0);
  } finally {
    globalThis.fetch = origFetch;
  }
});

test('Payload maps Prepaid, shipping_charges, pickup_location, and configurable weight/dimensions', () => {
  const order = makeSampleOrder();
  const payload = buildShiprocketAdhocPayload(order);
  assert.equal(payload.order_id, order.orderId);
  assert.equal(payload.payment_method, 'Prepaid');
  assert.equal(payload.shipping_charges, 90);
  assert.equal(payload.sub_total, 1178);
  assert.equal(payload.pickup_location, 'DelhiWarehouse');
  assert.equal(payload.weight, 2.2); // 1.1 kg * 2
  assert.equal(payload.length, 24);
  assert.equal(payload.breadth, 18);
  assert.equal(payload.height, 12);
});

test('[MOCKED Shiprocket] Successful creation, token caching, and duplicate click protection', async () => {
  await clearCachedShiprocketToken();
  const order = makeSampleOrder();
  await saveOrder(order);

  let authCalls = 0;
  let createCalls = 0;
  const origFetch = globalThis.fetch;
  globalThis.fetch = async (url, init) => {
    const u = String(url);
    if (u.endsWith('/auth/login')) {
      authCalls += 1;
      return new Response(JSON.stringify({ token: 'mock-jwt-token-1' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    if (u.endsWith('/orders/create/adhoc')) {
      createCalls += 1;
      const body = JSON.parse(init.body);
      assert.equal(body.payment_method, 'Prepaid');
      // Simulate slow Shiprocket call to test concurrent double-click
      await new Promise((r) => setTimeout(r, 40));
      return new Response(
        JSON.stringify({ order_id: 991122, shipment_id: 881122 }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }
    throw new Error(`Unexpected URL: ${u}`);
  };

  try {
    const [first, second] = await Promise.all([
      createOrSyncShiprocketOrder(order.orderId),
      createOrSyncShiprocketOrder(order.orderId),
    ]);

    assert.equal(createCalls, 1);
    assert.equal(authCalls, 1);
    assert.equal(first.ok, true);
    assert.equal(first.order.shiprocketStatus, 'created');
    assert.equal(first.order.shiprocketOrderId, 991122);
    assert.equal(second.ok, false);
    assert.equal(second.statusCode, 409);

    // Calling again after created is idempotent with 0 extra Shiprocket calls
    const third = await createOrSyncShiprocketOrder(order.orderId);
    assert.equal(third.ok, true);
    assert.equal(third.alreadyExisted, true);
    assert.equal(createCalls, 1);
  } finally {
    globalThis.fetch = origFetch;
  }
});

test('[MOCKED Shiprocket] Expired/401 token refreshes once and succeeds', async () => {
  await clearCachedShiprocketToken();
  const order = makeSampleOrder();
  await saveOrder(order);

  let authCalls = 0;
  let createCalls = 0;
  const origFetch = globalThis.fetch;
  globalThis.fetch = async (url, init) => {
    const u = String(url);
    if (u.endsWith('/auth/login')) {
      authCalls += 1;
      return new Response(
        JSON.stringify({ token: `mock-jwt-token-${authCalls}` }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }
    if (u.endsWith('/orders/create/adhoc')) {
      createCalls += 1;
      if (createCalls === 1) {
        return new Response(JSON.stringify({ message: 'Token expired' }), {
          status: 401,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      assert.equal(
        init.headers.Authorization,
        'Bearer mock-jwt-token-2'
      );
      return new Response(
        JSON.stringify({ order_id: 554433, shipment_id: 664433 }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }
    throw new Error(`Unexpected URL: ${u}`);
  };

  try {
    const res = await createOrSyncShiprocketOrder(order.orderId);
    assert.equal(res.ok, true);
    assert.equal(authCalls, 2);
    assert.equal(createCalls, 2);
    assert.equal(res.order.shiprocketOrderId, 554433);
  } finally {
    globalThis.fetch = origFetch;
  }
});

test('[MOCKED Shiprocket] Timeout triggers lookup; recovers existing order or marks retry_required', async () => {
  await clearCachedShiprocketToken();
  const order = makeSampleOrder();
  await saveOrder(order);

  let lookupMode = 'absent';
  const origFetch = globalThis.fetch;
  globalThis.fetch = async (url) => {
    const u = String(url);
    if (u.endsWith('/auth/login')) {
      return new Response(JSON.stringify({ token: 'mock-jwt' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    if (u.endsWith('/orders/create/adhoc')) {
      const abortErr = new Error('The operation was aborted.');
      abortErr.name = 'AbortError';
      throw abortErr;
    }
    if (u.includes('/orders?filter_by=channel_order_id')) {
      if (lookupMode === 'present') {
        return new Response(
          JSON.stringify({
            data: [
              {
                id: 778899,
                channel_order_id: order.orderId,
                shipments: [{ id: 112233 }],
              },
            ],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      return new Response(JSON.stringify({ data: [] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    throw new Error(`Unexpected URL: ${u}`);
  };

  try {
    // 1. Timeout + lookup confirms absent -> retry_required
    const first = await createOrSyncShiprocketOrder(order.orderId);
    assert.equal(first.ok, false);
    const afterFirst = await getOrderById(order.orderId);
    assert.equal(afterFirst.shiprocketStatus, 'retry_required');

    // 2. Next retry finds order in lookup -> syncs without creating duplicate
    lookupMode = 'present';
    const second = await createOrSyncShiprocketOrder(order.orderId);
    assert.equal(second.ok, true);
    assert.equal(second.syncedFromLookup, true);
    assert.equal(second.order.shiprocketOrderId, 778899);
    assert.equal(second.order.shiprocketStatus, 'created');
  } finally {
    globalThis.fetch = origFetch;
  }
});

test('Security: no AWB/courier/label/pickup Shiprocket calls exist anywhere in src/', () => {
  const forbiddenPatterns = [
    '/courier/assign',
    '/awb',
    '/generate/label',
    '/generate/pickup',
    '/manifest/generate',
    '/shipments/create',
  ];

  function walk(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full);
      } else if (/\.(ts|tsx|js|mjs)$/.test(entry.name)) {
        const content = fs.readFileSync(full, 'utf8');
        for (const pat of forbiddenPatterns) {
          assert.equal(
            content.includes(pat),
            false,
            `Forbidden Shiprocket automation endpoint ${pat} found in ${full}`
          );
        }
        assert.equal(
          /NEXT_PUBLIC_.*(SECRET|PASSWORD|TOKEN|DATABASE_URL|SHIPROCKET)/i.test(
            content
          ),
          false,
          `Secret exposed via NEXT_PUBLIC_ in ${full}`
        );
      }
    }
  }

  walk(path.resolve(process.cwd(), 'src'));

  // Cross-origin CSRF check
  const crossReq = new Request('https://tridevanaturals.vercel.app/api/admin/orders', {
    method: 'POST',
    headers: {
      origin: 'https://evil.example',
      host: 'tridevanaturals.vercel.app',
    },
  });
  assert.equal(isSameOriginRequest(crossReq), false);
});
