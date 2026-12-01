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

const { flavours } = require(path.join(buildRoot, 'data/products.js'));
const shopify = require(path.join(buildRoot, 'config/shopify.js'));

test('All 7 products resolve to valid verified Shopify product URLs', () => {
  assert.equal(flavours.length, 7);
  const seen = new Set();

  for (const product of flavours) {
    const url = shopify.getShopifyProductUrl(product.slug);
    assert.ok(url, `Missing Shopify URL for product slug: ${product.slug}`);
    const parsed = new URL(url);
    assert.equal(parsed.protocol, 'https:');
    assert.equal(parsed.hostname, 'u15sy4-jh.myshopify.com');
    assert.ok(parsed.pathname.startsWith('/products/'));
    assert.equal(seen.has(url), false, `Duplicate Shopify URL: ${url}`);
    seen.add(url);
  }
});

test('Open redirect & invalid Shopify URL protection', () => {
  assert.equal(
    shopify.validateShopifyProductUrl('http://u15sy4-jh.myshopify.com/products/badam'),
    null
  );
  assert.equal(
    shopify.validateShopifyProductUrl('https://evil.example/products/badam'),
    null
  );
  assert.equal(
    shopify.validateShopifyProductUrl(
      'https://u15sy4-jh.myshopify.com.evil.example/products/badam'
    ),
    null
  );
  assert.equal(
    shopify.validateShopifyProductUrl('javascript:alert(1)'),
    null
  );
  assert.equal(
    shopify.validateShopifyProductUrl('https://u15sy4-jh.myshopify.com/admin'),
    null
  );
  assert.equal(
    shopify.validateShopifyProductUrl(
      'https://user:pass@u15sy4-jh.myshopify.com/products/badam'
    ),
    null
  );
  assert.equal(shopify.getShopifyProductUrl('non-existent-slug'), null);
});

