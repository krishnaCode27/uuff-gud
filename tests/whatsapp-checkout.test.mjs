import assert from 'node:assert/strict';
import path from 'node:path';
import test from 'node:test';
import Module, { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const buildRoot = path.resolve(process.cwd(), '.tmp-test-build');
const origResolve = Module._resolveFilename;
Module._resolveFilename = function (request, parent, isMain, options) {
  if (request.startsWith('@/')) {
    const mapped = path.join(buildRoot, request.slice(2));
    return origResolve.call(this, mapped, parent, isMain, options);
  }
  return origResolve.call(this, request, parent, isMain, options);
};

const checkout = require(path.join(
  buildRoot,
  'lib/checkout/whatsappCheckout.js'
));
const { site } = require(path.join(buildRoot, 'data/site.js'));

test('Customer validation rejects invalid mobile, PIN, name, and missing address', () => {
  const res = checkout.validateCheckoutCustomer({
    fullName: '123',
    phone: '12345',
    houseNo: '',
    street: 'A',
    city: '',
    state: '',
    pin: '1100',
  });

  assert.equal(res.ok, false);
  assert.ok(res.errors.fullName);
  assert.ok(res.errors.phone);
  assert.ok(res.errors.houseNo);
  assert.ok(res.errors.street);
  assert.ok(res.errors.city);
  assert.ok(res.errors.state);
  assert.ok(res.errors.pin);

  const valid = checkout.validateCheckoutCustomer({
    fullName: 'Ashish Maan',
    phone: '+91 98765 43210',
    houseNo: 'KH No. 30/2',
    street: 'Vill. Bhati, Fatehpur',
    city: 'New Delhi',
    state: 'Delhi',
    pin: '110074',
    deliveryInstructions: 'Call on arrival <script>',
  });
  assert.equal(valid.ok, true);
  assert.equal(valid.sanitized.phone, '9876543210');
  assert.equal(valid.sanitized.deliveryInstructions, 'Call on arrival script');
});

test('Cart validation rejects empty cart & invalid quantities, computes trusted totals & shipping', () => {
  const empty = checkout.validateAndComputeCheckoutCart([], 'Delhi');
  assert.equal(empty.ok, false);

  const zeroQty = checkout.validateAndComputeCheckoutCart(
    [{ slug: 'pista', quantity: 0 }],
    'Delhi'
  );
  assert.equal(zeroQty.ok, false);

  const multi = checkout.validateAndComputeCheckoutCart(
    [
      { slug: 'pista', quantity: 2 }, // 589 * 2 = 1178
      { slug: 'badam', quantity: 1 }, // 459 * 1 = 459
    ],
    'Maharashtra'
  );
  assert.equal(multi.ok, true);
  if (multi.ok) {
    assert.equal(multi.totalKg, 3);
    assert.equal(multi.subtotal, 1637);
    assert.equal(multi.shippingCharges, 150); // 90 + (3-1)*30
    assert.equal(multi.finalTotal, 1787);
  }
});

test('WhatsApp message & URL encoding handle configured/missing UPI and unverified payment status', () => {
  const msgAwaiting = checkout.buildWhatsappOrderMessage({
    tempOrderRef: 'UUFFF-WA-20261130-ABC123',
    customer: {
      fullName: 'Rohan Verma',
      phone: '9876543210',
      houseNo: 'Flat 4B',
      street: 'MG Road',
      city: 'New Delhi',
      state: 'Delhi',
      pin: '110074',
    },
    items: [
      {
        slug: 'pista',
        name: 'Pista Gud (Pistachio Jaggery)',
        quantityKg: 1,
        unitPrice: 589,
        itemTotal: 589,
      },
    ],
    subtotal: 589,
    shippingCharges: 60,
    discount: 0,
    finalTotal: 649,
    upiId: '',
    customerMarkedPaid: false,
  });

  assert.ok(msgAwaiting.includes('Order Reference: UUFFF-WA-20261130-ABC123'));
  assert.ok(msgAwaiting.includes('Payment Status: Awaiting verification'));
  assert.ok(msgAwaiting.includes('Please share UPI ID / QR'));

  const msgMarkedPaid = checkout.buildWhatsappOrderMessage({
    tempOrderRef: 'UUFFF-WA-20261130-ABC123',
    customer: {
      fullName: 'Rohan Verma',
      phone: '9876543210',
      houseNo: 'Flat 4B',
      street: 'MG Road',
      city: 'New Delhi',
      state: 'Delhi',
      pin: '110074',
    },
    items: [
      {
        slug: 'pista',
        name: 'Pista Gud (Pistachio Jaggery)',
        quantityKg: 1,
        unitPrice: 589,
        itemTotal: 589,
      },
    ],
    subtotal: 589,
    shippingCharges: 60,
    discount: 0,
    finalTotal: 649,
    upiId: 'trideva@upi',
    payeeName: 'Trideva Naturals',
    customerMarkedPaid: true,
    utrNote: '432109876543',
  });

  assert.ok(msgMarkedPaid.includes('UNVERIFIED'));
  assert.ok(msgMarkedPaid.includes('trideva@upi'));
  assert.ok(msgMarkedPaid.includes('432109876543'));

  const urlRes = checkout.buildWhatsappOrderUrl(
    site.orderWhatsappNumber,
    msgMarkedPaid
  );
  assert.equal(urlRes.ok, true);
  if (urlRes.ok) {
    assert.ok(urlRes.url.startsWith('https://wa.me/919718213535?text='));
  }

  const badUrl = checkout.buildWhatsappOrderUrl('', msgMarkedPaid);
  assert.equal(badUrl.ok, false);
});

test('Secure UPI app links generate PhonePe, Google Pay, and Paytm links and reject invalid inputs', () => {
  const links = checkout.buildSecureUpiAppLinks({
    upiId: 'trideva@upi',
    payeeName: 'Trideva Naturals',
    amount: 649,
    orderRef: 'UUFFF-WA-20261130-ABC123',
  });

  assert.equal(links.length, 3);
  assert.equal(links[0].id, 'phonepe');
  assert.ok(links[0].href.startsWith('phonepe://pay?'));
  assert.equal(links[0].logo, '/images/payment/apps/phonepe.png');

  assert.equal(links[1].id, 'gpay');
  assert.ok(links[1].href.startsWith('gpay://upi/pay?'));
  assert.equal(links[1].logo, '/images/payment/apps/google-pay.png');

  assert.equal(links[2].id, 'paytm');
  assert.ok(links[2].href.startsWith('paytmmp://pay?'));
  assert.equal(links[2].logo, '/images/payment/apps/paytm.png');

  for (const link of links) {
    assert.ok(link.href.includes('am=649.00'));
    assert.ok(link.href.includes('pa=trideva%40upi'));
    assert.ok(link.href.includes('tr=UUFFF-WA-20261130-ABC123'));
  }

  // Invalid UPI ID, zero amount, or bad orderRef must return empty list
  assert.deepEqual(
    checkout.buildSecureUpiAppLinks({
      upiId: 'invalid-upi',
      payeeName: 'Trideva',
      amount: 649,
      orderRef: 'UUFFF-WA-20261130-ABC123',
    }),
    []
  );
  assert.deepEqual(
    checkout.buildSecureUpiAppLinks({
      upiId: 'trideva@upi',
      payeeName: 'Trideva',
      amount: 0,
      orderRef: 'UUFFF-WA-20261130-ABC123',
    }),
    []
  );
});
