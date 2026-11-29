# Security Audit Report — UUFFF – Dil Se Delicious

**Audit Date:** 2026-11-29  
**Scope:** Full Next.js 16 App Router codebase (`src/app/`, `src/components/`, `src/lib/payment/`, `src/data/`, `next.config.ts`, `.gitignore`, `package.json`, git history, and `npm audit`).

---

## Executive Summary

The **UUFFF – Dil Se Delicious** storefront and manual UPI payment system now enforce server-side price calculation, atomic file-locked order persistence, magic-byte + dimension-checked screenshot uploads stored outside `public/`, HMAC-signed `HttpOnly` admin sessions with `scrypt` password hash support, rate limiting, CSRF origin checks, and strict browser security headers.

Before going live on public internet traffic (especially on serverless platforms like Vercel or Netlify), several **infrastructure and operational items** require manual action—most notably migrating `.data/*.json` storage to a managed database (e.g., PostgreSQL with Row Level Security) and Redis-backed distributed rate limiting, removing `.next/` from git history/tracking, and configuring `ADMIN_PASSWORD_HASH` / `ADMIN_SESSION_SECRET` in production environment variables.

---

## Findings & Status

| # | Severity | Finding | Affected File(s) | Status |
|---|----------|---------|------------------|--------|
| 1 | **High** | Missing `isSameOriginRequest` CSRF check, missing `Content-Length` guard, and client-supplied `ocrText` accepted in payment submission | `src/app/api/payments/submit/route.ts` | **FIXED AND VERIFIED** |
| 2 | **High** | Unbounded image dimensions (pixel-flood / decompression bomb risk) on uploaded screenshots and merchant QRs | `src/lib/payment/imageValidation.ts` | **FIXED AND VERIFIED** |
| 3 | **High** | Missing rate limiting, missing `no-store` cache header, and unmasked full customer name on public order lookup | `src/app/api/orders/[orderId]/route.ts`, `src/lib/payment/store.ts` | **FIXED AND VERIFIED** |
| 4 | **High** | Missing `Content-Security-Policy` (CSP) and `Strict-Transport-Security` (HSTS) headers | `next.config.ts` | **FIXED AND VERIFIED** |
| 5 | **High** | Single-instance `.data/*.json` file storage and in-memory `Map` rate limiting do not persist or share state across serverless instances | `src/lib/payment/store.ts` | **NEEDS MANUAL ACTION** (Requires external DB + Redis for multi-instance/serverless scale) |
| 6 | **Medium** | QR expiry was only enforced in the browser UI timer, not tracked or verified server-side | `src/lib/payment/types.ts`, `src/app/api/orders/route.ts`, `src/app/api/orders/[orderId]/refresh-qr/route.ts`, `src/app/api/payments/submit/route.ts` | **FIXED AND VERIFIED** |
| 7 | **Medium** | Plain-text `ADMIN_PASSWORD` env comparison without `scrypt` hash support and `SameSite=Lax` admin cookie | `src/lib/payment/auth.ts`, `src/app/api/admin/login/route.ts` | **FIXED AND VERIFIED** (`ADMIN_PASSWORD_HASH` supported; `SameSite=Strict` applied) |
| 8 | **Medium** | Missing payload size cap, item count cap, and strict phone/field length validation on order creation | `src/app/api/orders/route.ts` | **FIXED AND VERIFIED** |
| 9 | **Medium** | `.next/` build artifacts are tracked in git from earlier commits despite `.gitignore` | `.gitignore`, git index | **NEEDS MANUAL ACTION** (`git rm -r --cached .next`) |
| 10 | **Low** | No Multi-Factor Authentication (MFA) on `/admin/payments` | `src/lib/payment/auth.ts`, `src/app/admin/payments/page.tsx` | **NOT FIXED** (Single-factor password auth; add TOTP/OAuth or IP allowlist if required) |
| 11 | **Low** | Static/manual UPI screenshot validation cannot cryptographically guarantee payment authenticity | `src/lib/payment/ocr.ts` | **NOT APPLICABLE** (By design: admin must manually verify UTR in bank/UPI app before approving) |
| 12 | **Info** | `npm audit` across 469 dependencies | `package.json`, `package-lock.json` | **FIXED AND VERIFIED** (0 known vulnerabilities reported) |

---

## Performance & Scalability Assessment (10,000 Concurrent Visitors)

- **Static & SSG Pages (`/`, `/products/[slug]`):** Suitable for high traffic when served behind a CDN (Netlify/Vercel/Cloudflare) with AVIF/WebP image optimization.
- **Checkout, Payment & Admin APIs (`/api/orders`, `/api/payments/submit`, `/admin/payments`):** **Not suitable for 10,000 concurrent users or serverless multi-instance hosting** while backed by local `.data/*.json` files and in-memory rate-limit `Map`s. Before high-concurrency production traffic, migrate to a managed relational database (PostgreSQL) with atomic transactions, object storage (S3/R2) for private screenshots, and Redis rate limiting, followed by load testing.
