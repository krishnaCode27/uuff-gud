# Security Fixes Implemented — UUFFF – Dil Se Delicious

This document lists every security fix applied directly in the codebase during the audit.

## 1. Browser & Deployment Security Headers (`next.config.ts`)
- **Status:** `FIXED AND VERIFIED`
- **Changes:**
  - Added `Content-Security-Policy` (`default-src 'self'`, `frame-ancestors 'none'`, `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`, `img-src 'self' data: blob:`).
  - Added `Strict-Transport-Security: max-age=31536000; includeSubDomains`.
  - Retained `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, and `poweredByHeader: false`.

## 2. Payment Upload & Server-Side QR Session Validation (`src/app/api/payments/submit/route.ts`, `src/app/api/orders/[orderId]/refresh-qr/route.ts`, `src/components/payment/PaymentClient.tsx`)
- **Status:** `FIXED AND VERIFIED`
- **Changes:**
  - Added `isSameOriginRequest(req)` CSRF origin check on `POST /api/payments/submit`.
  - Enforced `Content-Length <= 6 MB` before parsing multipart form data and `file.size <= 5 MB` before reading bytes into memory.
  - Removed client-supplied `ocrText` from `formData` so attackers cannot spoof OCR extraction results.
  - Added server-side `qrSessionExpiresAt` tracking on `OrderRecord` (`src/lib/payment/types.ts`) and `POST /api/orders/[orderId]/refresh-qr` so QR expiry is validated server-side without creating duplicate orders.

## 3. Image Validation & Pixel-Bomb Protection (`src/lib/payment/imageValidation.ts`)
- **Status:** `FIXED AND VERIFIED`
- **Changes:**
  - Retained magic-byte verification for JPEG, PNG, and WebP (ignoring file extensions and browser MIME headers) and 5 MB max file size.
  - Enforced image dimension bounds (`> 0` and `<= 8000×8000` pixels) to block decompression/pixel-flood payloads.

## 4. Order Creation & Order Lookup Hardening (`src/app/api/orders/route.ts`, `src/app/api/orders/[orderId]/route.ts`, `src/lib/payment/store.ts`)
- **Status:** `FIXED AND VERIFIED`
- **Changes:**
  - Added `Content-Length <= 64 KB` guard, `items` array cap (`1–20`), field length caps, and Indian mobile number validation on `POST /api/orders`.
  - Added `checkOrderLookupRateLimit(ip)` (30 requests per 10 minutes), `Cache-Control: private, no-store`, and `maskCustomerName()` on `GET /api/orders/[orderId]` to minimize PII exposure.

## 5. Admin Authentication & Cookie Hardening (`src/lib/payment/auth.ts`, `src/app/api/admin/login/route.ts`, `src/app/api/admin/payments/route.ts`)
- **Status:** `FIXED AND VERIFIED`
- **Changes:**
  - Added `scrypt` password hash verification (`ADMIN_PASSWORD_HASH` in `salt:hex` format) with `crypto.timingSafeEqual`, while keeping `ADMIN_PASSWORD` fallback compatibility.
  - Upgraded admin session cookie to `SameSite=Strict`, `HttpOnly`, `Secure` (in production), with server-side 8-hour expiration and random per-token nonce.
  - Added `Cache-Control: private, no-store` to `GET /api/admin/payments`.

## 6. Repository & Test Hygiene (`.gitignore`, `tsconfig.json`, `package.json`, `tests/security.test.mjs`)
- **Status:** `FIXED AND VERIFIED`
- **Changes:**
  - Added `.tmp-test-build/` to `.gitignore` and `tsconfig.json` `exclude`.
  - Added automated security tests in `tests/security.test.mjs` runnable via `npm run test:security`.
